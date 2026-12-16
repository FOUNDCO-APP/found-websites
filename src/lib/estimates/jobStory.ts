import { isVideoMedia } from "@/lib/mediaKind"
import type { createAdminClient } from "@/lib/supabase/admin"

export type JobStoryPhoto = { id: string; url: string; thumb: string }
export type JobStory = { name: string | null; overview: string | null; measurements: string | null; photos: JobStoryPhoto[] }

// The job's notes and photos, for the "About this job" part of an estimate.
// Photos only (no videos), newest first, the cover photo leading.
export async function loadJobStory(
  admin: ReturnType<typeof createAdminClient>,
  companyId: string,
  jobId: string,
  limit = 8,
): Promise<JobStory | null> {
  const { data: job } = await admin
    .from("photo_albums")
    .select("id, name, notes_overview, notes, notes_measurements, cover_photo_id")
    .eq("id", jobId)
    .eq("company_id", companyId)
    .maybeSingle()
  if (!job) return null

  const { data: rows } = await admin
    .from("company_photos")
    .select("id, url, thumb_url")
    .eq("company_id", companyId)
    .eq("album_id", jobId)
    .order("created_at", { ascending: false })
    .limit(60)

  const photos = (rows ?? [])
    .filter(r => r.url && !isVideoMedia(r.url))
    .map(r => ({ id: String(r.id), url: String(r.url), thumb: String(r.thumb_url || r.url) }))
  if (job.cover_photo_id) {
    const i = photos.findIndex(p => p.id === job.cover_photo_id)
    if (i > 0) photos.unshift(...photos.splice(i, 1))
  }

  const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null)
  return {
    name: clean(job.name),
    overview: clean(job.notes_overview) ?? clean(job.notes),
    measurements: clean(job.notes_measurements),
    photos: photos.slice(0, limit),
  }
}

// Measurements are typed as free text; show each line or comma part as its own chip.
export function measurementChips(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\n|;|,(?![^(]*\))/)
    .map(s => s.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean)
    .slice(0, 12)
}
