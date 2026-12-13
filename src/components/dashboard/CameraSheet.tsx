"use client"

import React, { useRef, useState, useEffect } from "react"
import AnnotationEditor from "@/components/dashboard/AnnotationEditor"
import CameraFormatControl from "@/components/dashboard/CameraFormatControl"
import type { DeviceCapture } from "@/lib/deviceUploadQueue"
import { createCameraProfileGuard, createProfiledRecorder, recordingMime, recordingMeasurement } from "@/lib/cameraRecordingProfile"
import { verifyCameraOrientation, verifyRecordedOrientation, type OrientationResult } from "@/lib/cameraOrientation"
import { CAMERA_ZOOM_LEVELS, supportsHardwareZoom, appliedZoomMatches, readZoomState, type CameraZoomLevel } from "@/lib/cameraZoom"
import { useUploadStatus, getUploadAttentionLabel, getQueueErrorLabel } from "@/components/dashboard/UploadStatusProvider"
import { isNativeCameraAvailable, openNativeCamera, readNativeCapture, deleteNativeCapture, nativeCaptureId, type NativeCapturedFile } from "@/lib/nativeCamera"

type AspectRatio = "16:9" | "4:3" | "1:1"
type CameraMode = "photo" | "video"
type ZoomLevel = CameraZoomLevel

// How long to wait for the iPhone camera's photos and videos to finish saving before showing the retry notice.
const NATIVE_SAVE_WAIT_MS = 60_000
const NATIVE_SAVE_RETRIES = 3
const NATIVE_SAVE_RETRY_GAP_MS = 1000

const RATIOS = [
  { label: "16:9", value: "16:9" as AspectRatio, w: 16, h: 9 },
  { label: "4:3", value: "4:3" as AspectRatio, w: 4, h: 3 },
  { label: "1:1", value: "1:1" as AspectRatio, w: 1, h: 1 },
]

type UploadProgress = NonNullable<DeviceCapture["uploadProgress"]>

type Capture = { previewUnreadable?: boolean; playbackOrientation?: OrientationResult["status"]; savedAt?: number; uploadProgress?: UploadProgress; id: string; previewUrl: string; fileName: string; albumId: string | null; state: DeviceCapture["state"] | "saving" | "save_failed"; localSaved: boolean; uploading: boolean; isVideo?: boolean; photoId?: string; storagePath?: string; uploadError?: boolean; errorCategory?: string; startedAt?: number }

// Address-bar/settings wording differs per platform â€” point at the right icon.
function blockedCameraMessage(): string {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : ""
  if (/iPhone|iPad|iPod/.test(ua)) {
    return "Camera is blocked. Tap the camera icon next to the address bar above and choose Allow."
  }
  if (/Android/.test(ua)) {
    return "Camera is blocked. Tap the lock or camera icon next to the address bar and turn Camera on."
  }
  return "Camera access denied. Allow camera in your browser settings."
}

export type UploadedPhoto = {
  id: string; url: string; for_website: boolean; for_social: boolean
  website_section: string | null; in_gallery: boolean; album_id: string | null; created_at: string
  storage_path: string
  media_type?: "photo" | "video"
  mime_type?: string | null
}

export default function CameraSheet({ onClose, onUploaded, pendingAlbumId, initialReviewCaptureId, destinationLabel }: {
  onClose: () => void
  onUploaded: (photo: UploadedPhoto) => void
  pendingAlbumId?: string | null
  initialReviewCaptureId?: string
  /** Job or album name shown at the top of the native iPhone camera (nothing is shown without one). */
  destinationLabel?: string
}) {
  const reviewOnly = !!initialReviewCaptureId
  // Inside the FoundCo iPhone app, photos and video use the native camera; the website/PWA keep the web camera.
  // "review": the owner tapped the iPhone camera's thumbnail; the review screen shows what was just taken
  // and its back arrow reopens the iPhone camera.
  const [nativeSession, setNativeSession] = useState<"idle" | "open" | "finishing" | "review">(() => (!initialReviewCaptureId && isNativeCameraAvailable()) ? "open" : "idle")
  const nativeStarted = useRef(false)
  const nativeWantsReview = useRef(false)
  const nativeReads = useRef(0)
  const takeNativeCaptureRef = useRef<((file: NativeCapturedFile, failure: string, tries?: number) => void) | null>(null)
  // iPhone camera files: kept until FoundCo's own copy is saved, so a failed read or save can be retried.
  const nativeFiles = useRef(new Map<string, NativeCapturedFile>())
  const failedNativeReads = useRef<{ file: NativeCapturedFile; failure: string; tries: number }[]>([])
  // iPhone app only: captures taken in this camera session, and why a save failed, so Done reports the real reason.
  const sessionIds = useRef(new Set<string>())
  const saveFailure = useRef<string | null>(null)
  const initialReviewResolved = useRef(false)
  const [reviewUnavailable, setReviewUnavailable] = useState(false)
  const uploadStatus    = useUploadStatus()
  const unsaved = useRef(new Map<string, { blob: Blob; fileName: string; albumId: string | null; saving: boolean }>())
  const queueRef = useRef(uploadStatus.deviceQueue)
  queueRef.current = uploadStatus.deviceQueue
  // Saves can be started from long-lived callbacks (the iPhone camera's), so they read the latest queue state, not the state when the camera opened.
  const uploadStatusRef = useRef(uploadStatus)
  uploadStatusRef.current = uploadStatus
  const albumRef = useRef(pendingAlbumId ?? null)
  albumRef.current = pendingAlbumId ?? null
  const notified = useRef(new Set<string>())
  const createdHere = useRef(new Set<string>())
  const retrying = useRef(new Set<string>())
  const mounted = useRef(true)
  const encoding = useRef(0)
  const [encodingBusy, setEncodingBusy] = useState(false)
  const requestedMode = useRef<CameraMode | null>(null)
  const [pendingMode, setPendingMode] = useState<CameraMode | null>(null)
  const [captureError, setCaptureError] = useState<string | null>(null)
  const [profileError, setProfileError] = useState(false)
  const [cameraRestart, setCameraRestart] = useState(0)
  const profileGuard = useRef(createCameraProfileGuard())
  const profileAvailable = useRef(false)
  const [profileBusy, setProfileBusy] = useState(false)
  const recordingDetails = useRef<ReturnType<typeof recordingMeasurement> | null>(null)
  const orientationRef = useRef<OrientationResult | null>(null)
  const orientationGeneration = useRef(0)
  const orientationAbort = useRef<AbortController | null>(null)
  const [orientation, setOrientation] = useState<OrientationResult | null>(null)
  const captureUrls = useRef(new Set<string>())
  const onUploadedRef = useRef(onUploaded)
  onUploadedRef.current = onUploaded
  const capturesRef = useRef<Capture[]>([])
  const selectedCaptureId = useRef<string | null>(null)
  const closeDialog = useRef<HTMLDialogElement>(null)
  const [closeNotice, setCloseNotice] = useState<string | null>(null)
  const [closeTitle, setCloseTitle] = useState("Uploads not finished")
  const videoRef        = useRef<HTMLVideoElement>(null)
  const canvasRef       = useRef<HTMLCanvasElement>(null)
  const streamRef       = useRef<MediaStream | null>(null)
  const recorderRef     = useRef<MediaRecorder | null>(null)
  const chunksRef       = useRef<Blob[]>([])
  const timerRef        = useRef<ReturnType<typeof setInterval> | null>(null)
  const hwZoomRef       = useRef(false)
  const stripRef        = useRef<HTMLDivElement>(null)

  const [ratio, setRatio]         = useState<AspectRatio>("16:9")
  const [photoPortrait, setPortrait] = useState(true)
  const [videoPortrait, setVideoPortrait] = useState(true)
  const videoTarget = useRef(true)
  const [facing, setFacing]       = useState<"environment" | "user">("environment")
  const [torchOn, setTorchOn]     = useState(false)
  const [torchOk, setTorchOk]     = useState(false)
  const [zoom, setZoom]           = useState<ZoomLevel>(1)
  const [hardwareZoomLevels, setHardwareZoomLevels] = useState<readonly ZoomLevel[]>([])
  const [zoomUncertain, setZoomUncertain] = useState(false)
  const [mode, setMode]           = useState<CameraMode>("photo")
  const [recording, setRecording] = useState(false)
  const portrait = mode === "video" ? videoPortrait : photoPortrait
  const [recSecs, setRecSecs]     = useState(0)
  const [captures, setCaptures]     = useState<Capture[]>([])
  const [reviewIndex, setReviewIndex] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [annotating, setAnnotating]   = useState(false)
  const [shutterFlash, setFlash]  = useState(false)
  const [ready, setReady]         = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [statusTick, setStatusTick] = useState(0)
  const statusNow = Date.now()

  useEffect(() => {
    if (closeNotice) closeDialog.current?.showModal()
  }, [closeNotice])

  function updateCaptures(change: (previous: Capture[]) => Capture[]) {
    const next = change(capturesRef.current)
    capturesRef.current = next
    setCaptures(next)
    if (selectedCaptureId.current) {
      const index = next.findIndex(c => c.id === selectedCaptureId.current)
      if (index < 0) selectedCaptureId.current = null
      setReviewIndex(index < 0 ? null : index)
    }
  }
  function selectReview(index: number | null) {
    selectedCaptureId.current = index === null ? null : capturesRef.current[index]?.id ?? null
    setReviewIndex(index)
  }
  const pendingCaptures = captures.filter(c => c.uploading || c.state === "saving")
  const attentionCaptures = captures.filter(c => c.uploadError || c.state === "save_failed" || c.previewUnreadable)
  const unreadableCaptures = captures.filter(c => c.errorCategory === "integrity" || c.previewUnreadable)
  const deviceSavedCaptures = captures.filter(c => !c.photoId && c.localSaved && !c.uploading && c.state !== "needs_attention")
  const queueNotice = getQueueErrorLabel(uploadStatus.queueError)
  function captureLabel(capture: Capture): string {
    if (capture.errorCategory === "integrity") return "Couldn’t read this capture."
    if (capture.previewUnreadable && (capture.localSaved || capture.photoId)) return "Couldn’t read this capture."
    if (capture.photoId) return capture.playbackOrientation === "mismatch" ? "Uploaded · Check video framing" : "Uploaded"
    if (capture.state === "saving") return "Saving…"
    if (!capture.localSaved) return "Couldn’t save on this device. Keep this camera open."
    if (capture.previewUnreadable) return "Couldn’t read this capture."
    if (queueNotice) return `Saved on this device · ${queueNotice}`
    if (capture.uploading) {
      const progress = capture.uploadProgress
      if (progress?.stage === "finalizing") return "Finishing upload…"
      const percent = progress && Number.isFinite(progress.bytesUploaded) && Number.isFinite(progress.bytesTotal) && progress.bytesTotal > 0
        ? Math.min(100, Math.max(0, Math.floor(progress.bytesUploaded / progress.bytesTotal * 100))) : null
      return percent === null ? `Uploading ${capture.isVideo ? "video" : "photo"}…` : `Uploading ${capture.isVideo ? "video" : "photo"} · ${percent}%`
    }
    if (capture.state === "needs_attention") return `Saved on this device · ${getUploadAttentionLabel(capture.errorCategory)}`
    return statusNow - (capture.savedAt ?? 0) < 2600 ? "Saved on this device" : "1 waiting to upload"
  }
  const unfinished = captures.filter(c => !c.photoId)
  const unprotected = unfinished.filter(c => !c.localSaved && c.errorCategory !== "integrity")
  const localSummary = unprotected.length ? (unprotected.length === 1 ? captureLabel(unprotected[0]) : unprotected.some(c => c.state !== "saving") ? "Couldn’t save on this device. Keep this camera open." : "Saving…")
    : unreadableCaptures.length ? "A capture needs attention."
    : unfinished.length && queueNotice ? `Saved on this device · ${queueNotice}`
    : unfinished.length === 1 ? captureLabel(unfinished[0]) : unfinished.length
    ? [pendingCaptures.length ? `${pendingCaptures.length} saving or uploading` : "", deviceSavedCaptures.length ? `${deviceSavedCaptures.length} waiting to upload` : "", attentionCaptures.length ? `${attentionCaptures.length} need attention` : ""].filter(Boolean).join(" · ")
    : captures.some(c => c.photoId && statusNow - (c.startedAt ?? 0) < 2600) ? "Uploaded" : queueNotice
  useEffect(() => {
    const now = Date.now()
    const expiry = captures.flatMap(c => [c.savedAt, c.photoId ? c.startedAt : undefined])
      .filter((time): time is number => typeof time === "number" && time + 2600 > now)
      .map(time => time + 2600)
    if (!expiry.length) return
    const timer = setTimeout(() => setStatusTick(t => t + 1), Math.max(1, Math.min(...expiry) - now))
    return () => clearTimeout(timer)
  }, [captures, statusTick])
  const spinner = <span aria-hidden="true" className="camera-upload-spinner" />

  useEffect(() => uploadStatus.registerCameraPresentation(), [uploadStatus.registerCameraPresentation])
  useEffect(() => {
    mounted.current = true
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current.size || encoding.current || recorderRef.current?.state === "recording") {
        event.preventDefault()
        event.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", warn)
    return () => {
      mounted.current = false
      requestedMode.current = null
      profileGuard.current.invalidate()
      orientationGeneration.current++; orientationAbort.current?.abort()
      window.removeEventListener("beforeunload", warn)
      if (timerRef.current) clearInterval(timerRef.current)
      if (recorderRef.current?.state === "recording") recorderRef.current.stop()
      unsaved.current.clear()
      queueRef.current?.releaseUploaded()
      for (const url of captureUrls.current) URL.revokeObjectURL(url)
      captureUrls.current.clear()
    }
  }, [])

  function applyQueueRow(row: DeviceCapture) {
    if (!mounted.current) return
    const previous = capturesRef.current.find(c => c.id === row.id || c.fileName === row.fileName)
    // Uploaded memory rows from an earlier camera opening are not new captures.
    if (!previous && row.state === "uploaded") return
    // Reopened unreadable rows are not new unsaved camera originals. Keep any
    // real in-memory original on its existing save-failed path instead.
    const integrity = row.errorCategory === "integrity" && !unsaved.current.has(row.id)
    let previewUrl = previous?.previewUrl ?? ""
    let previewUnreadable = previous?.previewUnreadable ?? false
    if (!previewUrl && !integrity) {
      try { previewUrl = URL.createObjectURL(row.blob) } catch { previewUnreadable = true }
    }
    if (previewUrl) captureUrls.current.add(previewUrl)
    const capture: Capture = {
      previewUnreadable, playbackOrientation: previous?.playbackOrientation,
      savedAt: previous?.savedAt ?? (row.localSaved ? previous?.state === "saving" ? Date.now() : row.createdAt : undefined),
      uploadProgress: row.uploadProgress, id: row.id, previewUrl, fileName: row.fileName, albumId: row.albumId,
      state: integrity ? "needs_attention" : !row.localSaved && row.state !== "uploaded" ? "save_failed" : row.state,
      localSaved: row.localSaved, uploading: !integrity && row.state === "uploading",
      isVideo: row.mimeType.startsWith("video/") || row.fileName.startsWith("video-"),
      photoId: row.state === "uploaded" ? row.photo?.id : undefined,
      storagePath: row.state === "uploaded" ? row.photo?.storage_path : undefined,
      uploadError: integrity || (row.localSaved && row.state === "needs_attention"),
      errorCategory: row.errorCategory === "integrity" && !integrity ? "storage" : row.errorCategory,
      startedAt: previous?.state === row.state ? previous.startedAt : Date.now(),
    }
    if (!integrity && !row.localSaved && row.state !== "uploaded" && !unsaved.current.has(row.id)) {
      unsaved.current.set(row.id, { blob: row.blob, fileName: row.fileName, albumId: row.albumId, saving: false })
    }
    if (row.localSaved || row.state === "uploaded") {
      if (previous) unsaved.current.delete(previous.id)
      unsaved.current.delete(row.id)
    }
    updateCaptures(list => previous ? list.map(c => c.id === previous.id ? capture : c) : [capture, ...list])
    if (row.state === "uploaded" && row.photo && !notified.current.has(row.id)) {
      notified.current.add(row.id)
      if (createdHere.current.has(row.fileName)) onUploadedRef.current(row.photo)
      else window.dispatchEvent(new CustomEvent("found:photo-uploaded", { detail: { photo: row.photo } }))
    }
  }
  useEffect(() => {
    for (const row of uploadStatus.queueRows) applyQueueRow(row)
  }, [uploadStatus.queueRows])
  useEffect(() => {
    if (!initialReviewCaptureId || initialReviewResolved.current) return
    // The preceding hydration effect updates this ref synchronously. Its React
    // state render can still be empty here, especially when queueError is set.
    const index = capturesRef.current.findIndex(c => c.id === initialReviewCaptureId)
    if (index >= 0) { initialReviewResolved.current = true; selectReview(index) }
    else if (uploadStatus.queueReady && !uploadStatus.queueError && !uploadStatus.queueRows.some(row => row.id === initialReviewCaptureId && row.state !== "uploaded")) {
      initialReviewResolved.current = true; setReviewUnavailable(true)
    }
  }, [initialReviewCaptureId, captures, uploadStatus.queueReady, uploadStatus.queueRows, uploadStatus.queueError])

  async function saveOnDevice(id: string) {
    const entry = unsaved.current.get(id)
    const queue = queueRef.current
    const status = uploadStatusRef.current
    if (!entry || entry.saving || !mounted.current) return
    if (!queue) {
      if (!status.accountId || !status.companyId || status.queueError) { saveFailure.current = "unavailable"; updateCaptures(list => list.map(c => c.id === id ? { ...c, state: "save_failed", uploading: false } : c)) }
      return
    }
    if (!status.queueReady && !status.queueError) { saveFailure.current = "queue-not-ready"; return }
    entry.saving = true
    updateCaptures(list => list.map(c => c.id === id ? { ...c, state: "saving", uploading: false } : c))
    try {
      const nativeFile = nativeFiles.current.get(id)
      // Newer app builds keep the original in the app's own folder until the cloud has it;
      // the queue deletes it then. Older builds use a temporary file that can go now.
      const keepNative = !!nativeFile?.durable
      const row = await queue.enqueue(entry.blob, { id, fileName: entry.fileName, albumId: entry.albumId, ...(keepNative ? { nativePath: nativeFile!.path } : {}) })
      if (nativeFile) { nativeFiles.current.delete(id); if (!keepNative) void deleteNativeCapture(nativeFile) }
      if (mounted.current) applyQueueRow(row)
    } catch (caught) {
      const diagnostic = (caught as { diagnostic?: { category?: string; operation?: string; errorName?: string } } | null)?.diagnostic
      saveFailure.current = diagnostic?.category === "capacity" || diagnostic?.category === "quota" ? diagnostic.category
        : [diagnostic?.category ?? "unknown", diagnostic?.operation, diagnostic?.errorName, (caught as { rawName?: string } | null)?.rawName !== diagnostic?.errorName ? (caught as { rawName?: string } | null)?.rawName : undefined,
          typeof document !== "undefined" && document.visibilityState !== "visible" ? "hidden" : undefined].filter(Boolean).join("/")
      if (mounted.current) updateCaptures(list => list.map(c => c.id === id ? { ...c, state: "save_failed", uploading: false, localSaved: false } : c))
    } finally {
      entry.saving = false
    }
  }
  useEffect(() => {
    if (!uploadStatus.queueReady && !uploadStatus.queueError) return
    for (const id of unsaved.current.keys()) {
      if (capturesRef.current.find(c => c.id === id)?.state === "saving") void saveOnDevice(id)
    }
  }, [uploadStatus.queueReady, uploadStatus.queueError, uploadStatus.deviceQueue])

  async function retryCapture(id: string) {
    if (retrying.current.has(id)) return
    const capture = capturesRef.current.find(c => c.id === id)
    if (!capture || capture.photoId || capture.uploading || capture.previewUnreadable || ["auth", "size", "business", "integrity"].includes(capture.errorCategory ?? "")) return
    retrying.current.add(id)
    try {
      if (capture.state === "save_failed") await saveOnDevice(id)
      else if (capture.state === "needs_attention") await queueRef.current?.retry(id)
    } catch { /* The queue reports safe attention state; never expose transport details. */ }
    finally { retrying.current.delete(id) }
  }

  function retainCapture(blob: Blob, fileName: string, knownId?: string | null) {
    if (!mounted.current) return
    const id = knownId ?? crypto.randomUUID()
    sessionIds.current.add(id)
    createdHere.current.add(fileName)
    const previewUrl = URL.createObjectURL(blob)
    captureUrls.current.add(previewUrl)
    unsaved.current.set(id, { blob, fileName, albumId: albumRef.current, saving: false })
    updateCaptures(list => [{ id, previewUrl, fileName, albumId: albumRef.current, state: "saving", localSaved: false, uploading: false, isVideo: blob.type.startsWith("video/") || fileName.startsWith("video-") }, ...list])
    void saveOnDevice(id)
    return id
  }

  async function checkPreviewOrientation(track: MediaStreamTrack) {
    const video = videoRef.current
    if (!video || !profileAvailable.current || !mounted.current) return
    const generation = ++orientationGeneration.current
    orientationAbort.current?.abort()
    const controller = new AbortController()
    orientationAbort.current = controller
    orientationRef.current = null; setOrientation(null)
    const current = () => mounted.current && generation === orientationGeneration.current
      && streamRef.current?.getVideoTracks()[0] === track && profileAvailable.current
    const result = await verifyCameraOrientation(video, track, videoTarget.current, { signal: controller.signal, isCurrent: current })
    if (!current()) return
    orientationRef.current = result; setOrientation(result)
  }

  // Start / restart camera stream
  useEffect(() => {
    if (reviewOnly) return // Reviewing pending originals must not request camera/mic permission.
    if (nativeSession !== "idle") return // The native iPhone camera is open or finishing.
    profileGuard.current.invalidate()
    profileAvailable.current = false
    orientationGeneration.current++; orientationAbort.current?.abort(); orientationRef.current = null; setOrientation(null)
    let alive = true
    let frameTimeout: ReturnType<typeof setTimeout> | null = null
    ;(async () => {
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
      hwZoomRef.current = false
      setHardwareZoomLevels([])
      setZoomUncertain(false)
      setReady(false); setError(null); setProfileError(false); setTorchOn(false); setTorchOk(false)

      // Proactive check where supported (Chrome/Android) â€” skips straight to
      // guidance instead of showing a dead black screen if already blocked.
      // Safari doesn't reliably support querying "camera", so this is a
      // best-effort early exit, not something the rest of the flow depends on.
      try {
        const status = await navigator.permissions?.query?.({ name: "camera" as PermissionName })
        if (status?.state === "denied") {
          if (alive) setError(blockedCameraMessage())
          return
        }
      } catch {
        // Permissions API unsupported/unqueryable for "camera" â€” fall through to getUserMedia.
      }

      const videoConstraints = { facingMode: facing, width: { ideal: 4096 }, height: { ideal: 3072 } }
      let stream: MediaStream
      if (!navigator.mediaDevices?.getUserMedia) {
        if (alive) setError("The camera isn’t available here. Close and try again.")
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: true })
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false })
        } catch (cameraError) {
          if (alive) setError(cameraError instanceof DOMException && cameraError.name === "NotAllowedError" ? blockedCameraMessage() : "Camera couldn’t start. Try opening the camera again.")
          return
        }
      }

      if (!alive) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream

      // Safety net for a documented WebKit quirk: getUserMedia can resolve
      // with a stream that never actually produces a frame when permission
      // is in a stale/blocked state, without ever rejecting the promise.
      // A missing frame is not evidence that camera permission was denied.
      frameTimeout = setTimeout(() => {
        if (alive && !videoRef.current?.videoWidth) {
          setError("Camera hasn’t started. Try opening the camera again.")
          streamRef.current?.getTracks().forEach(t => t.stop())
          streamRef.current = null
        }
      }, 4000)

      const track = stream.getVideoTracks()[0]
      const caps = (track.getCapabilities?.() ?? {}) as Record<string, unknown>
      if (caps.torch) setTorchOk(true)
      try {
        const actualZoom = (track.getSettings() as MediaTrackSettings & { zoom?: number }).zoom
        if (typeof actualZoom === "number" && Number.isFinite(actualZoom) && actualZoom > 0) setHardwareZoomLevels(CAMERA_ZOOM_LEVELS.filter(level => supportsHardwareZoom(track, level)))
      } catch { /* Unknown zoom stays unavailable; camera capture still works. */ }
    })()
    return () => {
      alive = false
      if (frameTimeout) clearTimeout(frameTimeout)
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
  }, [facing, reviewOnly, cameraRestart, nativeSession])

  useEffect(() => {
    if (mode !== "video" || recording || encodingBusy) return
    const screenOrientation = window.screen.orientation
    const viewport = window.matchMedia("(orientation: portrait)")
    function syncOrientation() {
      if (recorderRef.current?.state === "recording" || encoding.current) return
      const type = screenOrientation?.type
      const legacyAngle = (window as Window & { orientation?: number }).orientation
      const next = type ? type.startsWith("portrait")
        : typeof legacyAngle === "number" ? legacyAngle % 180 === 0 : viewport.matches
      if (next === videoTarget.current) return
      videoTarget.current = next
      orientationGeneration.current++
      orientationAbort.current?.abort()
      orientationRef.current = null
      setOrientation(null)
      setVideoPortrait(next)
      const track = streamRef.current?.getVideoTracks()[0]
      if (track && profileAvailable.current) void checkPreviewOrientation(track)
    }
    syncOrientation()
    screenOrientation?.addEventListener("change", syncOrientation)
    window.addEventListener("orientationchange", syncOrientation)
    viewport.addEventListener("change", syncOrientation)
    return () => {
      screenOrientation?.removeEventListener("change", syncOrientation)
      window.removeEventListener("orientationchange", syncOrientation)
      viewport.removeEventListener("change", syncOrientation)
    }
  }, [mode, recording, encodingBusy])

  // Keep capture blocked while the browser changes the sensor profile. Stills
  // regain their original detail ideals when returning from Video to Photo.
  useEffect(() => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!ready || !track) return
    let active = true
    profileAvailable.current = false
    setProfileError(false)
    setProfileBusy(true)
    void profileGuard.current.request(track, mode, portrait, () => active && mounted.current && streamRef.current?.getVideoTracks()[0] === track)
      .then(async result => {
        if (result.status === "timeout" && active && mounted.current && streamRef.current?.getVideoTracks()[0] === track) {
          setProfileBusy(false); setProfileError(true)
          return
        }
        if (result.isCurrent()) {
          profileAvailable.current = true; setProfileBusy(false); setTorchOn(false)
          const appliedState = readZoomState(track, hwZoomRef.current)
          if (appliedState.level !== null) setZoom(appliedState.level)
          hwZoomRef.current = appliedState.hardware; setZoomUncertain(appliedState.uncertain)
          if (mode === "video") await checkPreviewOrientation(track)
        }
      })
    return () => { active = false; profileGuard.current.invalidate(); profileAvailable.current = false; orientationGeneration.current++; orientationAbort.current?.abort(); orientationRef.current = null }
  }, [ready, mode, photoPortrait, facing])

  useEffect(() => {
    const video = videoRef.current
    if (!video || mode !== "video") return
    const resized = () => {
      if (recorderRef.current?.state === "recording") return
      const track = streamRef.current?.getVideoTracks()[0]
      if (track && profileAvailable.current) void checkPreviewOrientation(track)
    }
    video.addEventListener("resize", resized)
    video.addEventListener("loadeddata", resized)
    video.addEventListener("canplay", resized)
    return () => { video.removeEventListener("resize", resized); video.removeEventListener("loadeddata", resized); video.removeEventListener("canplay", resized) }
  }, [mode, facing])

  function applyMode(next: CameraMode) {
    profileGuard.current.invalidate(); profileAvailable.current = false; orientationGeneration.current++; orientationAbort.current?.abort(); orientationRef.current = null; setOrientation(null); setProfileBusy(true); setMode(next)
  }
  function changeMode(next: CameraMode) {
    if (recording) return
    setCaptureError(null)
    // The last request wins; tapping the current mode cancels a queued switch.
    if (encoding.current) {
      requestedMode.current = next === mode ? null : next
      setPendingMode(requestedMode.current)
      return
    }
    requestedMode.current = null; setPendingMode(null)
    if (next !== mode) applyMode(next)
  }
  function beginEncoding() {
    encoding.current++
    if (mounted.current) setEncodingBusy(true)
  }
  function finishEncoding() {
    encoding.current = Math.max(0, encoding.current - 1)
    if (!mounted.current || encoding.current) return
    setEncodingBusy(false)
    const next = requestedMode.current
    requestedMode.current = null; setPendingMode(null)
    if (next) applyMode(next)
  }

  async function applyZoom(level: ZoomLevel) {
    if (profileBusy || recording || encoding.current || !profileAvailable.current) return
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    const digitalPhoto = mode === "photo" && level >= 1
    const hardware = supportsHardwareZoom(track, level) && hardwareZoomLevels.includes(level)
    if (!digitalPhoto && level !== 1 && !hardware) return
    // Digital photos use the existing source crop. Never invent zoom-out or
    // apply software zoom to video. Reset a prior hardware zoom before cropping.
    if (digitalPhoto && !hardware && !hwZoomRef.current) { setZoom(level); return }
    if (level === 1 && !hwZoomRef.current && !hardware) { setZoom(1); return }
    profileAvailable.current = false; setProfileBusy(true)
    const target = hardware ? level : 1
    const result = await profileGuard.current.request(track, mode, portrait, () => mounted.current && streamRef.current?.getVideoTracks()[0] === track, { zoom: target, ...(torchOk ? { torch: torchOn } : {}) } as MediaTrackConstraintSet)
    if (result.status === "timeout" && mounted.current && streamRef.current?.getVideoTracks()[0] === track) { setProfileBusy(false); setProfileError(true); return }
    if (!result.isCurrent()) return
    if (result.status === "applied" && appliedZoomMatches(track, target)) {
      hwZoomRef.current = hardware && level !== 1
      setZoom(level); setZoomUncertain(false)
    } else {
      setHardwareZoomLevels(previous => previous.filter(value => value !== target))
      const appliedState = readZoomState(track, true)
      hwZoomRef.current = appliedState.hardware; setZoomUncertain(appliedState.uncertain)
      if (appliedState.level !== null) setZoom(appliedState.level)
      // An ignored request is not successful zoom. Only fall back to the photo
      // crop when the source is still independently verified at its base zoom.
      if (digitalPhoto && appliedZoomMatches(track, 1)) { hwZoomRef.current = false; setZoom(level); setZoomUncertain(false) }
    }
    profileAvailable.current = true; setProfileBusy(false)
    if (mode === "video") await checkPreviewOrientation(track)
  }

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track || !torchOk || profileBusy || !profileAvailable.current || recording || encoding.current) return
    const next = !torchOn
    profileAvailable.current = false; setProfileBusy(true)
    const result = await profileGuard.current.request(track, mode, portrait, () => mounted.current && streamRef.current?.getVideoTracks()[0] === track, { torch: next, ...(hwZoomRef.current && !zoomUncertain ? { zoom } : {}) } as MediaTrackConstraintSet)
    if (result.status === "timeout" && mounted.current && streamRef.current?.getVideoTracks()[0] === track) { setProfileBusy(false); setProfileError(true); return }
    if (!result.isCurrent()) return
    if (result.status === "applied") setTorchOn(next)
    const hadHardwareZoom = hwZoomRef.current
    const appliedState = readZoomState(track, hadHardwareZoom)
    if (hadHardwareZoom || appliedState.hardware) {
      if (appliedState.level !== null) setZoom(appliedState.level)
      hwZoomRef.current = appliedState.hardware; setZoomUncertain(appliedState.uncertain)
    }
    profileAvailable.current = true; setProfileBusy(false)
    if (mode === "video") await checkPreviewOrientation(track)
  }

  // Compute canvas crop: zoom region first, then aspect ratio crop within it
  function getCrop(vw: number, vh: number, rw: number, rh: number, z: number) {
    const srcW = hwZoomRef.current ? vw : Math.round(vw / z)
    const srcH = hwZoomRef.current ? vh : Math.round(vh / z)
    const srcX = Math.round((vw - srcW) / 2)
    const srcY = Math.round((vh - srcH) / 2)
    const target = rw / rh
    const actual = srcW / srcH
    let sx = srcX, sy = srcY, sw = srcW, sh = srcH
    if (actual > target) {
      sw = Math.round(srcH * target)
      sx = srcX + Math.round((srcW - sw) / 2)
    } else {
      sh = Math.round(srcW / target)
      sy = srcY + Math.round((srcH - sh) / 2)
    }
    return { sx, sy, sw, sh }
  }

  async function shoot() {
    if (!videoRef.current || !canvasRef.current || !ready || !profileAvailable.current || encoding.current) return
    setFlash(true)
    setTimeout(() => setFlash(false), 120)
    const video = videoRef.current
    const canvas = canvasRef.current
    setCaptureError(null)
    beginEncoding()
    let finished = false
    const finish = () => { if (!finished) { finished = true; finishEncoding() } }
    try {
      const { sx, sy, sw, sh } = getCrop(video.videoWidth, video.videoHeight, currentR.w, currentR.h, zoom)
      canvas.width = sw; canvas.height = sh
      const context = canvas.getContext("2d")
      if (!context) throw new Error("Canvas unavailable")
      context.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh)
      canvas.toBlob(blob => {
        if (finished) return
        try {
          if (!mounted.current) return
          if (blob) retainCapture(blob, `photo-${crypto.randomUUID()}.jpg`)
          else setCaptureError("Photo couldn’t be taken. Try again.")
        } finally { finish() }
      }, "image/jpeg", 0.92)
    } catch {
      if (mounted.current) setCaptureError("Photo couldn’t be taken. Try again.")
      finish()
    }
  }

  function startRecording() {
    if (!profileAvailable.current || encoding.current > 0 || recorderRef.current?.state === "recording") return
    const frame = videoRef.current
    const verified = orientationRef.current
    const frameMatches = frame && frame.readyState >= 2 && (portrait ? frame.videoWidth / frame.videoHeight < .98 : frame.videoWidth / frame.videoHeight > 1.02)
    if (!frameMatches || verified?.status !== "verified" || verified.requested !== (portrait ? "portrait" : "landscape")) {
      const track = streamRef.current?.getVideoTracks()[0]
      if (track) void checkPreviewOrientation(track)
      return
    }
    const stream = streamRef.current
    if (!stream) return
    let mr: MediaRecorder
    try { mr = createProfiledRecorder(stream) }
    catch { setCloseNotice("Video couldn’t start. Try opening the camera again."); return }
    const chunks: Blob[] = []
    const initialDetails = recordingMeasurement(mr, stream.getVideoTracks()[0])
    recordingDetails.current = initialDetails
    mr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data) }
    mr.onstop = () => {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
      if (mounted.current) setRecording(false)
      try {
        const mimeType = recordingMime(mr, chunks)
        chunksRef.current = chunks
        if (chunks.length) {
          const blob = new Blob(chunks, { type: mimeType })
          recordingDetails.current = { ...initialDetails, blobBytes: blob.size, blobMime: mimeType || null }
          if (mimeType) {
            const id = uploadVideo(mimeType)
            // Retention starts before playback inspection; never discard or
            // rewrite original bytes because a browser cannot decode them.
            if (id) void verifyRecordedOrientation(blob, portrait, { isCurrent: () => mounted.current }).then(result => {
              if (mounted.current) updateCaptures(list => list.map(c => c.id === id ? { ...c, playbackOrientation: result.status } : c))
            })
          }
          else {
            // Keep the original bytes even when a browser reports an unknown
            // container. Do not invent a MIME/extension or discard a recording.
            retainCapture(blob, `video-${crypto.randomUUID()}.bin`)
            chunksRef.current = []
            setCloseNotice("Video format needs attention. Keep Found open while saving.")
          }
        } else setCloseNotice("Video couldn’t be saved. Please record it again.")
      } finally { finishEncoding() }
    }
    recorderRef.current = mr
    try { mr.start(250) }
    catch { recorderRef.current = null; setCloseNotice("Video couldn’t start. Try opening the camera again."); return }
    setRecording(true)
    setRecSecs(0)
    timerRef.current = setInterval(() => setRecSecs(s => s + 1), 1000)
  }

  function stopRecording() {
    if (recorderRef.current?.state !== "recording") return
    beginEncoding()
    recorderRef.current?.stop()
    if (timerRef.current) clearInterval(timerRef.current)
    setRecording(false)
  }

  function uploadVideo(mimeType: string) {
    const ext = mimeType.includes("mp4") ? "mp4" : "webm"
    const blob = new Blob(chunksRef.current, { type: mimeType })
    const id = retainCapture(blob, `video-${crypto.randomUUID()}.${ext}`)
    chunksRef.current = []
    return id
  }

  async function handleAnnotationSave(blob: Blob) {
    const capture = reviewIndex === null ? undefined : captures[reviewIndex]
    if (!capture?.photoId || unsaved.current.has(capture.id)) return
    setAnnotating(false)
    retainCapture(blob, `annotated-${crypto.randomUUID()}.jpg`)
    selectReview(0)
  }

  async function deleteCapture(capture: Capture) {
    if (unsaved.current.has(capture.id)) return
    const unreadable = capture.errorCategory === "integrity" || capture.previewUnreadable
    if (!capture.photoId && unreadable) {
      const queue = queueRef.current
      if (!queue) return
      try {
        await queue.discard(capture.id)
        if (queue.getSnapshot().some(row => row.id === capture.id)) return
      } catch { return /* Preserve the entry and its bytes when deletion fails. */ }
    } else if (!capture.photoId) return
    updateCaptures(prev => prev.filter(c => c.id !== capture.id))
    selectReview(null)
    setConfirmDelete(false)
    URL.revokeObjectURL(capture.previewUrl)
    captureUrls.current.delete(capture.previewUrl)
    if (capture.photoId && capture.storagePath) {
      await fetch("/api/photos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: capture.photoId, storage_path: capture.storagePath }),
      })
    }
  }

  function markPreviewUnreadable(id: string) {
    if (!mounted.current || capturesRef.current.find(c => c.id === id)?.previewUnreadable) return
    // Presentation only: do not mutate upload state, storage or original bytes.
    updateCaptures(list => list.map(c => c.id === id ? { ...c, previewUnreadable: true } : c))
  }

  function handleShutter() {
    if (!recording && !profileAvailable.current) return
    if (mode === "photo") shoot()
    else if (recording) stopRecording()
    else startRecording()
  }

  // Native iPhone camera: each photo and video goes through the same save-and-upload path as web captures.
  useEffect(() => {
    if (nativeSession !== "open" || nativeStarted.current) return
    nativeStarted.current = true
    saveFailure.current = null
    takeNativeCaptureRef.current = takeNativeCapture
    function takeNativeCapture(file: NativeCapturedFile, failure: string, tries = 0) {
      nativeReads.current++
      readNativeCapture(file)
        .then(blob => {
          if (!mounted.current) return
          // The temporary iPhone file is removed only after FoundCo's own copy is saved.
          // The app names each capture with its own ID; keeping it means a capture can never upload twice.
          const id = retainCapture(blob, file.fileName, nativeCaptureId(file.fileName))
          if (id) nativeFiles.current.set(id, file)
        })
        // A capture that couldn't be handed over keeps its iPhone copy and is read again after the camera closes.
        .catch(() => {
          if (!mounted.current) return
          if (tries < NATIVE_SAVE_RETRIES) failedNativeReads.current.push({ file, failure, tries: tries + 1 })
          else setCaptureError(failure)
        })
        .finally(() => { nativeReads.current-- })
    }
    ;(async () => {
      try {
        const result = await openNativeCamera({ destinationLabel, videoCodec: "h264",
          companyId: uploadStatusRef.current.companyId ?? undefined, accountId: uploadStatusRef.current.accountId ?? undefined,
          albumId: albumRef.current }, {
          onPhoto: photo => takeNativeCapture(photo, "A photo couldn’t be saved. Try again."),
          onVideo: video => takeNativeCapture(video, "A video couldn’t be saved. Try again."),
        })
        if (!mounted.current) return
        nativeWantsReview.current = !!result.review
        // Older app builds hand video back to the web camera; newer builds record it natively.
        if (result.switchTo === "video") {
          applyMode("video")
          setNativeSession("idle")
        } else {
          setNativeSession("finishing")
        }
      } catch (nativeError) {
        // Permission off: say how to fix it. Either way, fall back to the web camera.
        const code = (nativeError as { code?: string } | null)?.code
        if (mounted.current) {
          if (code === "PERMISSION_DENIED") setCaptureError(nativeError instanceof Error ? nativeError.message : "Camera access is off. Turn it on in Settings > FoundCo > Camera.")
          setNativeSession("idle")
        }
      }
    })()
  }, [nativeSession])

  // After the native camera closes, wait until every photo and video is safely saved on the device, then close.
  // A capture still waiting its turn to save counts as saving; only a save that really failed
  // (or one that never finishes) stops the wait, so the owner sees the retry notice.
  useEffect(() => {
    if (nativeSession !== "finishing") return
    const started = Date.now()
    // Saves tried while the iPhone camera covered the screen can fail because the page was paused.
    // Now that FoundCo is back on screen, try each failed capture from this session again a few times.
    const retries = new Map<string, { count: number; at: number }>()
    const canRetry = (id: string) => (retries.get(id)?.count ?? 0) < NATIVE_SAVE_RETRIES
    const timer = setInterval(() => {
      const status = uploadStatusRef.current
      // Wait until FoundCo is back on screen and its save queue is ready before trying again.
      const canWork = (typeof document === "undefined" || document.visibilityState === "visible") && !!queueRef.current && status.queueReady
      if (!canWork) {
        if (Date.now() - started < NATIVE_SAVE_WAIT_MS) return
        clearInterval(timer)
        if (mounted.current) closeAfterNative()
        return
      }
      // Photos or videos that couldn't be handed over while the camera covered the screen: read them again.
      const pendingReads = failedNativeReads.current.splice(0)
      for (const read of pendingReads) takeNativeCaptureRef.current?.(read.file, read.failure, read.tries)
      // Retry any capture still waiting for the save queue (it may have become ready while the camera was open).
      for (const [id, entry] of unsaved.current) {
        if (!sessionIds.current.has(id) || entry.saving) continue
        const state = capturesRef.current.find(c => c.id === id)?.state
        if (state === "saving") void saveOnDevice(id)
        else if (state === "save_failed" && canRetry(id)) {
          const last = retries.get(id)
          if (last && Date.now() - last.at < NATIVE_SAVE_RETRY_GAP_MS) continue
          retries.set(id, { count: (last?.count ?? 0) + 1, at: Date.now() })
          void saveOnDevice(id)
        }
      }
      const stillSaving = nativeReads.current > 0 || encoding.current > 0 || failedNativeReads.current.length > 0
        || [...unsaved.current.entries()].some(([id, entry]) => {
          const state = capturesRef.current.find(c => c.id === id)?.state
          return entry.saving || state === "saving" || (sessionIds.current.has(id) && state === "save_failed" && canRetry(id))
        })
      if (stillSaving && Date.now() - started < NATIVE_SAVE_WAIT_MS) return
      clearInterval(timer)
      if (mounted.current) closeAfterNative()
    }, 250)
    return () => clearInterval(timer)
  }, [nativeSession])

  // After the iPhone camera: only this session's captures matter here. Earlier ones stay with the
  // upload status banner, which keeps retrying them, so they never block closing the camera.
  function closeAfterNative() {
    const notSaved = [...unsaved.current.keys()].filter(id => sessionIds.current.has(id))
    const unread = failedNativeReads.current.length
    if (unread && !notSaved.length) {
      // Their iPhone copies are kept; opening the camera again picks up fresh captures, so say what happened.
      setCloseTitle(unread === 1 ? "A capture couldn’t be saved" : "Some captures couldn’t be saved")
      setCloseNotice("FoundCo couldn’t pick up a photo or video from the camera. Tap Keep camera open and try again. (Code: read-failed)")
      return
    }
    if (!notSaved.length && !encoding.current) {
      unsaved.current.clear()
      // Thumbnail tapped in the iPhone camera: show the newest capture from this session instead of closing.
      const newest = nativeWantsReview.current ? capturesRef.current.findIndex(c => sessionIds.current.has(c.id)) : -1
      nativeWantsReview.current = false
      if (newest >= 0) {
        setNativeSession("review")
        selectReview(newest)
        return
      }
      handleClose()
      return
    }
    const reason = saveFailure.current
    setCloseTitle(notSaved.length === 1 ? "A capture couldn’t be saved" : "Some captures couldn’t be saved")
    setCloseNotice(reason === "capacity"
      ? "FoundCo is still holding earlier photos and videos that haven’t uploaded yet, and its space on this phone is full. Keep FoundCo open on Wi-Fi so they upload, then try again."
      : reason === "quota"
        ? "This iPhone is out of storage. Free up some space, then try again."
        : `This phone couldn’t save it. Tap Keep camera open, then tap the capture to try again. (Code: ${reason ?? "still-saving"})`)
  }

  // Leaving the review screen (back arrow, or its last capture deleted) goes back to the iPhone camera.
  useEffect(() => {
    if (nativeSession !== "review" || reviewIndex !== null) return
    nativeStarted.current = false
    setNativeSession("open")
  }, [nativeSession, reviewIndex])

  function handleClose() {
    if (recorderRef.current?.state === "recording") {
      stopRecording()
      setCloseNotice("Recording stopped. Keep this camera open while saving on this device.")
      return
    }
    if (unsaved.current.size || encoding.current) {
      setCloseNotice("Some captures haven’t been saved on this device. Keep this camera open while saving. Closing now can lose their originals.")
      return
    }
    profileGuard.current.invalidate(); profileAvailable.current = false
    orientationGeneration.current++; orientationAbort.current?.abort()
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    onClose()
  }

  // Auto-scroll filmstrip when selected photo changes
  useEffect(() => {
    if (reviewIndex === null || !stripRef.current) return
    const el = stripRef.current
    const thumbW = 72 + 10
    const target = reviewIndex * thumbW - (el.clientWidth / 2 - 36)
    el.scrollTo({ left: Math.max(0, target), behavior: "smooth" })
  }, [reviewIndex])

  const baseR    = RATIOS.find(r => r.value === ratio)!
  const currentR = (portrait && ratio !== "1:1") ? { ...baseR, w: baseR.h, h: baseR.w } : baseR
  const previewHost = useRef<HTMLDivElement>(null)
  const [previewGeometry, setPreviewGeometry] = useState<{ width: number; height: number; videoWidth: number; videoHeight: number; left: number; top: number } | null>(null)
  const visibleZoomLevels = CAMERA_ZOOM_LEVELS.filter(level => level === 1 || (mode === "photo" && level >= 1) || hardwareZoomLevels.includes(level))
  // Fit the existing capture rectangle into the whole display. Controls float
  // above it; neither camera constraints nor captured pixels are changed.
  useEffect(() => {
    const host = previewHost.current, video = videoRef.current
    if (!host || !video) return
    const measure = () => {
      const vw = video.videoWidth, vh = video.videoHeight
      if (!vw || !vh || !host.clientWidth || !host.clientHeight) { setPreviewGeometry(null); return }
      const crop = mode === "photo" ? getCrop(vw, vh, currentR.w, currentR.h, zoom) : { sx: 0, sy: 0, sw: vw, sh: vh }
      const scale = Math.min(host.clientWidth / crop.sw, host.clientHeight / crop.sh)
      const next = { width: crop.sw * scale, height: crop.sh * scale, videoWidth: vw * scale, videoHeight: vh * scale, left: -crop.sx * scale, top: -crop.sy * scale }
      setPreviewGeometry(previous => previous && Object.keys(next).every(key => previous[key as keyof typeof next] === next[key as keyof typeof next]) ? previous : next)
    }
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null
    observer?.observe(host)
    video.addEventListener("resize", measure)
    video.addEventListener("loadedmetadata", measure)
    window.addEventListener("resize", measure)
    measure()
    return () => { observer?.disconnect(); video.removeEventListener("resize", measure); video.removeEventListener("loadedmetadata", measure); window.removeEventListener("resize", measure) }
  }, [mode, ratio, portrait, zoom, ready, facing, profileBusy])
  const videoOrientationLabel = mode !== "video" ? undefined
    : !orientation ? "Checking orientation…"
    : orientation.status === "verified" && orientation.requested === (portrait ? "portrait" : "landscape") ? portrait ? "Portrait" : "Landscape"
    : orientation.status === "mismatch" ? `${portrait ? "Portrait" : "Landscape"} unavailable` : "Couldn’t check orientation"

  const readinessLabel = captureError ?? (profileError ? "Camera isn’t ready. Try restarting it."
    : encodingBusy ? mode === "photo" ? "Finishing photo…" : "Finishing video…"
    : profileBusy ? mode === "video" ? "Preparing video…" : "Preparing camera…"
    : mode === "video" && !orientation ? "Checking video frame…"
    : mode === "video" && orientation?.status === "mismatch" ? "Video frame doesn’t match. Hold the phone steady. If this persists, reopen the camera."
    : mode === "video" && orientation?.status === "unavailable" ? "Couldn’t check the video frame. Reopen the camera to try again." : null)
  // Actual unsaved-original guidance always takes priority over camera readiness.
  const cameraSummary = unprotected.length ? localSummary : readinessLabel ?? localSummary

  function fmtTime(s: number) {
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
  }

  return (
    <div className="found-camera" style={{ position: "fixed", inset: 0, zIndex: 200, backgroundColor: "#000", overflow: "hidden", userSelect: "none" }}>
      <canvas ref={canvasRef} style={{ display: "none" }} />
      {/* While FoundCo's own iPhone camera is open or saving, show plain black behind it,
          never the web camera's controls or frame. */}
      {nativeSession !== "idle" && nativeSession !== "review" && <div data-native-camera-cover role={nativeSession === "finishing" ? "status" : undefined} aria-hidden={nativeSession === "finishing" ? undefined : true} style={{ position: "absolute", inset: 0, zIndex: 100, backgroundColor: "#000", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, color: "white" }}>
        {nativeSession === "finishing" && !closeNotice && <>{spinner}<span style={{ fontSize: "1rem", fontWeight: 600 }}>Saving…</span></>}
      </div>}

      {/* Presentation maps the existing capture crop; the live source is unchanged. */}
      <div ref={previewHost} className="camera-preview" data-camera-preview>
        <div className="camera-preview-frame" data-camera-preview-frame style={{ position: "relative", overflow: "hidden", width: previewGeometry?.width ?? "100%", height: previewGeometry?.height ?? "100%" }}>
          <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={() => setReady(true)}
            style={previewGeometry ? { position: "absolute", maxWidth: "none", width: previewGeometry.videoWidth, height: previewGeometry.videoHeight, left: previewGeometry.left, top: previewGeometry.top }
              : { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
          <div className="camera-crop-guide" aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", display: mode === "photo" ? "flex" : "none", border: "1px solid rgba(255,255,255,0.35)" }} />
        </div>
      </div>

      {/* Shutter flash */}
      {shutterFlash && <div style={{ position: "absolute", inset: 0, backgroundColor: "white", zIndex: 50, pointerEvents: "none" }} />}

      {/* Error */}
      {error && (
        <div role="alert" style={{ position: "absolute", inset: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center", color: "white", padding: "0 32px" }}>
            <p style={{ fontSize: "0.9375rem", fontWeight: 600, marginBottom: 8 }}>{error}</p>
          </div>
        </div>
      )}

      {/* â”€â”€ Top bar â”€â”€ */}
      <div className="camera-topbar" aria-hidden={reviewOnly || reviewIndex !== null} inert={reviewOnly || reviewIndex !== null} style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 30,
        display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        padding: "max(env(safe-area-inset-top, 0px), 20px) 18px 16px",
      }}>
        {/* Close */}
        <button aria-label="Close camera" onClick={handleClose} style={{ width: 42, height: 42, borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.62)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.18)", cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>

        {/* Center: ratio + portrait toggle OR rec timer */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          {recording ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 100, padding: "6px 16px" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#FF3B30", animation: "rec-blink 1s ease-in-out infinite" }} />
              <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "white", fontVariantNumeric: "tabular-nums", letterSpacing: "0.04em" }}>{fmtTime(recSecs)}</span>
            </div>
          ) : mode === "video" ? (
            <span role="status" style={{ color: "white", background: "rgba(0,0,0,0.65)", borderRadius: 24, padding: "8px 14px" }}>{videoOrientationLabel}</span>
          ) : (
            <CameraFormatControl ratio={ratio} portrait={portrait} disabled={recording || profileBusy || encodingBusy || profileError} onRatioChange={setRatio} onPortraitChange={next => { profileGuard.current.invalidate(); profileAvailable.current = false; orientationGeneration.current++; orientationAbort.current?.abort(); orientationRef.current = null; setOrientation(null); setProfileBusy(true); setPortrait(next) }} />
          )}
        </div>

        {/* Flash */}
        <button aria-label="Toggle flashlight" aria-pressed={torchOn} onClick={toggleTorch} disabled={!torchOk || profileBusy || encodingBusy || recording || profileError} style={{ width: 38, height: 38, borderRadius: "50%", flexShrink: 0, backgroundColor: torchOn ? "rgba(255,215,0,0.3)" : "rgba(0,0,0,0.55)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", border: "none", cursor: torchOk ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", opacity: torchOk ? 1 : 0 }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill={torchOn ? "#FFD700" : "none"} stroke={torchOn ? "#FFD700" : "rgba(255,255,255,0.7)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
        </button>
      </div>

      {/* â”€â”€ Zoom + mode (above bottom controls) â”€â”€ */}
      <div className="camera-dock" aria-hidden={reviewOnly || reviewIndex !== null} inert={reviewOnly || reviewIndex !== null}>
      <div className="camera-zoom-row" style={{
        position: "absolute", bottom: `calc(max(env(safe-area-inset-bottom, 0px), 40px) + 112px)`,
        left: 0, right: 0, zIndex: 30,
        display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
      }}>
        {/* Zoom */}
        {(
          <div style={{ display: "flex", gap: 4, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 100, padding: "3px 4px", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
            {visibleZoomLevels.map(z => (
              <button key={z} aria-label={`${z}x`} aria-pressed={!zoomUncertain && zoom === z} onClick={() => applyZoom(z)} disabled={recording || profileBusy || encodingBusy || profileError || (z !== 1 && !(mode === "photo" && z >= 1) && !hardwareZoomLevels.includes(z))} style={{ width: 44, height: 44, borderRadius: "50%", border: "none", cursor: "pointer", fontSize: "0.75rem", fontWeight: 700, backgroundColor: !zoomUncertain && zoom === z ? "rgba(255,255,255,0.9)" : "transparent", color: !zoomUncertain && zoom === z ? "#000" : "rgba(255,255,255,0.7)", transition: "all 0.15s ease" }}>{z === 1 ? "1×" : z}</button>
            ))}
          </div>
        )}


      </div>

      {/* â”€â”€ Bottom bar â”€â”€ */}
      {/* Status reserves its own row, independent of thumbnail and shutter. */}
      <div className="camera-status-slot" data-camera-status-slot>
        {cameraSummary && !reviewOnly && reviewIndex === null && <div aria-label="Camera upload status" role="status" aria-live="polite" aria-atomic="true" style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", color: "#eee", fontSize: "0.9375rem", lineHeight: 1.45 }}>
          {(!unreadableCaptures.length || unprotected.length > 0) && pendingCaptures.some(c => c.state === "saving" || (c.uploading && !queueNotice)) && !readinessLabel && spinner}<span>{cameraSummary}</span>{profileError && !encodingBusy && !unprotected.length && <button type="button" onClick={() => { requestedMode.current = null; setPendingMode(null); profileGuard.current.invalidate(); profileAvailable.current = false; setProfileError(false); setCameraRestart(n => n + 1) }} style={{ minHeight: 44, padding: "8px", border: 0, background: "transparent", color: "white", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>Restart camera</button>}
        </div>}
      </div>
      <div className="camera-shutter-row" style={{
        position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 30,
        padding: `24px 36px max(env(safe-area-inset-bottom, 0px), 40px)`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "linear-gradient(to top, rgba(0,0,0,0.72) 0%, transparent 100%)",
      }}>
        <div style={{ position: "relative", width: 58, height: 58, flexShrink: 0 }}>
        {/* Last capture thumbnail â€” tap to review */}
        <button
          aria-label="Review captures"
          onClick={() => captures.length > 0 ? selectReview(Math.max(0, captures.findIndex(c => c.uploadError || c.state === "save_failed" || c.previewUnreadable))) : undefined}
          style={{ width: 58, height: 58, padding: 0, background: "none", border: "none", cursor: captures.length > 0 ? "pointer" : "default", flexShrink: 0 }}
        >
          {captures[0] ? (
            <div style={{ width: 58, height: 58, borderRadius: 12, overflow: "hidden", border: "2px solid rgba(255,255,255,0.75)", position: "relative", backgroundColor: "#111" }}>
              {captures[0].errorCategory === "integrity" || captures[0].previewUnreadable ? <span aria-label="Preview unavailable" style={{ display: "grid", placeItems: "center", height: "100%", color: "#ccc" }}>!</span> : captures[0].isVideo ? (
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={captures[0].previewUrl} alt="" onError={() => markPreviewUnreadable(captures[0].id)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              )}
              {captures[0].uploading && (
                <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.25)", borderTopColor: "white", animation: "cam-spin 0.8s linear infinite" }} />
                </div>
              )}
              {(captures[0].uploadError || captures[0].state === "save_failed") && <span aria-hidden="true" style={{ position: "absolute", right: 3, top: 3, borderRadius: "50%", background: "#c69262", color: "#111", fontSize: "0.75rem", fontWeight: 800, width: 18, height: 18, display: "grid", placeItems: "center" }}>!</span>}
              {captures.length > 1 && <div style={{ position: "absolute", bottom: 2, right: 4, fontSize: "0.625rem", fontWeight: 800, color: "white", textShadow: "0 1px 3px rgba(0,0,0,0.9)" }}>{captures.length}</div>}
            </div>
          ) : (
            <div style={{ width: 58, height: 58, borderRadius: 12, border: "2px solid rgba(255,255,255,0.15)" }} />
          )}
        </button>

        </div>
        {/* Shutter / Record */}
        <button
          aria-label={mode === "photo" ? "Take photo" : recording ? "Stop recording" : "Record video"}
          onClick={handleShutter}
          disabled={!ready || (!recording && (profileBusy || profileError || encodingBusy || (mode === "video" && (orientation?.status !== "verified" || orientation.requested !== (portrait ? "portrait" : "landscape")))))}
          style={{
            width: 78, height: 78, borderRadius: "50%",
            border: `4px solid ${mode === "video" ? (recording ? "#FF3B30" : "rgba(255,50,50,0.7)") : "rgba(255,255,255,0.9)"}`,
            backgroundColor: "transparent", cursor: ready ? "pointer" : "default",
            padding: 0, flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            opacity: ready ? 1 : 0.45,
            transition: "border-color 0.2s ease, transform 0.08s ease",
          }}
          onPointerDown={e => (e.currentTarget.style.transform = "scale(0.94)")}
          onPointerUp={e => (e.currentTarget.style.transform = "scale(1)")}
          onPointerLeave={e => (e.currentTarget.style.transform = "scale(1)")}
        >
          {mode === "video" ? (
            recording
              ? <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: "#FF3B30" }} />
              : <div style={{ width: 64, height: 64, borderRadius: "50%", backgroundColor: "#FF3B30" }} />
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: "50%", backgroundColor: "white" }} />
          )}
        </button>

        {/* Flip â€” disabled while recording */}
        <button
          aria-label="Switch camera" disabled={recording || profileBusy || encodingBusy || profileError}
          onClick={() => { if (!recording && !profileBusy && !encoding.current) { profileGuard.current.invalidate(); profileAvailable.current = false; setFacing(f => f === "environment" ? "user" : "environment") } }}
          style={{ width: 58, height: 58, borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.14)", border: "none", cursor: recording ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: recording ? 0.3 : 1, transition: "opacity 0.2s" }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 4v6h6"/><path d="M23 20v-6h-6"/>
            <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15"/>
          </svg>
        </button>
      </div>

        {/* Photo / Video mode */}
        <div className="camera-mode-row" aria-busy={pendingMode !== null} style={{ display: "flex", gap: 2, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 100, padding: "3px 4px", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
          {(["photo", "video"] as CameraMode[]).map(m => (
            <button key={m} aria-pressed={mode === m} disabled={recording} onClick={() => changeMode(m)} style={{ padding: "5px 22px", borderRadius: 100, border: "none", cursor: recording ? "default" : "pointer", fontSize: "0.75rem", fontWeight: 700, textTransform: "capitalize", letterSpacing: "0.04em", backgroundColor: mode === m ? "white" : "transparent", color: mode === m ? "#000" : "rgba(255,255,255,0.5)", transition: "all 0.15s ease" }}>{m}</button>
          ))}
        </div>

      {/* â”€â”€ Review overlay â”€â”€ */}
      </div>

      {reviewOnly && (reviewIndex === null || !captures[reviewIndex]) && <section aria-label="Upload review" style={{ position: "absolute", inset: 0, zIndex: 80, background: "#080A09", padding: "max(env(safe-area-inset-top, 0px), 24px) 24px max(env(safe-area-inset-bottom, 0px), 24px)", display: "flex", flexDirection: "column", gap: 24 }}>
        <button onClick={handleClose} style={{ alignSelf: "flex-end", minWidth: 44, minHeight: 44, border: 0, background: "transparent", color: "white", font: "inherit" }}>Done</button>
        <p role="status" style={{ textAlign: "center", color: "#ccc" }}>{queueNotice ?? (reviewUnavailable || initialReviewResolved.current ? "This upload is no longer pending." : "Loading uploads…")}</p>
      </section>}

      {reviewIndex !== null && captures[reviewIndex] && (() => {
        const cap = captures[reviewIndex]
        return (
          <div className="camera-review" style={{ position: "absolute", inset: 0, zIndex: 80, backgroundColor: "#0A0C0B", display: "flex", flexDirection: "column" }}>

            {/* â”€â”€ Top bar â€” solid, always visible â”€â”€ */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "max(env(safe-area-inset-top, 0px), 18px) 20px 14px",
              backgroundColor: "#0D100E",
              borderBottom: "1px solid rgba(255,255,255,0.07)",
              flexShrink: 0,
            }}>
              {/* Back to camera */}
              <button
                onClick={() => { if (reviewOnly) handleClose(); else { selectReview(null); setConfirmDelete(false) } }}
                style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                  <polyline points="15 18 9 12 15 6"/>
                </svg>
                <span style={{ fontSize: "1rem", fontWeight: 600, color: "white" }}>{reviewOnly ? "Done" : "Camera"}</span>
              </button>

              <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "rgba(255,255,255,0.45)", letterSpacing: "0.02em" }}>
                {captures.length === 1 ? (cap.isVideo ? "1 video" : "1 photo") : `${captures.length} items`}
              </span>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {/* Annotate */}
                {!cap.isVideo && cap.errorCategory !== "integrity" && !cap.previewUnreadable && (
                  <button
                    aria-label="Annotate"
                  disabled={!cap.photoId || cap.uploading || cap.errorCategory === "integrity" || cap.previewUnreadable}
                    onClick={() => { if (cap.photoId && !cap.previewUnreadable && cap.errorCategory !== "integrity" && !unsaved.current.has(cap.id)) setAnnotating(true) }}
                    style={{ display: "flex", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.2)", borderRadius: 100, padding: "7px 14px", cursor: "pointer" }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    <span className="camera-review-action-label" style={{ fontSize: "0.875rem", fontWeight: 700, color: "white" }}>Annotate</span>
                  </button>
                )}

                {/* Delete */}
                <button
                  aria-label="Delete"
                  disabled={(!cap.photoId && cap.errorCategory !== "integrity" && !cap.previewUnreadable) || cap.uploading || unsaved.current.has(cap.id)}
                  onClick={() => { if ((cap.photoId || cap.errorCategory === "integrity" || cap.previewUnreadable) && !unsaved.current.has(cap.id)) setConfirmDelete(true) }}
                  style={{ display: "flex", alignItems: "center", gap: 6, backgroundColor: "rgba(255,59,48,0.14)", border: "1.5px solid rgba(255,59,48,0.55)", borderRadius: 100, padding: "7px 14px", cursor: "pointer" }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FF3B30" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M9 6V4h6v2"/>
                  </svg>
                  <span className="camera-review-action-label" style={{ fontSize: "0.875rem", fontWeight: 700, color: "#FF3B30" }}>Delete</span>
                </button>
              </div>
            </div>

            {/* â”€â”€ Main preview â”€â”€ */}
            <div className="camera-review-status" data-camera-review-status style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 44, padding: "0 20px", color: "#ccc" }}>
              <span role="status" aria-live="polite" aria-atomic="true" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.9375rem", lineHeight: 1.45, minWidth: 0 }}>
                {!cap.previewUnreadable && cap.errorCategory !== "integrity" && ((cap.uploading && !queueNotice) || cap.state === "saving") && spinner}<span>{captureLabel(cap)}{cap.playbackOrientation === "mismatch" && !cap.photoId ? " · Check video framing" : ""}</span>
              </span>
              {!cap.previewUnreadable && cap.errorCategory !== "integrity" && (cap.state === "save_failed" || (cap.uploadError && !["auth", "size", "business"].includes(cap.errorCategory ?? ""))) && <button aria-label={cap.state === "save_failed" ? "Try saving again" : `Retry ${cap.isVideo ? "video" : "photo"}`} style={{ flexShrink: 0, minHeight: 44, padding: "8px 0 8px 12px", border: 0, background: "transparent", color: "white", fontSize: "0.9375rem", fontWeight: 600, cursor: "pointer" }} onClick={() => { void retryCapture(cap.id) }}>{cap.state === "save_failed" ? "Try saving again" : "Try again"}</button>}
            </div>
            <div className="camera-review-preview" data-camera-review-preview style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, overflow: "hidden", minHeight: 120 }}>
              <div style={{ width: "100%", height: "100%", borderRadius: 0, overflow: "hidden", backgroundColor: "#111", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {cap.errorCategory === "integrity" || cap.previewUnreadable ? <p data-camera-unreadable style={{ margin: 0, padding: 24, color: "#aaa", fontSize: "0.9375rem", textAlign: "center" }}>Preview unavailable</p> : cap.isVideo ? (
                  <video
                    src={cap.previewUrl}
                    controls
                    playsInline
                    onError={() => markPreviewUnreadable(cap.id)}
                    style={{ width: "100%", height: "100%", objectFit: "contain", outline: "none" }}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cap.previewUrl}
                    alt=""
                    onError={() => markPreviewUnreadable(cap.id)}
                    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                  />
                )}
              </div>
            </div>

            {/* â”€â”€ Filmstrip â”€â”€ */}
            <div style={{ flexShrink: 0, backgroundColor: "#0D100E", borderTop: "1px solid rgba(255,255,255,0.07)", paddingBottom: "max(env(safe-area-inset-bottom, 0px), 24px)" }}>
              <div
                ref={stripRef}
                className="picker-scroll"
                style={{ display: "flex", gap: 10, overflowX: "auto", padding: "14px 16px", scrollbarWidth: "none" }}
              >
                {captures.map((c, i) => {
                  const selected = i === reviewIndex
                  return (
                    <button
                      key={c.id}
                      aria-label={`Review ${c.isVideo ? "video" : "photo"} ${i + 1}`}
                      onClick={() => { selectReview(i); setConfirmDelete(false) }}
                      style={{ flexShrink: 0, padding: 0, background: "none", border: "none", cursor: "pointer", position: "relative" }}
                    >
                      <div style={{
                        width: 72, height: 72, borderRadius: 12, overflow: "hidden",
                        border: selected ? "2.5px solid white" : "2.5px solid transparent",
                        opacity: selected ? 1 : 0.45,
                        transform: selected ? "scale(1.04)" : "scale(1)",
                        transition: "all 0.15s ease",
                        backgroundColor: "#1A1A1A",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        {c.errorCategory === "integrity" || c.previewUnreadable ? <span aria-label="Preview unavailable" style={{ color: "#ccc" }}>!</span> : c.isVideo ? (
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.previewUrl} alt="" onError={() => markPreviewUnreadable(c.id)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        )}
                        {(c.uploadError || c.state === "save_failed") && <span aria-hidden="true" style={{ position: "absolute", right: 4, top: 4, borderRadius: "50%", background: "#c69262", color: "#111", width: 18, height: 18, display: "grid", placeItems: "center", fontSize: "0.75rem", fontWeight: 800 }}>!</span>}
                        {c.uploading && (
                          <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 10 }}>
                            <div style={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.2)", borderTopColor: "white", animation: "cam-spin 0.8s linear infinite" }} />
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* â”€â”€ Annotation editor â”€â”€ */}
            {annotating && (
              <AnnotationEditor
                src={cap.previewUrl}
                onSave={handleAnnotationSave}
                onDiscard={() => setAnnotating(false)}
              />
            )}

            {/* â”€â”€ Delete confirmation sheet â”€â”€ */}
            {confirmDelete && (
              <div style={{
                position: "absolute", inset: 0, zIndex: 20,
                backgroundColor: "rgba(0,0,0,0.72)",
                display: "flex", alignItems: "flex-end",
                padding: `0 16px max(env(safe-area-inset-bottom, 0px), 32px)`,
              }}>
                <div style={{ width: "100%", backgroundColor: "#1C1F1E", borderRadius: 24, padding: "28px 24px 24px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <p style={{ margin: "0 0 6px", fontSize: "1.125rem", fontWeight: 600, color: "white", textAlign: "center" }}>
                    Delete this {cap.isVideo ? "video" : "photo"}?
                  </p>
                  <p style={{ margin: "0 0 28px", fontSize: "0.875rem", color: "rgba(255,255,255,0.4)", textAlign: "center", lineHeight: 1.5 }}>
                    {cap.photoId ? "This will permanently remove it from your account." : "This will permanently remove the stored capture from this device."}
                  </p>
                  <div style={{ display: "flex", gap: 12 }}>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      style={{ flex: 1, padding: "16px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "transparent", color: "white", fontSize: "0.9375rem", fontWeight: 600, cursor: "pointer" }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => deleteCapture(cap)}
                      style={{ flex: 1, padding: "16px 0", borderRadius: 14, border: "none", backgroundColor: "#FF3B30", color: "white", fontSize: "0.9375rem", fontWeight: 700, cursor: "pointer" }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })()}

      {closeNotice && <dialog ref={closeDialog} onCancel={() => setCloseNotice(null)} aria-labelledby="camera-close-title" aria-describedby="camera-close-description" style={{ padding: 0, border: "1px solid #56605a", borderRadius: 20, maxWidth: "min(92vw, 420px)", color: "white", background: "#161b18" }}>
        <div style={{ background: "#161b18", color: "white", padding: 24, borderRadius: 20, maxWidth: 420 }}>
          <h2 id="camera-close-title" style={{ fontSize: "1.125rem" }}>{closeTitle}</h2>
          <p id="camera-close-description" style={{ fontSize: "0.9375rem", lineHeight: 1.5 }}>{closeNotice}</p>
          <button autoFocus style={{ minHeight: 44, padding: "8px 16px", borderRadius: 12 }} onClick={() => { setCloseNotice(null); if (nativeSession === "finishing") setNativeSession("idle"); const index = captures.findIndex(c => !c.photoId && !c.localSaved); if (index >= 0) selectReview(index) }}>Keep camera open</button>
          {!encoding.current && recorderRef.current?.state !== "recording" && unsaved.current.size > 0 && [...unsaved.current.values()].every(entry => !entry.saving) && <><p style={{ fontSize: "0.9375rem", lineHeight: 1.5 }}>Closing loses originals that couldn’t be saved on this device.</p><button style={{ minHeight: 44, padding: "8px 16px", borderRadius: 12 }} onClick={() => {
            if (encoding.current || recorderRef.current?.state === "recording" || [...unsaved.current.values()].some(entry => entry.saving)) return
            mounted.current = false
            unsaved.current.clear()
            streamRef.current?.getTracks().forEach(track => track.stop())
            onClose()
          }}>Close anyway</button></>}
        </div>
      </dialog>}
      <style>{`

        .found-camera { overflow: hidden !important; }
        .camera-preview { position: absolute; inset: 0; min-width: 0; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #000; }
        .camera-preview-frame { flex: none; }
        .found-camera button { min-width: 44px; min-height: 44px; }
        .found-camera button:focus-visible { outline: 2px solid #32D074; outline-offset: 3px; }
        .camera-topbar { gap: 8px; padding: max(env(safe-area-inset-top, 0px), 12px) max(env(safe-area-inset-right, 0px), 16px) 12px max(env(safe-area-inset-left, 0px), 16px) !important; background: linear-gradient(#0006, transparent); pointer-events: none; }
        .camera-topbar > * { pointer-events: auto; }
        .camera-topbar > div { min-width: 0; }
        .camera-topbar > div > div { flex-wrap: wrap; justify-content: center; }
        .camera-dock { position: absolute; bottom: 0; left: 0; right: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 12px max(env(safe-area-inset-right, 0px), 24px) max(env(safe-area-inset-bottom, 0px), 8px) max(env(safe-area-inset-left, 0px), 24px); max-height: calc(100% - max(env(safe-area-inset-top, 0px), 64px)); overflow-y: auto; background: linear-gradient(transparent, #0003 30%, #000b); pointer-events: none; }
        .camera-dock > * { pointer-events: auto; }
        .camera-zoom-row { position: relative !important; bottom: auto !important; gap: 0 !important; min-height: 44px; }
        .camera-zoom-row > div { padding-block: 0 !important; }
        .camera-mode-row { align-self: center; flex-shrink: 0; padding-block: 0 !important; }
        .camera-status-slot:empty { display: none; }
        .camera-status-slot { min-height: 22px; display: grid; align-items: center; text-align: center; overflow-wrap: anywhere; }
        .camera-zoom-row button:disabled { opacity: .3; cursor: default !important; }
        .camera-status-slot > div { flex-wrap: wrap; text-shadow: 0 1px 4px #000; }
        .camera-shutter-row { position: relative !important; padding: 0 !important; background: none !important; gap: 16px; width: min(100%, 360px); align-self: center; }
        .camera-review { overflow-y: auto; padding-left: env(safe-area-inset-left, 0px); padding-right: env(safe-area-inset-right, 0px); }
        .camera-review > div:first-child { flex-wrap: wrap; gap: 8px; padding: max(env(safe-area-inset-top, 0px), 8px) 12px 8px !important; }
        .camera-review-status { flex-wrap: wrap; justify-content: center !important; padding: 8px 16px !important; text-align: center; }
        .camera-review .picker-scroll { padding: 10px 16px !important; }
        @media (orientation: landscape) and (min-width: 600px) {
          .camera-topbar { padding-top: max(env(safe-area-inset-top, 0px), 4px) !important; padding-bottom: 4px !important; align-items: center !important; }
          .camera-dock { padding-top: 8px; padding-bottom: max(env(safe-area-inset-bottom, 0px), 4px); gap: 2px; }
          .camera-shutter-row > button[aria-label="Take photo"], .camera-shutter-row > button[aria-label="Record video"], .camera-shutter-row > button[aria-label="Stop recording"] { width: 76px !important; height: 76px !important; }
          .camera-review .picker-scroll button > div { width: 48px !important; height: 48px !important; }
          .camera-review > div:has(> .picker-scroll) { padding-bottom: max(env(safe-area-inset-bottom, 0px), 8px) !important; }
        }
        .camera-upload-spinner { display: inline-block; flex-shrink: 0; width: 14px; height: 14px; border-radius: 50%; border: 2px solid #ffffff40; border-top-color: #ddd; animation: cam-spin 1s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .camera-upload-spinner { animation: none; } }
        @media (max-width: 360px) { .camera-review-action-label { display: none; } }

        @keyframes cam-spin  { to { transform: rotate(360deg); } }
        @keyframes rec-blink { 0%,100% { opacity:1; } 50% { opacity:0.15; } }
      `}</style>
    </div>
  )
}
