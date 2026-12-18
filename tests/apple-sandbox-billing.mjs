import assert from "node:assert/strict"
import crypto from "node:crypto"
import fs from "node:fs"
import vm from "node:vm"
import ts from "typescript"

const id = "11111111-1111-1111-1111-111111111111"
const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" })
const key = privateKey.export({ type: "pkcs8", format: "pem" })
const encode = value => `header.${Buffer.from(JSON.stringify(value)).toString("base64url")}.signature`
const source = fs.readFileSync(new URL("../src/lib/server/appleIap.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText

async function run({ listed = true, isTest = true, isComp = false, environment = "Sandbox", prior = null, unavailable = false, status = null } = {}) {
  const row = {
    id, slug: "synthetic-test", plan: "found", subscription_status: status,
    is_test: isTest, is_comp: isComp, apple_environment: prior,
    billing_provider: prior ? "apple" : status ? "stripe" : null, retired_at: null,
  }
  const changes = []
  const filters = []
  const notices = []
  const module = { exports: {} }
  vm.runInNewContext(compiled, {
    module, exports: module.exports, Buffer, AbortSignal, console: { error() {} },
    process: { env: {
      APPLE_IAP_PRIVATE_KEY: key,
      APPLE_IAP_KEY_ID: "fixture-key",
      APPLE_IAP_ISSUER_ID: "fixture-issuer",
      APPLE_IAP_SANDBOX_COMPANY_IDS: listed ? id : "",
    } },
    fetch: async () => unavailable ? { status: 503, ok: false } : { ok: true, json: async () => ({
      bundleId: "app.foundco",
      data: [{ lastTransactions: [{ status: 1, signedTransactionInfo: encode({
        originalTransactionId: "100", productId: "app.foundco.pro.monthly",
        appAccountToken: id, bundleId: "app.foundco",
      }) }] }],
    }) },
    require: spec => ({
      "server-only": {},
      "node:crypto": crypto,
      "@/lib/supabase/admin": { createAdminClient: () => ({ from: () => ({
        select: () => ({ eq: field => ({ maybeSingle: async () => ({
          data: field === "id" || prior ? row : null,
        }) }) }),
        update: values => {
          changes.push(values)
          const builder = {
            eq(field, value) { filters.push([field, value]); return builder },
            is(field, value) { filters.push([field, value]); return builder },
            select: () => ({ maybeSingle: async () => ({ data: { id } }) }),
          }
          return builder
        },
      }) }) },
      "@/lib/activationEmails": { sendSiteLiveEmailOnce: async () => notices.push("email") },
      "@/lib/foundFunnelServer": { captureFoundActivationCompleted: async () => notices.push("analytics") },
    })[spec],
  })
  const result = await module.exports.syncAppleSubscription("101", { companyId: id, environment })
  return { result, changes, filters, notices }
}

for (const options of [{ listed: false }, { isTest: false }, { isComp: true, prior: "Sandbox" }]) {
  const { result, changes } = await run(options)
  assert.equal(result.reason, "sandbox_business")
  assert.equal(changes.length, 0)
}
const test = await run()
assert.equal(test.result.active, true)
assert.equal(test.changes[0].apple_environment, "Sandbox")
assert.ok(test.filters.some(([field, value]) => field === "is_test" && value === true))
assert.deepEqual(test.notices, [])

const live = await run({ environment: "Production", isTest: false, listed: false })
assert.equal(live.result.active, true)
assert.deepEqual(live.notices, ["email", "analytics"])
for (const [options, reason] of [
  [{ prior: "Production" }, "environment_conflict"],
  [{ status: "past_due" }, "has_card_plan"],
  [{ unavailable: true }, "apple_unavailable"],
]) {
  const { result, changes } = await run(options)
  assert.equal(result.reason, reason)
  assert.equal(changes.length, 0)
}
console.log("Apple Sandbox billing isolation and retry checks passed")
