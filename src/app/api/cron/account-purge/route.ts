import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { purgeExpiredDeletions } from "@/lib/accountDeletion"

// Daily: permanently erases businesses whose owners deleted their account
// more than 30 days ago. Payment records are kept for taxes.
export const maxDuration = 300

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const results = await purgeExpiredDeletions(createAdminClient())
  const failed = results.filter(r => !r.ok)
  if (failed.length) console.error("[cron/account-purge] failures", failed)
  return NextResponse.json({ purged: results.filter(r => r.ok).length, failed: failed.length })
}
