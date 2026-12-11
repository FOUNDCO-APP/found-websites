import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/security/rateLimit"
import { sendTrackedEmail } from "@/lib/emailLog"

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"

export async function POST(req: NextRequest) {
  try {
    const { email, purpose: rawPurpose } = await req.json()
    const purpose: "login" | "reset" = rawPurpose === "reset" ? "reset" : "login"
    if (!email || !String(email).includes("@")) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 })
    }

    const normalizedEmail = String(email).toLowerCase().trim()
    const ipLimit = checkPublicRateLimit(req, { key: "magic-login-ip", limit: 20, windowMs: 15 * 60 * 1000 })
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit)

    const limit = checkPublicRateLimit(req, { key: `magic-login:${normalizedEmail}`, limit: 5, windowMs: 15 * 60 * 1000 })
    if (!limit.allowed) return rateLimitResponse(limit)

    const admin = createAdminClient()

    const { data, error } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: normalizedEmail,
      options: { redirectTo: `https://my.${ROOT_DOMAIN}/auth/callback${purpose === "reset" ? "?next=%2Fauth%2Fset-password" : ""}` },
    })

    // No account for this email: answer exactly like a real send so the form
    // never reveals which emails have Found accounts.
    if (error || !data?.properties?.action_link) {
      console.error("[send-login] link generation failed")
      return NextResponse.json({ ok: true })
    }

    const link = data.properties.action_link
    const code = typeof data.properties.email_otp === "string" ? data.properties.email_otp : ""
    const isReset = purpose === "reset"

    const sent = await sendTrackedEmail({
      to: normalizedEmail,
      subject: code
        ? `${code} is your Found ${isReset ? "reset" : "sign-in"} code`
        : "Your Found link \u2192",
      html: buildMagicLinkEmail(link, code, isReset),
      text: [
        code ? `Your Found ${isReset ? "reset" : "sign-in"} code: ${code}` : "",
        code ? "Type it in the Found app or website." : "",
        `Or open this link: ${link}`,
        "",
        "This code and link expire in 60 minutes and can only be used once.",
        "If you didn't request this, you can safely ignore it.",
      ].filter((line, i) => line || i === 3).join("\n"),
      recipientType: "client_owner",
      emailType: isReset ? "password_reset_code" : "magic_link_login",
      source: "dashboard/api/send-login",
      admin,
    })

    if (!sent) {
      return NextResponse.json({ error: "Couldn't send your login link. Please try again." }, { status: 502 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    console.error("[send-login] request failed")
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}

function buildMagicLinkEmail(link: string, code: string, isReset: boolean) {
  const codeBlock = code ? `
          <!-- Code -->
          <tr>
            <td align="center" style="padding:0 0 12px;">
              <p style="margin:0 0 14px;font-size:11px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:rgba(255,255,255,0.35);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">Your code</p>
              <div style="display:inline-block;padding:18px 28px;border-radius:18px;background:rgba(50,208,116,0.08);border:1px solid rgba(50,208,116,0.3);font-size:40px;font-weight:600;letter-spacing:0.28em;color:#ffffff;font-family:'SF Mono',Menlo,Consolas,monospace;">${code}</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 0 44px;">
              <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);line-height:1.6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">Type it in the Found app. Or use the button below.</p>
            </td>
          </tr>
` : ""
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Your Found link</title>
</head>
<body style="margin:0;padding:0;background:#080A09;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">

  <!--[if mso]><table width="100%"><tr><td><![endif]-->

  <!-- Hidden preheader -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;color:#080A09;">
    One tap. Your site, your leads &mdash; open and waiting.&nbsp;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;&zwnj;
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#080A09;min-height:100%;">
    <tr>
      <td align="center" style="padding:60px 24px 80px;">
        <table width="100%" style="max-width:460px;" cellpadding="0" cellspacing="0" border="0">

          <!-- Wordmark -->
          <tr>
            <td align="center" style="padding:0 0 64px;">
              <span style="font-size:16px;font-weight:300;color:#ffffff;letter-spacing:14px;text-transform:uppercase;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">FOUND</span>
            </td>
          </tr>

          <!-- Headline -->
          <tr>
            <td align="center" style="padding:0 0 16px;">
              <h1 style="margin:0;font-size:52px;font-weight:200;color:#ffffff;letter-spacing:-0.03em;line-height:1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                ${isReset ? "Reset your password." : "You're in."}
              </h1>
            </td>
          </tr>

          <!-- Subtext -->
          <tr>
            <td align="center" style="padding:0 0 52px;">
              <p style="margin:0;font-size:17px;font-weight:300;color:rgba(255,255,255,0.38);line-height:1.7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                ${isReset ? "Enter this code to choose a new password." : "Your site. Your leads. Your dashboard.<br>Everything waiting &mdash; one tap away."}
              </p>
            </td>
          </tr>
${codeBlock}
          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding:0 0 52px;">
              <a href="${link}"
                style="display:inline-block;background:#32D074;color:#080A09;font-size:13px;font-weight:900;padding:20px 48px;border-radius:100px;text-decoration:none;letter-spacing:0.16em;text-transform:uppercase;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                ${isReset ? "Choose New Password" : "Open Dashboard"} &rarr;
              </a>
            </td>
          </tr>

          <!-- Rule -->
          <tr>
            <td style="padding:0 0 36px;">
              <div style="height:1px;background:rgba(255,255,255,0.07);"></div>
            </td>
          </tr>

          <!-- Expiry -->
          <tr>
            <td align="center" style="padding:0 0 16px;">
              <p style="margin:0 0 14px;font-size:11px;color:rgba(255,255,255,0.18);line-height:1.9;letter-spacing:0.02em;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                This code and link expire in 60&nbsp;minutes and can only be used once.<br>
                If you didn't request this, you can safely ignore it.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:48px 0 0;">
              <p style="margin:0;font-size:10px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:rgba(255,255,255,0.1);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                Found Co.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

  <!--[if mso]></td></tr></table><![endif]-->
</body>
</html>`
}
