import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { fillMissingPreviews } from "@/lib/server/mediaPreviews"

// Every 10 minutes: makes small grid previews for any photo or video that doesn't have one yet.
export const maxDuration = 300
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const result = await fillMissingPreviews(createAdminClient())
  return NextResponse.json(result)
}
