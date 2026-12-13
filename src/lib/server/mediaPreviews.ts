import "server-only"
import { execFile } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"
import sharp from "sharp"
import { isVideoMedia } from "@/lib/mediaKind"
import type { createAdminClient } from "@/lib/supabase/admin"

// Small grid pictures, like the iPhone Photos grid: photos get a 480px preview and
// videos get one still frame. Made on the server so they never depend on the phone.
const BUCKET = "company-assets"
const EDGE = 480
const MAX_SOURCE_BYTES = 120 * 1024 * 1024
const run = promisify(execFile)

type Admin = ReturnType<typeof createAdminClient>
export type PreviewRow = { id: string; company_id: string; url: string; thumb_url?: string | null; poster_url?: string | null }

function ffmpegPath(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("ffmpeg-static") as string | null
    return path || null
  } catch { return null }
}

async function download(url: string): Promise<Buffer> {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`download ${res.status}`)
  const length = Number(res.headers.get("content-length") ?? 0)
  if (length > MAX_SOURCE_BYTES) throw new Error("too large")
  return Buffer.from(await res.arrayBuffer())
}

async function videoFrame(source: Buffer): Promise<Buffer> {
  const ffmpeg = ffmpegPath()
  if (!ffmpeg) throw new Error("ffmpeg unavailable")
  const dir = await mkdtemp(join(tmpdir(), "found-poster-"))
  try {
    const input = join(dir, "in"), output = join(dir, "out.jpg")
    await writeFile(input, source)
    await run(ffmpeg, ["-y", "-loglevel", "error", "-ss", "0.1", "-i", input, "-frames:v", "1",
      "-vf", `scale=${EDGE}:${EDGE}:force_original_aspect_ratio=decrease`, "-q:v", "4", output], { timeout: 45_000 })
    return await readFile(output)
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

async function imagePreview(source: Buffer): Promise<Buffer> {
  return sharp(source, { failOn: "none" }).rotate()
    .resize(EDGE, EDGE, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 76, mozjpeg: true }).toBuffer()
}

export async function makeMediaPreview(admin: Admin, row: PreviewRow): Promise<boolean> {
  const video = isVideoMedia(row.url)
  try {
    const source = await download(row.url)
    const jpeg = video ? await videoFrame(source) : await imagePreview(source)
    if (jpeg.length < 512) throw new Error("empty preview")
    const path = `${row.company_id}/${video ? "posters" : "thumbs"}/${row.id}.jpg`
    const { error: uploadError } = await admin.storage.from(BUCKET).upload(path, jpeg, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" })
    if (uploadError) throw uploadError
    const publicUrl = `${admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
    const patch = video ? { poster_url: publicUrl, poster_path: path } : { thumb_url: publicUrl, thumb_path: path }
    const { error } = await admin.from("company_photos").update(patch).eq("id", row.id).eq("company_id", row.company_id)
    if (error) throw error
    return true
  } catch (error) {
    console.error("[media-preview] failed", row.id, error instanceof Error ? error.message : error)
    await admin.from("company_photos").update({ preview_failed_at: new Date().toISOString() }).eq("id", row.id)
    return false
  }
}

// Fills in previews that are missing, newest first. Items that failed wait a day before retrying.
export async function fillMissingPreviews(admin: Admin, { limit = 40, deadlineMs = 240_000 } = {}) {
  const started = Date.now()
  const retryAfter = new Date(Date.now() - 24 * 60 * 60_000).toISOString()
  const { data, error } = await admin.from("company_photos")
    .select("id, company_id, url, thumb_url, poster_url")
    .or("thumb_url.is.null,poster_url.is.null")
    .or(`preview_failed_at.is.null,preview_failed_at.lt.${retryAfter}`)
    .order("created_at", { ascending: false })
    .limit(400)
  if (error) throw error
  const todo = (data ?? []).filter(row => isVideoMedia(row.url) ? !row.poster_url : !row.thumb_url).slice(0, limit)
  let made = 0, failed = 0
  for (const row of todo) {
    if (Date.now() - started > deadlineMs) break
    if (await makeMediaPreview(admin, row)) made++; else failed++
  }
  return { made, failed, remaining: Math.max(0, todo.length - made - failed) }
}
