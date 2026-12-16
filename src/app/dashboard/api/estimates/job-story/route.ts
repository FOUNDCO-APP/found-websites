import { requireDashboardAddonAccess } from "@/lib/dashboard/entitlements"
import { loadJobStory } from "@/lib/estimates/jobStory"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const guard = await requireDashboardAddonAccess("quote_payments")
  if (!guard.ok) return guard.response
  const jobId = new URL(req.url).searchParams.get("job_id")
  if (!jobId) return NextResponse.json({ error: "job_id required" }, { status: 400 })
  const story = await loadJobStory(guard.admin, guard.company.id, jobId)
  if (!story) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ story })
}
