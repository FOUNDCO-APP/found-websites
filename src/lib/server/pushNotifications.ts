import "server-only"
import http2 from "node:http2"
import crypto from "node:crypto"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

// New-lead push notifications for the FoundCo iPhone app (approved Dec 14).
// Sends straight to Apple (APNs) with Found's own push key, no extra service.
// Needs these settings on the server (Vercel):
//   APNS_KEY_ID       the Key ID shown next to the key at developer.apple.com
//   APNS_PRIVATE_KEY  the contents of the downloaded .p8 file
//   APNS_TEAM_ID      optional, defaults to Found Co Apps LLC (H6XV9LM6D7)
//   APNS_BUNDLE_ID    optional, defaults to app.foundco
// Without a key nothing is sent and nothing breaks. Never throws.

const TEAM_ID = process.env.APNS_TEAM_ID || "H6XV9LM6D7"
const BUNDLE_ID = process.env.APNS_BUNDLE_ID || "app.foundco"
const HOSTS = {
  production: "https://api.push.apple.com",
  sandbox: "https://api.sandbox.push.apple.com",
} as const
type ApnsEnvironment = keyof typeof HOSTS

function admin() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

function privateKey(): string | null {
  const raw = process.env.APNS_PRIVATE_KEY?.trim()
  if (!raw || !process.env.APNS_KEY_ID) return null
  // Allow the key pasted as one line with literal \n.
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw
}

let cachedToken: { value: string; madeAt: number } | null = null

/** Apple's sign-in token for Found. Reused for 40 minutes (Apple allows up to 60). */
function providerToken(key: string): string {
  const now = Math.floor(Date.now() / 1000)
  if (cachedToken && now - cachedToken.madeAt < 40 * 60) return cachedToken.value
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url")
  const unsigned = `${encode({ alg: "ES256", kid: process.env.APNS_KEY_ID })}.${encode({ iss: TEAM_ID, iat: now })}`
  const signature = crypto.sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")
  cachedToken = { value: `${unsigned}.${signature}`, madeAt: now }
  return cachedToken.value
}

type SendResult = { status: number; reason?: string }

function sendOne(environment: ApnsEnvironment, deviceToken: string, jwt: string, payload: string): Promise<SendResult> {
  return new Promise(resolve => {
    let settled = false
    const done = (result: SendResult) => {
      if (settled) return
      settled = true
      try { client.close() } catch { /* already closed */ }
      resolve(result)
    }
    const client = http2.connect(HOSTS[environment])
    client.on("error", () => done({ status: 0, reason: "connection" }))
    client.setTimeout(8000, () => done({ status: 0, reason: "timeout" }))
    const request = client.request({
      ":method": "POST",
      ":path": `/3/device/${deviceToken}`,
      authorization: `bearer ${jwt}`,
      "apns-topic": BUNDLE_ID,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "content-type": "application/json",
    })
    let status = 0
    let body = ""
    request.setEncoding("utf8")
    request.on("response", headers => { status = Number(headers[":status"]) || 0 })
    request.on("data", chunk => { body += chunk })
    request.on("end", () => {
      let reason: string | undefined
      try { reason = body ? (JSON.parse(body) as { reason?: string }).reason : undefined } catch { /* not JSON */ }
      done({ status, reason })
    })
    request.on("error", () => done({ status: 0, reason: "request" }))
    request.end(payload)
  })
}

export type PushMessage = {
  title: string
  body: string
  /** Dashboard page to open when the owner taps the alert, e.g. "/leads". */
  path?: string
}

/** Send to every iPhone of everyone who owns this business. Never throws. */
export async function notifyBusinessOwners(companyId: string, message: PushMessage): Promise<void> {
  try {
    const key = privateKey()
    if (!key) return
    const supabase = admin()
    const { data: company } = await supabase
      .from("companies")
      .select("user_id, email")
      .eq("id", companyId)
      .maybeSingle()
    if (!company) return

    const filters: string[] = []
    if (company.user_id) filters.push(`user_id.eq.${company.user_id}`)
    if (company.email) filters.push(`user_email.eq.${String(company.email).toLowerCase()}`)
    if (filters.length === 0) return
    const { data: devices } = await supabase
      .from("push_devices")
      .select("id, token, apns_environment")
      .is("disabled_at", null)
      .or(filters.join(","))
      .limit(20)
    if (!devices?.length) return

    const jwt = providerToken(key)
    const payload = JSON.stringify({
      aps: { alert: { title: message.title.slice(0, 120), body: message.body.slice(0, 240) }, sound: "default" },
      foundPath: message.path || "/",
      companyId,
    })

    await Promise.all(devices.map(async device => {
      // TestFlight and App Store builds use Apple's production service; a phone
      // running an Xcode-installed build uses the sandbox. Remember what worked.
      const first: ApnsEnvironment = device.apns_environment === "sandbox" ? "sandbox" : "production"
      let environment = first
      let result = await sendOne(environment, device.token, jwt, payload)
      if (result.status === 400 && result.reason === "BadDeviceToken") {
        environment = first === "production" ? "sandbox" : "production"
        result = await sendOne(environment, device.token, jwt, payload)
      }
      if (result.status === 200) {
        if (environment !== device.apns_environment) {
          await supabase.from("push_devices").update({ apns_environment: environment }).eq("id", device.id)
        }
      } else if (result.status === 410 || (result.status === 400 && result.reason === "BadDeviceToken")) {
        // Apple says this phone no longer takes alerts (app deleted or alerts off).
        await supabase.from("push_devices").update({ disabled_at: new Date().toISOString() }).eq("id", device.id)
      } else {
        console.error("[push] APNs send failed", result.status, result.reason)
      }
    }))
  } catch (error) {
    console.error("[push] notifyBusinessOwners failed", error)
  }
}
