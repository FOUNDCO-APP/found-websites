"use client"

import { InnerPageBar, InnerPageAction, ShareGlyph, TabPageHeader, BottomActionBar, BottomActionSpacer, PrimaryActionButton, ActionHint } from "@/components/dashboard/InnerPageBar"
import { isFoundNativeApp } from "@/lib/nativeApp"
import React, { useState, useEffect, useLayoutEffect, useRef, Suspense } from "react"
import { createPortal } from "react-dom"
import { forgetTabCache, loadTabJson, readTabCache, writeTabCache } from "@/lib/dashboard/tabDataCache"
import { useSearchParams, useRouter } from "next/navigation"
import { TYPE, TEXT_OPACITY, GREEN as SIGNAL_GREEN, BLACK as FOUND_BLACK, albumLabelFor } from "@/lib/dashboard/typography"
import CameraSheet, { type UploadedPhoto } from "@/components/dashboard/CameraSheet"
import { isVideoMedia } from "@/lib/mediaKind"
import VideoPreviewTile from "@/components/dashboard/VideoPreviewTile"
import PendingCaptureTiles from "@/components/dashboard/PendingCaptureTiles"
import NativePhotoGridHost from "@/components/dashboard/NativePhotoGridHost"
import { isNativePhotoGridAvailable, nativeGridActive, nativeGridRect, revealInNativeGrid, setNativeGridHiddenPhoto, openNativeViewer, updateNativeViewer, suspendNativeViewer, onNativeViewerAction, onNativeViewerClosed, type NativeGridSection, type NativeViewerItem } from "@/lib/nativePhotoGrid"
import { usePhotoGridColumns, usePinchToResizeGrid, recentlyPinched } from "@/lib/dashboard/usePhotoGridColumns"
import { uploadDashboardMedia, ensureFreshSession } from "@/lib/uploadDashboardMedia"
import { getPublicSiteOrigin } from "@/lib/siteUrl"
import { normalizeAddressText } from "@/lib/addressNormalization"
import { getPhotoDestinationOptions, placePhoto, removeFromGallery, unplacePhotos, type PhotoDestination } from "./placementActions"
import Spinner from "@/components/Spinner"
import { mergePhotoPlacement, isPhotoPlacementResult } from "@/lib/photoPlacement"
import { deletePhotosConfirmed, photoDeleteErrorText } from "@/lib/photoDeletionClient"
import DashboardLaunchLoader from "@/components/dashboard/DashboardLaunchLoader"
import { useUploadStatus } from "@/components/dashboard/UploadStatusProvider"
import { useFoundConfirm } from "@/components/dashboard/FoundConfirm"

type Photo = {
  id: string
  url: string
  for_website: boolean
  for_social: boolean
  website_section: string | null
  in_gallery: boolean
  album_id: string | null
  note?: string | null
  created_at: string
  media_type?: "photo" | "video"
  mime_type?: string | null
  poster_url?: string | null
  thumb_url?: string | null
}

type Album = {
  id: string
  name: string
  slug: string
  album_type?: "album" | "job" | null
  customer_name?: string | null
  customer_phone?: string | null
  customer_email?: string | null
  service_address?: string | null
  cover_photo_id?: string | null
  cover_url?: string | null
  notes?: string | null
  notes_overview?: string | null
  notes_materials?: string | null
  notes_measurements?: string | null
  notes_labor?: string | null
  notes_follow_up?: string | null
  show_address_public?: boolean | null
  show_on_website_gallery?: boolean | null
  created_at: string
}

const MAX_UPLOAD_BATCH = 12
const UPLOAD_CONCURRENCY = 3

type JobEstimate = {
  id: string
  estimate_number?: number | null
  title: string | null
  status: "draft" | "sent" | "viewed" | "accepted" | "declined" | "expired"
  total: number
  payment_status?: string | null
  job_id?: string | null
}

type View = "all" | "website" | "albums"
type PhotoFilter = "all" | "favorites" | "unused"
type BlockedDelete = { photos: Photo[]; uses: string[]; deletedCount: number }
type PhotoNotice = { text: string; tone: "gallery" | "favorite" | "page" | "delete"; persistent?: boolean }
function dateGroupLabel(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days < 7) return "This week"
  if (days < 14) return "Last week"
  const d = new Date(iso)
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" })
}

function groupPhotosByDate(photos: Photo[]): Array<{ label: string; photos: Photo[] }> {
  const map = new Map<string, Photo[]>()
  for (const p of photos) {
    const label = dateGroupLabel(p.created_at)
    if (!map.has(label)) map.set(label, [])
    map.get(label)!.push(p)
  }
  return Array.from(map.entries()).map(([label, photos]) => ({ label, photos }))
}

function destinationLabelForSlot(slot: string | null, destinations?: PhotoDestination[] | null) {
  if (!slot) return null
  const found = destinations?.find(d => d.slot === slot)?.label
  const label = found ?? ({
    hero: "Home top",
    cta: "Home bottom",
    about: "About",
    services: "Services",
    contact: "Contact",
    shop: "Shop",
    order: "Menu",
    announcement: "Update",
    gallery: "Gallery",
    gallery_hero: "Gallery header",
    book: "Booking header",
    estimate: "Estimate header",
    menu: "Menu header",
  } as Record<string, string>)[slot] ?? "Site"
  return label.split(" — ")[0]
}

function photoSitePlacementLabel(photo: Photo, destinations?: PhotoDestination[] | null) {
  if (photo.website_section === "announcement") return null
  return destinationLabelForSlot(photo.website_section, destinations)
    ?? (photo.in_gallery ? destinationLabelForSlot("gallery", destinations) : null)
}

function albumContextLine(album: Album) {
  return [album.customer_name, normalizeAddressText(album.service_address)].filter(Boolean).join(" · ")
}

function toDisplayTitle(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, letter => letter.toUpperCase())
}

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60)
}

function albumDisplayName(album: Album, usesJobs?: boolean) {
  return usesJobs || album.album_type === "job" ? toDisplayTitle(album.name) : album.name
}

function albumPublicSlug(album: Album, usesJobs?: boolean) {
  return toSlug(albumDisplayName(album, usesJobs)) || album.slug
}

type WorkNotesCopy = {
  label: string
  helper: string
  sections: WorkNoteSectionCopy[]
}

type WorkNoteKey = "notes_overview" | "notes_materials" | "notes_measurements" | "notes_labor" | "notes_follow_up"

type WorkNoteSectionCopy = {
  key: WorkNoteKey
  label: string
  placeholder: string
}

const BASE_NOTE_SECTIONS: WorkNoteSectionCopy[] = [
  { key: "notes_overview", label: "Overview", placeholder: "What needs to happen?" },
  { key: "notes_materials", label: "Materials", placeholder: "Materials, supplies, products, or items involved..." },
  { key: "notes_measurements", label: "Measurements", placeholder: "Sizes, counts, quantities, square footage, timing, or other numbers..." },
  { key: "notes_labor", label: "Labor Notes", placeholder: "Difficulty, setup, prep work, access, special tools, or effort..." },
]

function noteSections(sections: Partial<Record<WorkNoteKey, Omit<WorkNoteSectionCopy, "key">>>): WorkNoteSectionCopy[] {
  return BASE_NOTE_SECTIONS.map(section => ({ ...section, ...sections[section.key] }))
}

function normalizeIndustryKey(value: string | null | undefined) {
  return (value ?? "").toLowerCase().replace(/[\s-]+/g, "_")
}

function workNotesCopyFor(industry: string | null | undefined, subIndustry: string | null | undefined, albumSingular: string): WorkNotesCopy {
  const n = normalizeIndustryKey(industry)
  const sub = normalizeIndustryKey(subIndustry)
  const fallbackName = albumSingular && albumSingular !== "Album" ? albumSingular : "Work"

  if (/balloon|event_design|party|wedding|floral|decor/.test(sub)) {
    return {
      label: "Event Design Notes",
      helper: "Capture the theme, colors, timing, setup needs, and anything promised to the customer.",
      sections: noteSections({
        notes_overview: { label: "Event Vision", placeholder: "What is the customer picturing for this event?" },
        notes_materials: { label: "Colors & Theme", placeholder: "Colors, theme, inspiration, design direction..." },
        notes_measurements: { label: "Setup Details", placeholder: "Venue, install time, dimensions, ceiling height, access..." },
        notes_labor: { label: "Materials", placeholder: "Balloons, stands, florals, signage, weights, supplies..." },
      }),
    }
  }

  if (["home_services", "landscaping", "home_property", "audio_visual", "automotive", "cleaning", "tech_repair", "print_signage"].includes(n)) {
    return {
      label: "Scope & Materials",
      helper: "Capture what needs to be done, parts, materials, measurements, and labor notes.",
      sections: noteSections({
        notes_overview: { label: "Scope", placeholder: "What needs to be done?" },
        notes_materials: { label: "Materials", placeholder: "Cabinets, tile, fixtures, paint, parts, supplies..." },
        notes_measurements: { label: "Measurements", placeholder: "Sizes, counts, square footage, linear feet, quantities..." },
        notes_labor: { label: "Labor Notes", placeholder: "Difficulty, access, demo, prep work, special tools..." },
      }),
    }
  }

  if (["food", "home_based_food"].includes(n)) {
    return {
      label: "Order Notes",
      helper: "Capture customer requests, timing, quantities, prep notes, and delivery or pickup details.",
      sections: noteSections({
        notes_overview: { label: "Order Details", placeholder: "What is the customer ordering or requesting?" },
        notes_materials: { label: "Items & Quantities", placeholder: "Items, quantities, portions, packages, add-ons..." },
        notes_measurements: { label: "Timing", placeholder: "Pickup, delivery, prep time, event time, deadline..." },
        notes_labor: { label: "Prep Notes", placeholder: "Kitchen notes, packaging, dietary needs, special handling..." },
      }),
    }
  }

  if (["events", "music_performance"].includes(n)) {
    return {
      label: "Event Notes",
      helper: "Capture timing, location, setup needs, customer requests, and day-of details.",
      sections: noteSections({
        notes_overview: { label: "Event Details", placeholder: "What is happening and what did the customer request?" },
        notes_materials: { label: "Needs & Gear", placeholder: "Equipment, supplies, instruments, decor, rentals..." },
        notes_measurements: { label: "Timing & Location", placeholder: "Venue, schedule, arrival time, setup window..." },
        notes_labor: { label: "Setup Notes", placeholder: "Access, load-in, crew needs, sound check, special setup..." },
      }),
    }
  }

  if (["beauty", "wellness", "fitness", "healthcare", "childcare"].includes(n)) {
    return {
      label: "Appointment Notes",
      helper: "Capture preferences, service details, preparation notes, and timing.",
      sections: noteSections({
        notes_overview: { label: "Service Notes", placeholder: "What service is being done and what matters most?" },
        notes_materials: { label: "Products Used", placeholder: "Products, tools, supplies, formulas, equipment..." },
        notes_measurements: { label: "Timing", placeholder: "Appointment length, frequency, schedule notes..." },
        notes_labor: { label: "Preferences", placeholder: "Comfort notes, pressure, style, sensitivities, setup..." },
      }),
    }
  }

  if (n === "real_estate") {
    return {
      label: "Property Notes",
      helper: "Capture property details, client priorities, showing notes, and next steps.",
      sections: noteSections({
        notes_overview: { label: "Property Details", placeholder: "What matters about this property or client?" },
        notes_materials: { label: "Features", placeholder: "Rooms, finishes, upgrades, issues, standout details..." },
        notes_measurements: { label: "Numbers", placeholder: "Beds, baths, square footage, price, dates, offer notes..." },
        notes_labor: { label: "Showing Notes", placeholder: "Access, condition, staging, repairs, client reactions..." },
      }),
    }
  }

  if (n === "creative_services" || /photo|video|portrait|brand|design|creative/.test(sub)) {
    return {
      label: /photo|video|portrait/.test(sub) ? "Shoot Notes" : "Creative Notes",
      helper: "Capture the brief, shot list, preferences, deadlines, and delivery details.",
      sections: noteSections({
        notes_overview: { label: "Creative Brief", placeholder: "What is the goal or direction?" },
        notes_materials: { label: /photo|video|portrait/.test(sub) ? "Shot List" : "Assets", placeholder: /photo|video|portrait/.test(sub) ? "Must-have shots, people, products, moments..." : "Assets, references, copy, files, examples..." },
        notes_measurements: { label: "Location & Timing", placeholder: "Location, schedule, deadline, delivery date..." },
        notes_labor: { label: "Production Notes", placeholder: "Lighting, setup, edits, revisions, complexity..." },
      }),
    }
  }

  if (["retail", "makers_crafts"].includes(n)) {
    return {
      label: "Order Notes",
      helper: "Capture custom requests, sizing, quantities, fulfillment notes, and delivery details.",
      sections: noteSections({
        notes_overview: { label: "Order Details", placeholder: "What is the customer buying or requesting?" },
        notes_materials: { label: "Products", placeholder: "Products, materials, colors, sizes, options..." },
        notes_measurements: { label: "Quantities & Sizing", placeholder: "Counts, sizes, dimensions, variants..." },
        notes_labor: { label: "Fulfillment Notes", placeholder: "Custom work, packaging, shipping, pickup, prep..." },
      }),
    }
  }

  if (n === "education") {
    return {
      label: "Session Notes",
      helper: "Capture goals, materials, progress, and teaching notes.",
      sections: noteSections({
        notes_overview: { label: "Session Goals", placeholder: "What should this session accomplish?" },
        notes_materials: { label: "Materials", placeholder: "Lesson materials, links, books, resources, tools..." },
        notes_measurements: { label: "Progress", placeholder: "Scores, milestones, levels, dates, time spent..." },
        notes_labor: { label: "Teaching Notes", placeholder: "What worked, what was hard, what to repeat..." },
      }),
    }
  }

  if (n === "professional_services") {
    return {
      label: "Client Notes",
      helper: "Capture client goals, important context, decisions, and next steps.",
      sections: noteSections({
        notes_overview: { label: "Client Goals", placeholder: "What is the client trying to accomplish?" },
        notes_materials: { label: "Important Details", placeholder: "Documents, links, assets, constraints, context..." },
        notes_measurements: { label: "Dates & Numbers", placeholder: "Deadlines, budget, quantities, milestones..." },
        notes_labor: { label: "Work Notes", placeholder: "Decisions, complexity, research, work needed..." },
      }),
    }
  }

  return {
    label: `${fallbackName} Notes`,
    helper: "Capture the details that help you prepare, quote, and follow up.",
    sections: BASE_NOTE_SECTIONS,
  }
}

// Remembers that this account can't use estimates, so Photos can open from
// remembered data for owners without the estimates tool too.
const ESTIMATE_NO_ACCESS_KEY = "photos:estimate-no-access"

async function fetchEstimateSnapshot(): Promise<{ estimates: JobEstimate[] | null; error: string | null }> {
  try {
    const res = await fetch("/api/estimates", { cache: "no-store" })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const error = data.error || "Estimate access did not load for this account."
      if (res.status === 403) writeTabCache(ESTIMATE_NO_ACCESS_KEY, { error })
      return { estimates: null, error }
    }
    forgetTabCache(ESTIMATE_NO_ACCESS_KEY)
    writeTabCache("/api/estimates", { estimates: data.estimates ?? [] })
    return { estimates: data.estimates ?? [], error: null }
  } catch {
    return { estimates: null, error: "Estimate access could not be checked. Refresh and try again." }
  }
}

export default function PhotosPage() {
  return <Suspense><PhotosPageInner /></Suspense>
}

function initialPhotoView(): View {
  if (typeof window === "undefined") return "all"
  const params = new URLSearchParams(window.location.search)
  const tab = params.get("tab") ?? params.get("view")
  return tab === "jobs" || tab === "albums" ? "albums" : "all"
}

function PhotosPageInner() {
  const [view, setView] = useState<View>(() => initialPhotoView())
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>("all")
  const [photos, setPhotos] = useState<Photo[]>([])
  const [albums, setAlbums] = useState<Album[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const uploadStatus = useUploadStatus()
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [activeAlbum, setActiveAlbum] = useState<Album | null>(null)
  const [showNewAlbum, setShowNewAlbum] = useState(false)
  const [newAlbumName, setNewAlbumName] = useState("")
  const [savingAlbum, setSavingAlbum] = useState(false)
  const [shareAlbum, setShareAlbum] = useState<Album | null>(null)
  const [deleteConfirmPhoto, setDeleteConfirmPhoto] = useState<Photo | null>(null)
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false)
  const [blockedDelete, setBlockedDelete] = useState<BlockedDelete | null>(null)
  const [deletingSelected, setDeletingSelected] = useState(false)
  const [selectMode, setSelectMode] = useState(false)
  // FoundCo iPhone app: Apple's own photo grid (approved Dec 14). Website/PWA keep the web grid.
  const [nativeGrid, setNativeGrid] = useState(false)
  useEffect(() => { setNativeGrid(isNativePhotoGridAvailable()) }, [])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [downloadingZip, setDownloadingZip] = useState(false)
  const [copied, setCopied] = useState(false)
  const [siteSlug, setSiteSlug] = useState("")
  const [industry, setIndustry] = useState<string | null>(null)
  const [subIndustry, setSubIndustry] = useState<string | null>(null)
  const [customDomain, setCustomDomain] = useState<string | null>(null)
  const [businessName, setBusinessName] = useState("")
  const [brandColor, setBrandColor] = useState<string | null>(null)
  const [memberRole, setMemberRole] = useState<"owner" | "worker" | null>(null)
  const [isPro, setIsPro] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [lightroomIndex, setLightroomIndex] = useState<number | null>(null)
  const [lightroomSource, setLightroomSource] = useState<"current" | "album">("current")
  const [showCamera, setShowCamera] = useState(false)
  const [showAddOptions, setShowAddOptions] = useState(false)
  const [placingPhoto, setPlacingPhoto] = useState<Photo | null>(null)
  // FoundCo app: Apple's full-screen photo (approved Dec 14), opened from the native grid.
  const [viewerIds, setViewerIds] = useState<string[] | null>(null)
  const [notePhoto, setNotePhoto] = useState<Photo | null>(null)
  const [movePhoto, setMovePhoto] = useState<Photo | null>(null)
  const [destinations, setDestinations] = useState<PhotoDestination[] | null>(null)
  const [destinationsLoading, setDestinationsLoading] = useState(false)
  const [placingSlot, setPlacingSlot] = useState<string | null>(null)
  const [placeReassignConfirm, setPlaceReassignConfirm] = useState<{ slot: string; label: string } | null>(null)
  const [photoNotice, setPhotoNotice] = useState<PhotoNotice | null>(null)
  const [showPhotoFilters, setShowPhotoFilters] = useState(false)
  const [newJobCustomerName, setNewJobCustomerName] = useState("")
  const [newJobAddress, setNewJobAddress] = useState("")
  const [newJobPhone, setNewJobPhone] = useState("")
  const [newJobEmail, setNewJobEmail] = useState("")
  const [estimates, setEstimates] = useState<JobEstimate[]>([])
  const [estimatesAccess, setEstimatesAccess] = useState(false)
  const [estimatesAccessError, setEstimatesAccessError] = useState<string | null>(null)
  const [creatingEstimate, setCreatingEstimate] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingAlbumIdRef = useRef<string | null>(null)
  const photoNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchParams = useSearchParams()
  const router = useRouter()
  const { confirm, confirmElement } = useFoundConfirm()

  const albumLabel = industry === null ? { singular: "Job", plural: "Jobs", create: "New Job" } : albumLabelFor(industry)
  // Every business gets the full project workflow: customer, photos, notes,
  // estimate, share. Only the word changes by industry (Shawn, Dec 12).
  const usesJobs = true
  const isWorker = memberRole === "worker"
  const workerSurface = isWorker || (memberRole === null && view === "albums")

  useEffect(() => {
    const albumId = searchParams.get("album")
    const upload = searchParams.get("upload")
    const camera = searchParams.get("camera")
    const tab = searchParams.get("tab") ?? searchParams.get("view")
    const startNew = searchParams.get("new")
    if (tab === "jobs" || tab === "albums") {
      setView("albums")
      if (startNew === "1") setShowNewAlbum(true)
      router.replace("/photos")
      return
    }
    if (camera === "1") {
      if (albumId) pendingAlbumIdRef.current = albumId
      setShowCamera(true)
      router.replace("/photos")
      return
    }
    if (upload === "1") {
      if (albumId) pendingAlbumIdRef.current = albumId
      fileRef.current?.click()
      router.replace("/photos")
    }
  }, [searchParams, router])

  useEffect(() => {
    function onNavUpload(e: Event) {
      const photo = (e as CustomEvent).detail?.photo
      if (photo) {
        addedPhotoIds.current.add(photo.id)
        setPhotos(prev => [photo, ...prev.filter(existing => existing.id !== photo.id)])
      }
    }
    window.addEventListener("found:photo-uploaded", onNavUpload)
    return () => window.removeEventListener("found:photo-uploaded", onNavUpload)
  }, [])

  // Photos added or removed on this page since it opened. A background
  // refresh that started earlier must not undo them.
  const addedPhotoIds = useRef(new Set<string>())
  const removedPhotoIds = useRef(new Set<string>())
  // Lists last filled in from loaded data, and whether a load succeeded.
  // A refresh never replaces a list the owner has changed since.
  const appliedPhotos = useRef<Photo[] | null>(null)
  const appliedAlbums = useRef<Album[] | null>(null)
  const loadedOk = useRef(false)
  const deepLinkHandled = useRef(false)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function applyLoaded(sd: any, pd: any, ad: any, ed: { estimates: JobEstimate[] | null; error: string | null }, fresh: boolean) {
    const worker = sd.role === "worker"
    const keep = loadedOk.current
    if (pd) {
      const loaded = ((pd.photos ?? []) as Photo[]).filter(photo => !removedPhotoIds.current.has(photo.id))
      const loadedIds = new Set(loaded.map(photo => photo.id))
      const added = new Set(addedPhotoIds.current)
      // Decided here, not inside the state function, which React may run late or twice.
      const expected = appliedPhotos.current
      appliedPhotos.current = loaded
      setPhotos(previous => {
        if (keep && previous !== expected) return previous
        // Keep captures confirmed on this page that this copy doesn't have yet.
        const extra = previous.filter(photo => added.has(photo.id) && !loadedIds.has(photo.id))
        return extra.length ? [...extra, ...loaded] : loaded
      })
    }
    if (ad) {
      const nextAlbums: Album[] = ad.albums ?? []
      const expectedAlbums = appliedAlbums.current
      appliedAlbums.current = nextAlbums
      setAlbums(previous => (keep && previous !== expectedAlbums ? previous : nextAlbums))
    }
    if (pd && ad) loadedOk.current = true
    setSiteSlug(sd.slug ?? "")
    setIndustry(sd.industry ?? null)
    setSubIndustry(sd.subIndustry ?? null)
    setCustomDomain(sd.customDomain ?? null)
    setBusinessName(sd.name ?? "")
    setBrandColor(sd.primaryColor ?? null)
    setMemberRole(worker ? "worker" : "owner")
    setIsPro(sd.isPro ?? false)
    setEstimatesAccess(ed.estimates !== null)
    setEstimatesAccessError(ed.error ?? null)
    setEstimates(ed.estimates ?? [])
    if (worker) {
      setView("albums")
      setPhotoFilter("all")
      setSelectMode(false)
    }

    // Deep link straight into a specific Job's detail view (e.g. from the
    // "Linked to Job" card on an Estimate) - a plain ?album=<id> with no
    // camera/upload/tab intent, handled separately above. Resolved once the
    // job is found, or once fresh data shows it really isn't there.
    if (!deepLinkHandled.current) {
      const params = new URLSearchParams(window.location.search)
      const deepAlbumId = params.get("album")
      const hasOtherIntent = params.get("camera") || params.get("upload") || params.get("tab") || params.get("view")
      if (!deepAlbumId || hasOtherIntent) {
        deepLinkHandled.current = true
      } else {
        const target = ((ad?.albums ?? []) as Album[]).find(a => a.id === deepAlbumId)
        if (target || fresh) {
          deepLinkHandled.current = true
          if (target) {
            setActiveAlbum(target)
            setView("albums")
          }
          router.replace("/photos")
        }
      }
    }

    setLoading(false)
  }

  // Remembered data shows before the first paint; a fresh copy follows.
  useLayoutEffect(() => {
    const sd = readTabCache<Record<string, unknown>>("/api/company-slug")
    const pd = readTabCache("/api/photos")
    const ad = readTabCache("/api/albums")
    if (!sd || !pd || !ad) return
    if (sd.role === "worker") {
      applyLoaded(sd, pd, ad, { estimates: null, error: null }, false)
      return
    }
    const cachedEstimates = readTabCache<{ estimates?: JobEstimate[] }>("/api/estimates")
    const noAccess = readTabCache<{ error: string }>(ESTIMATE_NO_ACCESS_KEY)
    if (cachedEstimates) applyLoaded(sd, pd, ad, { estimates: cachedEstimates.estimates ?? [], error: null }, false)
    else if (noAccess) applyLoaded(sd, pd, ad, { estimates: null, error: noAccess.error }, false)
  }, [])

  useEffect(() => {
    async function load() {
      const sd = await loadTabJson<Record<string, unknown>>("/api/company-slug").catch(() => ({ slug: "", industry: null, isPro: false, role: null }))
      const worker = sd.role === "worker"
      const [pd, ad, ed] = await Promise.all([
        loadTabJson("/api/photos").catch(() => null),
        loadTabJson("/api/albums").catch(() => null),
        worker ? Promise.resolve({ estimates: null, error: null }) : fetchEstimateSnapshot(),
      ])
      applyLoaded(sd, pd, ad, ed, true)
    }

    load().catch(() => setLoading(false))
  }, [])

  // Grid previews are made on the server right after upload. While any are still
  // missing, quietly pick them up a few seconds later (only the preview fields change).
  const previewChecks = useRef(0)
  const [previewTick, setPreviewTick] = useState(0)
  const missingPreviews = photos.some(p => isVideoMedia(p.url, p.mime_type) ? !p.poster_url : !p.thumb_url)
  useEffect(() => {
    if (loading || !missingPreviews || previewChecks.current >= 10) return
    const timer = setTimeout(async () => {
      previewChecks.current += 1
      setPreviewTick(t => t + 1)
      const res = await fetch("/api/photos", { cache: "no-store" }).catch(() => null)
      const data = res && res.ok ? await res.json().catch(() => null) as { photos?: Photo[] } | null : null
      if (!data?.photos) return
      const fresh = new Map(data.photos.map(p => [p.id, p]))
      setPhotos(current => {
        let changed = false
        const next = current.map(p => {
          const f = fresh.get(p.id)
          if (!f || (f.thumb_url === p.thumb_url && f.poster_url === p.poster_url)) return p
          changed = true
          return { ...p, thumb_url: f.thumb_url, poster_url: f.poster_url }
        })
        return changed ? next : current
      })
    }, previewChecks.current === 0 ? 4000 : 10000)
    return () => clearTimeout(timer)
  }, [loading, missingPreviews, previewTick])

  // Keep the remembered photos and jobs in step with changes made here.
  useEffect(() => {
    if (!loading && loadedOk.current) writeTabCache("/api/photos", { photos })
  }, [photos, loading])
  useEffect(() => {
    if (!loading && loadedOk.current) writeTabCache("/api/albums", { albums })
  }, [albums, loading])

  useEffect(() => {
    return () => {
      if (photoNoticeTimerRef.current) clearTimeout(photoNoticeTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!activeAlbum || isWorker) return
    let cancelled = false
    fetchEstimateSnapshot().then(ed => {
      if (cancelled) return
      setEstimatesAccess(ed.estimates !== null)
      setEstimatesAccessError(ed.error)
      setEstimates(ed.estimates ?? [])
    })
    return () => {
      cancelled = true
    }
  }, [activeAlbum?.id])

  function showPhotoNotice(notice: PhotoNotice) {
    if (photoNoticeTimerRef.current) clearTimeout(photoNoticeTimerRef.current)
    photoNoticeTimerRef.current = null
    setPhotoNotice(notice)
    if (!notice.persistent) photoNoticeTimerRef.current = setTimeout(() => setPhotoNotice(null), 1800)
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? [])
    if (picked.length === 0) { if (fileRef.current) fileRef.current.value = ""; return }

    // Native pickers don't let a web app cap selection up front, so trim
    // after the fact instead of erroring out.
    const files = picked.slice(0, MAX_UPLOAD_BATCH)
    const albumId = pendingAlbumIdRef.current

    setUploading(true)
    uploadStatus.start(files.length)
    setPhotoError(null)
    await ensureFreshSession()
    let uploadedCount = 0
    try {
      // Bounded concurrency - a few uploads at once, not one-at-a-time and
      // not unlimited parallel, matching the same pattern used for the nav
      // upload flow.
      let nextIndex = 0
      async function worker() {
        while (nextIndex < files.length) {
          const file = files[nextIndex++]
          try {
            const newPhoto = await uploadDashboardMedia(file, { albumId })
            uploadedCount++
            addedPhotoIds.current.add(newPhoto.id)
            setPhotos(prev => [{ ...newPhoto, album_id: albumId ?? null }, ...prev])
            uploadStatus.complete(true)
          } catch (uploadError) {
            // Keep going - one bad file shouldn't stop the rest from uploading
            uploadStatus.complete(false, uploadError instanceof Error ? uploadError.message : undefined)
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, files.length) }, worker))

      if (uploadedCount > 0 && albumId) {
        const target = albums.find(a => a.id === albumId)
        if (target) {
          setView("albums")
          setActiveAlbum(target)
        }
      }
      pendingAlbumIdRef.current = null
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  async function flag(id: string, field: "for_website" | "for_social", current: boolean) {
    setPhotos(prev => prev.map(p => p.id === id ? { ...p, [field]: !current } : p))
    if (field === "for_social") {
      showPhotoNotice({ text: current ? "Removed from Favorites" : "Added to Favorites", tone: "favorite" })
    }
    fetch("/api/photos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: !current }),
    }).catch(console.error)
  }

  async function toggleGallery(photo: Photo) {
    const inGallery = photo.in_gallery || (photo.for_website && !photo.website_section)
    const include = !inGallery
    setPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, in_gallery: include, for_website: include || Boolean(p.website_section) } : p))
    showPhotoNotice({ text: include ? "Added to Gallery" : "Removed from Gallery", tone: "gallery" })
    const result = include ? await placePhoto(photo.id, "gallery") : await removeFromGallery(photo.id)
    if (result && "error" in result) {
      setPhotos(prev => prev.map(p => p.id === photo.id ? photo : p))
      showPhotoNotice({ text: "Gallery update did not save", tone: "page" })
    }
  }

  async function remove(photo: Photo) {
    const { failedIds, errors } = await deletePhotosConfirmed([photo.id])
    if (failedIds.length) {
      const uses = Array.from(new Set(errors.flatMap(error => error.uses)))
      if (uses.length) setBlockedDelete({ photos: [photo], uses, deletedCount: 0 })
      else showPhotoNotice({ text: photoDeleteErrorText(errors), tone: "delete", persistent: true })
      return
    }
    removedPhotoIds.current.add(photo.id)
    setPhotos(prev => prev.filter(p => p.id !== photo.id))
    showPhotoNotice({ text: "Photo deleted", tone: "delete" })
  }

  async function setCoverPhoto(photo: Photo) {
    if (!activeAlbum) return
    await updateAlbumDetails(activeAlbum, { cover_photo_id: photo.id })
    setAlbums(prev => prev.map(a => a.id === activeAlbum.id ? { ...a, cover_photo_id: photo.id, cover_url: photo.url } : a))
  }

  async function createEstimateForJob() {
    if (!activeAlbum || creatingEstimate) return
    const freshEstimateSnapshot = await fetchEstimateSnapshot()
    const estimateList = freshEstimateSnapshot.estimates ?? estimates
    setEstimatesAccess(freshEstimateSnapshot.estimates !== null)
    setEstimatesAccessError(freshEstimateSnapshot.error)
    setEstimates(estimateList)
    const existingEstimate = estimateList.find(estimate => estimate.job_id === activeAlbum.id)
    if (existingEstimate) {
      router.push(`/estimates?estimate=${existingEstimate.id}&fromJob=${encodeURIComponent(activeAlbum.id)}`)
      return
    }
    setCreatingEstimate(true)
    try {
      const res = await fetch("/api/estimates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: activeAlbum.customer_name || "New customer",
          client_phone: activeAlbum.customer_phone || undefined,
          client_email: activeAlbum.customer_email || undefined,
          property_address: normalizeAddressText(activeAlbum.service_address) || undefined,
          title: activeAlbum.name || undefined,
          job_id: activeAlbum.id,
        }),
      })
      const data = await res.json()
      if (res.ok && data.estimate) {
        // Let Estimates open the new estimate straight from remembered data.
        const remembered = readTabCache<{ estimates?: { id?: string }[] }>("/api/estimates")
        if (remembered) {
          const others = (remembered.estimates ?? []).filter(estimate => estimate.id !== data.estimate.id)
          writeTabCache("/api/estimates", { ...remembered, estimates: [data.estimate, ...others] })
        }
        router.push(`/estimates?estimate=${data.estimate.id}&fromJob=${encodeURIComponent(activeAlbum.id)}`)
      } else {
        setPhotoError(data.error || "Couldn't create the estimate. Try again.")
      }
    } catch {
      setPhotoError("Couldn't create the estimate. Try again.")
    } finally {
      setCreatingEstimate(false)
    }
  }

  // Move one photo into a project (or out of one) from the full-screen view.
  async function movePhotoToAlbum(photo: Photo, albumId: string | null) {
    const previous = photo.album_id
    setPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, album_id: albumId } : p))
    const res = await fetch("/api/photos", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: photo.id, album_id: albumId }),
    }).catch(() => null)
    if (!res?.ok) setPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, album_id: previous } : p))
  }

  async function savePhotoNote(photo: Photo, note: string) {
    const trimmed = note.trim() || null
    setPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, note: trimmed } : p))
    await fetch("/api/photos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: photo.id, note: trimmed }),
    }).catch(console.error)
  }

  async function openPlacement(photo: Photo) {
    setPlacingPhoto(photo)
    setPlaceReassignConfirm(null)
    if (destinations === null && !destinationsLoading) {
      setDestinationsLoading(true)
      const result = await getPhotoDestinationOptions()
      setDestinationsLoading(false)
      if (!("error" in result)) setDestinations(result)
    }
  }

  async function handlePlace(destination: PhotoDestination, force = false) {
    if (!placingPhoto) return
    const isGalleryToggle = Boolean(destination.toggle)
    const current = photos.find(p => p.id === placingPhoto.id) ?? placingPhoto
    const removingFromGallery = isGalleryToggle && Boolean(current.in_gallery)

    if (!isGalleryToggle) {
      // Tapping a spot that already shows this photo takes it off that spot.
      const mine = photos.filter(p => p.url === placingPhoto.url && p.website_section === destination.slot)
      if (mine.length) {
        setPlacingSlot(destination.slot)
        const removed = await unplacePhotos(mine.map(p => p.id))
        setPlacingSlot(null)
        if (removed && "error" in removed) return
        const ids = new Set(mine.map(p => p.id))
        setPhotos(prev => prev.map(p => ids.has(p.id) ? { ...p, website_section: null } : p))
        return
      }
    }

    if (!isGalleryToggle && !force) {
      const occupant = photos.find(p => p.url !== placingPhoto.url && p.website_section === destination.slot)
      if (occupant) {
        setPlaceReassignConfirm({ slot: destination.slot, label: destination.label })
        return
      }
    }

    setPlacingSlot(destination.slot)
    const photoId = placingPhoto.id
    const result = removingFromGallery ? await removeFromGallery(photoId) : await placePhoto(photoId, destination.slot)
    setPlacingSlot(null)
    setPlaceReassignConfirm(null)
    if (result && "error" in result) return

    if (isGalleryToggle) {
      setPhotos(prev => prev.map(p => p.id === photoId ? { ...p, in_gallery: !removingFromGallery } : p))
    } else if (isPhotoPlacementResult(result)) {
      setPhotos(prev => mergePhotoPlacement(prev, result.photo, result.clearedPhotoIds))
    }
    // The page stays open so the owner can pick more spots; Done closes it.
  }

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function exitSelectMode() {
    setSelectMode(false)
    setSelectedIds(new Set())
  }

  function toggleSelectAll() {
    setSelectedIds(allSelected ? new Set() : new Set(selectablePhotos.map(p => p.id)))
  }

  async function downloadSelected() {
    if (selectedIds.size === 0 || downloadingZip) return
    setDownloadingZip(true)
    try {
      const res = await fetch("/api/photos/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      })
      if (!res.ok) throw new Error("Download failed")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "photos.zip"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      exitSelectMode()
    } catch {
      setPhotoError("Couldn't download those photos. Try again.")
    } finally {
      setDownloadingZip(false)
    }
  }

  async function deleteSelected() {
    if (selectedIds.size === 0 || deletingSelected) return
    setDeletingSelected(true)
    const ids = Array.from(selectedIds)
    try {
      const { deletedIds, failedIds, errors } = await deletePhotosConfirmed(ids)
      const confirmed = new Set(deletedIds)
      confirmed.forEach(id => removedPhotoIds.current.add(id))
      setPhotos(prev => prev.filter(p => !confirmed.has(p.id)))
      if (failedIds.length) {
        setSelectedIds(new Set(failedIds))
        const uses = Array.from(new Set(errors.flatMap(error => error.uses)))
        if (uses.length) {
          const failed = new Set(failedIds)
          setBlockedDelete({ photos: photos.filter(p => failed.has(p.id)), uses, deletedCount: deletedIds.length })
        } else {
          const done = deletedIds.length ? `${deletedIds.length} deleted. ` : ""
          showPhotoNotice({ text: `${done}${photoDeleteErrorText(errors)}`, tone: "delete", persistent: true })
        }
      } else {
        showPhotoNotice({ text: deletedIds.length === 1 ? "Photo deleted" : `${deletedIds.length} photos deleted`, tone: "delete" })
        exitSelectMode()
      }
    } finally {
      setDeletingSelected(false)
      setShowBulkDeleteConfirm(false)
    }
  }

  async function createAlbum() {
    const rawName = usesJobs
      ? (newAlbumName.trim() || newJobCustomerName.trim() || newJobAddress.trim())
      : newAlbumName.trim()
    const name = usesJobs ? toDisplayTitle(rawName) : rawName.trim()
    if (!name) return
    setSavingAlbum(true)
    const res = await fetch("/api/albums", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        album_type: usesJobs ? "job" : "album",
        customer_name: usesJobs ? newJobCustomerName : undefined,
        customer_phone: usesJobs ? newJobPhone : undefined,
        customer_email: usesJobs ? newJobEmail : undefined,
        service_address: usesJobs ? normalizeAddressText(newJobAddress) : undefined,
      }),
    })
    const data = await res.json()
    if (data.album) {
      setAlbums(prev => [data.album, ...prev])
      setNewAlbumName("")
      setNewJobCustomerName("")
      setNewJobAddress("")
      setNewJobPhone("")
      setNewJobEmail("")
      setShowNewAlbum(false)
      setActiveAlbum(data.album)
      setShowAddOptions(true)
    }
    setSavingAlbum(false)
  }

  async function deleteAlbum(album: Album) {
    const word = albumLabel.singular.toLowerCase()
    const ok = await confirm({
      title: `Delete this ${word}?`,
      message: `Your photos stay in your library. Only the ${word} folder and its notes are removed.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    const res = await fetch(`/api/albums?id=${album.id}`, { method: "DELETE" }).catch(() => null)
    if (!res?.ok) {
      setPhotoError(`Couldn't delete this ${word}. Try again.`)
      return
    }
    setAlbums(prev => prev.filter(a => a.id !== album.id))
    if (activeAlbum?.id === album.id) setActiveAlbum(null)
  }

  async function renameAlbum(album: Album, name: string) {
    const trimmed = (usesJobs || album.album_type === "job") ? toDisplayTitle(name) : name.trim()
    if (!trimmed || trimmed === album.name) return
    const res = await fetch("/api/albums", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: album.id, name: trimmed }),
    })
    const data = await res.json()
    if (data.album) {
      setAlbums(prev => prev.map(a => a.id === album.id ? { ...a, ...data.album } : a))
      if (activeAlbum?.id === album.id) setActiveAlbum(prev => prev ? { ...prev, ...data.album } : prev)
    }
  }

  async function updateAlbumDetails(album: Album, details: Partial<Pick<Album, "customer_name" | "customer_phone" | "customer_email" | "service_address" | "notes" | "notes_overview" | "notes_materials" | "notes_measurements" | "notes_labor" | "notes_follow_up" | "show_address_public" | "cover_photo_id">>) {
    const normalizedDetails = {
      ...details,
      ...(typeof details.service_address === "string" ? { service_address: normalizeAddressText(details.service_address) || null } : {}),
    }
    const res = await fetch("/api/albums", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: album.id, ...normalizedDetails }),
    })
    const data = await res.json()
    if (data.album) {
      setAlbums(prev => prev.map(a => a.id === album.id ? { ...a, ...data.album } : a))
      if (activeAlbum?.id === album.id) setActiveAlbum(prev => prev ? { ...prev, ...data.album } : prev)
    }
  }

  async function toggleAlbumWebsiteGallery(album: Album) {
    const nextValue = !Boolean(album.show_on_website_gallery)
    setAlbums(prev => prev.map(a => a.id === album.id ? { ...a, show_on_website_gallery: nextValue } : a))
    if (activeAlbum?.id === album.id) setActiveAlbum(prev => prev ? { ...prev, show_on_website_gallery: nextValue } : prev)

    const res = await fetch("/api/albums", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: album.id, show_on_website_gallery: nextValue }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.album) {
      setAlbums(prev => prev.map(a => a.id === album.id ? album : a))
      if (activeAlbum?.id === album.id) setActiveAlbum(album)
      setPhotoError("Website gallery setting did not save. Try again.")
      return
    }
    setAlbums(prev => prev.map(a => a.id === album.id ? { ...a, ...data.album } : a))
    if (activeAlbum?.id === album.id) setActiveAlbum(prev => prev ? { ...prev, ...data.album } : prev)
  }

  function shareUrlFor(album: Album) {
    return `${getPublicSiteOrigin(siteSlug, customDomain)}/gallery/${albumPublicSlug(album, usesJobs)}`
  }

  async function copyShareLink(album: Album) {
    try {
      await navigator.clipboard.writeText(shareUrlFor(album))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: nothing else to do quietly.
    }
  }

  async function handleShare(album: Album) {
    const title = albumDisplayName(album, usesJobs)
    const url = shareUrlFor(album)
    if (navigator.share) {
      await navigator.share({ title, text: businessName ? `${title} · ${businessName}` : title, url }).catch(() => {})
    } else {
      await copyShareLink(album)
    }
  }

  async function handleSharePhoto(photo: Photo) {
    async function shareLink() {
      if (navigator.share) {
        await navigator.share({ url: photo.url }).catch(() => {})
      } else {
        await navigator.clipboard.writeText(photo.url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    }
    try {
      const res = await fetch(photo.url)
      const blob = await res.blob()
      const ext = blob.type.split("/")[1] || "jpg"
      const file = new File([blob], `photo.${ext}`, { type: blob.type })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {})
      } else {
        await shareLink()
      }
    } catch {
      await shareLink()
    }
  }

  function openCamera() {
    if (!activeAlbum) {
      window.dispatchEvent(new CustomEvent("found:open-camera"))
      return
    }
    setShowAddOptions(true)
  }

  function handleTakePhotoFromSheet() {
    setShowAddOptions(false)
    if (!activeAlbum) return
    pendingAlbumIdRef.current = activeAlbum.id
    if (typeof navigator !== "undefined" && "mediaDevices" in navigator) {
      setShowCamera(true)
    } else {
      fileRef.current?.click()
    }
  }

  function handleUploadFromSheet() {
    setShowAddOptions(false)
    if (!activeAlbum) return
    pendingAlbumIdRef.current = activeAlbum.id
    fileRef.current?.click()
  }

  async function handleUseExistingConfirm(ids: string[]) {
    if (!activeAlbum || ids.length === 0) { setShowAddOptions(false); return }
    const albumId = activeAlbum.id
    setPhotos(prev => prev.map(p => ids.includes(p.id) ? { ...p, album_id: albumId } : p))
    setShowAddOptions(false)
    await Promise.all(ids.map(id =>
      fetch("/api/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, album_id: albumId }),
      }).catch(console.error)
    ))
  }

  function handleCameraUploaded(photo: UploadedPhoto) {
    const albumId = pendingAlbumIdRef.current
    const newPhoto = { ...photo, album_id: albumId ?? null }
    addedPhotoIds.current.add(newPhoto.id)
    setPhotos(prev => [newPhoto, ...prev])
    if (albumId) {
      fetch("/api/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: photo.id, album_id: albumId }),
      }).catch(console.error)
    }
  }

  function handleCameraClose() {
    pendingAlbumIdRef.current = null
    setShowCamera(false)
  }

  const allPhotos = photos
  const gallery = photos.filter(p => p.in_gallery || (p.for_website && !p.website_section))
  const favorites  = photos.filter(p => p.for_social)
  const unused = photos.filter(p => !p.in_gallery && !p.website_section)
  const galleryFavorites = gallery.filter(p => p.for_social)
  const filteredAllPhotos =
    photoFilter === "favorites" ? favorites :
    photoFilter === "unused" ? unused :
    allPhotos
  // "Not on site" only makes sense against the full library - the Gallery
  // tab is by definition already-on-site photos, so only Favorites applies
  // there. Team-approved 2026-08-10.
  const filteredGallery = photoFilter === "favorites" ? galleryFavorites : gallery

  // Captures still saving from this phone. Shown right away from the phone's copy.
  const savedIds = new Set(photos.map(photo => photo.id))
  const pendingCaptures = uploadStatus.queueRows
    .filter(row => row.state !== "uploaded" && !(row.photo && savedIds.has(row.photo.id)))
    .sort((a, b) => b.createdAt - a.createdAt)
  const pendingForAlbum = activeAlbum ? pendingCaptures.filter(row => row.albumId === activeAlbum.id) : []
  const albumPhotos = activeAlbum
    ? photos.filter(p => p.album_id === activeAlbum.id)
    : []
  const activeAlbumUsesJobTools = activeAlbum ? (usesJobs || activeAlbum.album_type === "job") : usesJobs

  const currentPhotos =
    view === "all" ? filteredAllPhotos :
    view === "website" ? filteredGallery : []

  const lightroomPhotos = lightroomSource === "album" ? albumPhotos : currentPhotos
  const selectablePhotos = activeAlbum ? albumPhotos : currentPhotos
  const allSelected = selectablePhotos.length > 0 && selectablePhotos.every(p => selectedIds.has(p.id))
  const selectTitle = selectedIds.size === 0 ? "Select photos" : `${selectedIds.size} Selected`
  const selectedPhotos = photos.filter(p => selectedIds.has(p.id))

  const activeAllTabLabel = photoFilter === "favorites" ? "Favorites" : photoFilter === "unused" ? "Not on site" : "All Photos"
  const activeAllTabCount = photoFilter === "favorites" ? favorites.length : photoFilter === "unused" ? unused.length : allPhotos.length
  const activeWebsiteTabLabel = view === "website" && photoFilter === "favorites" ? "Favorites" : "Gallery"
  const activeWebsiteTabCount = view === "website" && photoFilter === "favorites" ? galleryFavorites.length : gallery.length
  const TAB_LABELS = { all: activeAllTabLabel, website: activeWebsiteTabLabel, albums: albumLabel.plural }
  const ACTIVE_TAB_COUNTS = { all: activeAllTabCount, website: activeWebsiteTabCount, albums: albums.length }
  const canFilter = view === "all" || view === "website"
  const filterableBaseCount = view === "website" ? gallery.length : allPhotos.length
  const FILTER_LABELS = { all: view === "website" ? "All Gallery Photos" : "All Photos", favorites: "Favorites", unused: "Not on site" }
  const FILTER_COUNTS = view === "website"
    ? { all: gallery.length, favorites: galleryFavorites.length, unused: 0 }
    : { all: allPhotos.length, favorites: favorites.length, unused: unused.length }
  const FILTER_OPTIONS: PhotoFilter[] = view === "website" ? ["all", "favorites"] : ["all", "favorites", "unused"]

  const useNativeGrid = nativeGrid && !selectMode && currentPhotos.length > 0
  const nativeSections: NativeGridSection[] = useNativeGrid ? [
    ...(view === "all" && photoFilter === "all"
      ? [{
          title: "",
          items: pendingCaptures
            .filter(row => row.nativePath)
            .map(row => ({ id: `pending-${row.id}`, localPath: row.nativePath, video: row.mimeType.startsWith("video/"), pending: true })),
        }].filter(section => section.items.length > 0)
      : []),
    ...groupPhotosByDate(currentPhotos).map(group => ({
      title: group.label,
      items: group.photos.map(photo => {
        const video = isVideoMedia(photo.url, photo.mime_type)
        return {
          id: photo.id,
          thumb: video ? photo.poster_url ?? null : (photo.thumb_url || photo.url),
          full: video ? null : photo.url,
          video,
          favorite: !!photo.for_social,
        }
      }),
    })),
  ] : []

  function openLightroom(photo: Photo, source: Photo[]) {
    const index = source.findIndex(p => p.id === photo.id)
    if (index === -1) return
    setLightroomSource(source === albumPhotos ? "album" : "current")
    setLightroomIndex(index)
  }

  // ── Apple's full-screen photo (FoundCo app, native grid) ──
  function nativeViewerItem(photo: Photo): NativeViewerItem {
    const video = isVideoMedia(photo.url, photo.mime_type)
    const placed = Boolean(photo.website_section && photo.website_section !== "announcement")
    return {
      id: photo.id,
      thumb: video ? photo.poster_url ?? null : (photo.thumb_url || photo.url),
      full: video ? null : photo.url,
      video: video ? photo.url : null,
      day: photo.created_at ? lightroomDay(photo.created_at) : "",
      time: photo.created_at ? lightroomTime(photo.created_at) : "",
      favorite: !!photo.for_social,
      gallery: Boolean(photo.in_gallery || (photo.for_website && !photo.website_section)),
      placeLabel: placed ? `On ${photoSitePlacementLabel(photo, destinations) ?? "page"}` : null,
      note: photo.note ?? null,
    }
  }

  async function openNativePhoto(photo: Photo) {
    const ids = currentPhotos.map(p => p.id)
    const index = ids.indexOf(photo.id)
    if (index === -1) return
    const actions = workerSurface ? [] : ["gallery", "favorite", "place", "share", "delete"]
    const menu = [
      { id: "save", label: "Save to my iPhone", icon: "square.and.arrow.down" },
      ...(!workerSurface && albums.length > 0 ? [{ id: "move", label: `Move to a ${albumLabel.singular.toLowerCase()}`, icon: "folder" }] : []),
      { id: "note", label: "Add a note", icon: "square.and.pencil" },
    ]
    setViewerIds(ids)
    try {
      await openNativeViewer(currentPhotos.map(nativeViewerItem), index, actions, menu)
    } catch {
      // Older app build or the viewer couldn't start: the web viewer opens instead.
      setViewerIds(null)
      openLightroom(photo, currentPhotos)
    }
  }

  // Hearts, notes and deletions show up in the open photo right away.
  const viewerItems = viewerIds
    ? viewerIds.map(id => photos.find(p => p.id === id)).filter((p): p is Photo => Boolean(p)).map(nativeViewerItem)
    : null
  const viewerItemsKey = viewerItems ? JSON.stringify(viewerItems) : ""
  useEffect(() => {
    if (viewerItems) void updateNativeViewer(viewerItems).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewerItemsKey])

  // The photo steps aside while one of the page's own full-screen pages is open over it.
  const viewerCovered = Boolean(viewerIds && (placingPhoto || deleteConfirmPhoto || blockedDelete || notePhoto || movePhoto))
  useEffect(() => {
    if (viewerIds) void suspendNativeViewer(viewerCovered).catch(() => {})
  }, [viewerCovered, viewerIds])

  const viewerActionRef = useRef<(action: string, id: string) => void>(() => {})
  viewerActionRef.current = (action, id) => {
    const photo = photos.find(p => p.id === id)
    if (!photo) return
    if (action === "gallery") void toggleGallery(photo)
    else if (action === "favorite") void flag(photo.id, "for_social", photo.for_social)
    else if (action === "place") void openPlacement(photo)
    else if (action === "share") void handleSharePhoto(photo)
    else if (action === "delete") setDeleteConfirmPhoto(photo)
    else if (action === "save") void savePhotoToPhone(photo)
    else if (action === "move") setMovePhoto(photo)
    else if (action === "note") setNotePhoto(photo)
  }
  useEffect(() => {
    if (!nativeGrid) return
    const handles = [
      onNativeViewerAction(data => viewerActionRef.current(data.action, data.id)),
      onNativeViewerClosed(() => setViewerIds(null)),
    ]
    return () => { handles.forEach(handle => void handle.then(h => h.remove()).catch(() => {})) }
  }, [nativeGrid])

  return (
    <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>

      {/* One glass bar (approved Dec 12): back arrow when Photos isn't in the
          dock, title, Select and camera; tabs lock right under it. */}
      {activeAlbum ? null : (
        <TabPageHeader
          title={selectMode ? selectTitle : workerSurface ? albumLabel.plural : "Photos"}
          leading={selectMode ? <SelectBarButton onClick={exitSelectMode}>Cancel</SelectBarButton> : undefined}
          actions={selectMode ? (
            <SelectBarButton onClick={toggleSelectAll}>{allSelected ? "Deselect all" : "Select all"}</SelectBarButton>
          ) : (<>
            {!workerSurface && !selectMode && photos.length > 0 && (
              <button onClick={() => setSelectMode(true)} style={{
                padding: "8px 14px", borderRadius: 100,
                backgroundColor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)",
                color: "rgba(255,255,255,0.85)", cursor: "pointer", ...TYPE.footnote, fontWeight: 700,
              }}>
                Select
              </button>
            )}
            <button onClick={openCamera} disabled={uploading} aria-label="Add photo" style={{
              width: 38, height: 38, borderRadius: "50%",
              backgroundColor: SIGNAL_GREEN, border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              opacity: uploading ? 0.6 : 1,
            }}>
              {uploading ? (
                <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${FOUND_BLACK}44`, borderTopColor: FOUND_BLACK, animation: "spin 0.8s linear infinite" }}/>
              ) : (
                <CameraGlyph size={17} color={FOUND_BLACK} strokeWidth={2.5} />
              )}
            </button>
          </>)}
        >
          {!workerSurface ? (<>
            <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "stretch", gap: 10, width: "100%" }}>
              <div style={{ flex: 1, minWidth: 0, display: "flex", gap: 0 }}>
                {(["all", "website", "albums"] as View[]).map(v => {
                  const active = view === v
                  return (
                    <button key={v} onClick={() => {
                      setView(v)
                      // "Not on site" only applies to the full library - carry
                      // Favorites across tabs, but clear an inapplicable filter
                      // instead of leaving it silently selected and unapplied.
                      if (v === "albums" || (v === "website" && photoFilter === "unused")) setPhotoFilter("all")
                    }} style={{
                      flex: 1, padding: "10px 0", border: "none", cursor: "pointer",
                      backgroundColor: "transparent",
                      borderBottom: `2px solid ${active ? SIGNAL_GREEN : "rgba(255,255,255,0.08)"}`,
                      color: active ? "white" : "rgba(255,255,255,0.3)",
                      ...TYPE.footnote, fontWeight: active ? 700 : 400,
                      transition: "all 0.15s ease",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                    }}>
                      {TAB_LABELS[v]}
                      {ACTIVE_TAB_COUNTS[v] > 0 && (
                        <span style={{
                          fontSize: 10, fontWeight: 700,
                          backgroundColor: active ? SIGNAL_GREEN : "rgba(255,255,255,0.1)",
                          color: active ? FOUND_BLACK : "rgba(255,255,255,0.4)",
                          borderRadius: 100, padding: "2px 6px",
                        }}>{ACTIVE_TAB_COUNTS[v]}</span>
                      )}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={() => setShowPhotoFilters(true)}
                disabled={!canFilter || filterableBaseCount === 0}
                aria-label="Filter photos"
                style={{
                  width: 42,
                  minHeight: 42,
                  borderRadius: 14,
                  border: `1px solid ${canFilter && photoFilter !== "all" ? `${SIGNAL_GREEN}66` : "rgba(255,255,255,0.1)"}`,
                  backgroundColor: canFilter && photoFilter !== "all" ? `${SIGNAL_GREEN}18` : "rgba(255,255,255,0.055)",
                  color: canFilter && photoFilter !== "all" ? SIGNAL_GREEN : "rgba(255,255,255,0.62)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: canFilter && filterableBaseCount > 0 ? "pointer" : "default",
                  opacity: canFilter && filterableBaseCount > 0 ? 1 : 0.34,
                  transition: "background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease",
                }}
              >
                <FilterLinesIcon />
              </button>
            </div>
            {showPhotoFilters && (
              <PhotoFilterPopover
                active={photoFilter}
                labels={FILTER_LABELS}
                counts={FILTER_COUNTS}
                options={FILTER_OPTIONS}
                onSelect={(filter) => { setPhotoFilter(filter); setShowPhotoFilters(false) }}
                onClose={() => setShowPhotoFilters(false)}
              />
            )}
          </>) : null}
        </TabPageHeader>
      )}
      <input ref={fileRef} type="file" accept="image/*,video/*" multiple onChange={handleUpload} style={{ display: "none" }} />

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes lrFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes photoNoticeIn {
          from { opacity: 0; transform: translate(-50%, 10px) scale(0.98); }
          to { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
      `}</style>

      {photoNotice && (
        <div role={photoNotice.persistent ? "alert" : "status"} style={{
          position: "fixed",
          left: "50%",
          bottom: "calc(env(safe-area-inset-bottom, 0px) + 92px)",
          transform: "translateX(-50%)",
          width: photoNotice.persistent ? "min(440px, calc(100vw - 32px))" : undefined,
          maxHeight: photoNotice.persistent ? "min(50vh, 400px)" : undefined,
          overflowY: photoNotice.persistent ? "auto" : undefined,
          boxSizing: "border-box",
          zIndex: 90,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 14px",
          borderRadius: photoNotice.persistent ? 8 : 999,
          backgroundColor: "rgba(18,22,20,0.94)",
          border: `1px solid ${photoNotice.tone === "favorite" ? "rgba(255,75,139,0.44)" : photoNotice.tone === "gallery" ? `${SIGNAL_GREEN}66` : photoNotice.tone === "delete" ? "rgba(255,107,90,0.44)" : "rgba(255,255,255,0.18)"}`,
          boxShadow: "0 16px 44px rgba(0,0,0,0.32)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          animation: "photoNoticeIn 180ms ease-out both",
          pointerEvents: photoNotice.persistent ? "auto" : "none",
        }}>
          {photoNotice.tone === "gallery" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
            </svg>
          ) : photoNotice.tone === "favorite" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="#FF4B8B" stroke="#FF4B8B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
            </svg>
          ) : photoNotice.tone === "delete" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FF6B5A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          ) : null}
          <span style={{ minWidth: 0, flex: 1, fontSize: 13, fontWeight: 850, color: "rgba(255,255,255,0.92)", whiteSpace: photoNotice.persistent ? "normal" : "nowrap", overflowWrap: "anywhere", lineHeight: 1.5 }}>{photoNotice.text}</span>
          {photoNotice.persistent && <button type="button" aria-label="Dismiss message" title="Dismiss message" onClick={() => setPhotoNotice(null)} style={{ width: 32, height: 32, flexShrink: 0, alignSelf: "flex-start", border: "none", background: "transparent", color: "white", cursor: "pointer" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, padding: "0 24px 32px" }}>
        {loading ? (
          <DashboardLaunchLoader compact />
        ) : activeAlbum ? (
          <ProjectPage
            album={activeAlbum}
            albumLabel={albumLabel}
            displayName={albumDisplayName(activeAlbum, usesJobs)}
            photoCount={albumPhotos.length}
            estimate={estimates.find(e => e.job_id === activeAlbum.id)}
            estimatesAccess={estimatesAccess}
            creatingEstimate={creatingEstimate}
            isPro={isPro}
            readOnly={workerSurface}
            industry={industry}
            subIndustry={subIndustry}
            canSelect={!workerSurface && !selectMode && albumPhotos.length > 0}
            onBack={() => setActiveAlbum(null)}
            onRename={renameAlbum}
            onSaveDetails={updateAlbumDetails}
            onToggleWebsite={toggleAlbumWebsiteGallery}
            onTakePhotos={openCamera}
            onSelect={() => setSelectMode(true)}
            onCreateEstimate={createEstimateForJob}
            onOpenEstimate={id => router.push(`/estimates?estimate=${id}&fromJob=${encodeURIComponent(activeAlbum.id)}`)}
            onShare={() => isPro ? setShareAlbum(activeAlbum) : setShowUpgrade(true)}
            onDelete={() => deleteAlbum(activeAlbum)}
          >
            <PendingCaptureTiles captures={pendingForAlbum} />
            {albumPhotos.length > 0 && (
              <DateGroupedGrid
                photos={albumPhotos}
                onView={p => openLightroom(p, albumPhotos)}
                selectMode={workerSurface ? false : selectMode}
                selectedIds={selectedIds}
                onToggleSelect={toggleSelect}
                gridColumns="repeat(2, minmax(0, 1fr))"
                cardVariant="job"
                groupByDate={false}
                emptyTitle=""
                emptySub=""
              />
            )}
          </ProjectPage>
        ) : view === "albums" ? (
          <ProjectsTab
            albums={albums}
            photos={photos}
            estimates={estimatesAccess ? estimates : []}
            estimatesAccess={estimatesAccess}
            albumLabel={albumLabel}
            readOnly={workerSurface}
            onShowNew={() => {
              if (!workerSurface) setShowNewAlbum(true)
            }}
            usesJobs={usesJobs}
            onOpen={setActiveAlbum}
          />
        ) : (
          <>
          {useNativeGrid ? (
            <NativePhotoGridHost
              sections={nativeSections}
              onUnavailable={() => setNativeGrid(false)}
              onTap={id => {
                const photo = currentPhotos.find(p => p.id === id)
                if (photo) void openNativePhoto(photo)
              }}
              onLongPress={workerSurface ? undefined : id => {
                const photo = currentPhotos.find(p => p.id === id)
                if (photo) void openPlacement(photo)
              }}
            />
          ) : (<>
          {view === "all" && photoFilter === "all" && <PendingCaptureTiles captures={pendingCaptures} />}
          <DateGroupedGrid
            photos={currentPhotos}
            onView={p => openLightroom(p, currentPhotos)}
            onFlag={workerSurface ? undefined : flag}
            onGallery={workerSurface ? undefined : toggleGallery}
            onPlace={workerSurface ? undefined : openPlacement}
            onShare={workerSurface ? undefined : handleSharePhoto}
            onRequestDelete={workerSurface ? undefined : setDeleteConfirmPhoto}
            selectMode={workerSurface ? false : selectMode}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            emptyTitle={
              view === "website" && photoFilter === "favorites" ? "No favorites in your gallery yet." :
              view === "website" ? "No gallery photos yet." :
              photoFilter === "favorites" ? "No favorites yet." :
              photoFilter === "unused" ? "Every photo is being used." :
              "Take your first photo."
            }
            emptySub={
              view === "website" && photoFilter === "favorites" ? "Heart a gallery photo to find it here quickly." :
              view === "website" ? "Tap Add to Gallery on any photo customers should see." :
              photoFilter === "favorites" ? "Heart the photos you want to find quickly later." :
              photoFilter === "unused" ? "New photos that are not in your gallery or on a page will show here." :
              "Tap the camera button to take photos or upload from your phone."
            }
            emptyIcon={
              view === "website" && photoFilter === "favorites" ? <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg> :
              view === "website" ? <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg> :
              photoFilter === "favorites" ? <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg> :
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            }
            onAdd={undefined}
            showAddCta={false}
          />
          </>)}
          </>
        )}
      </div>

      {/* Lightroom viewer */}
      {lightroomIndex !== null && lightroomPhotos.length > 0 && (
        <PhotoLightroom
          photos={lightroomPhotos}
          initialIndex={lightroomIndex}
          onClose={() => setLightroomIndex(null)}
          onFlag={workerSurface ? undefined : flag}
          onGallery={workerSurface ? undefined : toggleGallery}
          onPlace={workerSurface ? undefined : openPlacement}
          destinations={workerSurface ? null : destinations}
          onShare={workerSurface ? undefined : handleSharePhoto}
          onRequestDelete={workerSurface ? undefined : setDeleteConfirmPhoto}
          album={lightroomSource === "album" ? activeAlbum : null}
          onSetCover={workerSurface ? undefined : setCoverPhoto}
          onNoteSave={savePhotoNote}
          albums={workerSurface ? undefined : albums}
          albumLabel={albumLabel}
          onMove={workerSurface ? undefined : movePhotoToAlbum}
        />
      )}

      {/* Add to Site sheet */}
      {placingPhoto && (
        <PlacementSheet
          photo={photos.find(p => p.id === placingPhoto.id) ?? placingPhoto}
          slotStatus={Object.fromEntries((destinations ?? []).map(d => {
            const rows = photos.filter(p => p.website_section === d.slot)
            const other = rows.find(p => p.url !== placingPhoto.url)
            const otherThumb = other ? (isVideoMedia(other.url, other.mime_type) ? other.poster_url ?? null : (other.thumb_url || other.url)) : null
            return [d.slot, { mine: rows.some(p => p.url === placingPhoto.url), taken: Boolean(other), thumb: otherThumb }]
          }))}
          destinations={destinations}
          loading={destinationsLoading}
          placingSlot={placingSlot}
          confirm={placeReassignConfirm}
          onPlace={handlePlace}
          onConfirmReplace={() => {
            if (placeReassignConfirm) {
              const dest = destinations?.find(d => d.slot === placeReassignConfirm.slot)
              if (dest) handlePlace(dest, true)
            }
          }}
          onCancelConfirm={() => setPlaceReassignConfirm(null)}
          onClose={() => { setPlacingPhoto(null); setPlaceReassignConfirm(null) }}
        />
      )}

      {notePhoto && (
        <PhotoNotePage
          photo={photos.find(p => p.id === notePhoto.id) ?? notePhoto}
          onSave={savePhotoNote}
          onClose={() => setNotePhoto(null)}
        />
      )}

      {movePhoto && (
        <MovePhotoPage
          photo={photos.find(p => p.id === movePhoto.id) ?? movePhoto}
          albums={albums}
          albumLabel={albumLabel}
          onMove={movePhotoToAlbum}
          onClose={() => setMovePhoto(null)}
        />
      )}

      {/* Share album sheet */}
      {shareAlbum && (
        <SharePage
          album={shareAlbum}
          siteSlug={siteSlug}
          customDomain={customDomain}
          usesJobs={usesJobs}
          businessName={businessName}
          brandColor={brandColor}
          photoUrls={photos.filter(p => p.album_id === shareAlbum.id).map(p => p.url)}
          copied={copied}
          onSend={handleShare}
          onCopy={copyShareLink}
          onClose={() => setShareAlbum(null)}
        />
      )}

      {/* Delete confirm - friendly, not a system warning, since this is the
          one irreversible action available straight from the thumbnail. */}
      {deleteConfirmPhoto && (
        <DeletePhotosDialog
          photos={[deleteConfirmPhoto]}
          onConfirm={() => { remove(deleteConfirmPhoto); setDeleteConfirmPhoto(null) }}
          onCancel={() => setDeleteConfirmPhoto(null)}
        />
      )}

      {blockedDelete && (
        <PhotoInUseDialog
          blocked={blockedDelete}
          onGalleryRemove={async () => {
            const items = blockedDelete.photos
            setBlockedDelete(null)
            for (const photo of items) if (photo.in_gallery || (photo.for_website && !photo.website_section)) await toggleGallery(photo)
          }}
          onClose={() => setBlockedDelete(null)}
        />
      )}

      {/* Upgrade sheet */}
      {showUpgrade && (
        <UpgradeSheet onClose={() => setShowUpgrade(false)} />
      )}

      {/* New job/album: full-screen page */}
      {confirmElement}
      {showNewAlbum && !workerSurface && (
        <NewJobPage
          albumLabel={albumLabel}
          usesJobs={usesJobs}
          name={newAlbumName}
          customerName={newJobCustomerName}
          address={newJobAddress}
          phone={newJobPhone}
          email={newJobEmail}
          saving={savingAlbum}
          onNameChange={setNewAlbumName}
          onCustomerNameChange={setNewJobCustomerName}
          onAddressChange={setNewJobAddress}
          onPhoneChange={setNewJobPhone}
          onEmailChange={setNewJobEmail}
          onCreate={createAlbum}
          onClose={() => {
            setShowNewAlbum(false)
            setNewAlbumName("")
            setNewJobCustomerName("")
            setNewJobAddress("")
            setNewJobPhone("")
            setNewJobEmail("")
          }}
        />
      )}

      {/* Add photos to a job/album: full-screen page */}
      {showAddOptions && activeAlbum && (
        <AddPhotosPage
          album={activeAlbum}
          albumWord={albumLabel.singular}
          photos={photos.filter(p => p.album_id !== activeAlbum.id)}
          albums={albums}
          onTakePhoto={handleTakePhotoFromSheet}
          onUpload={handleUploadFromSheet}
          onClose={() => setShowAddOptions(false)}
          onConfirm={handleUseExistingConfirm}
        />
      )}

      {/* In-app camera */}
      {showCamera && (
        <CameraSheet
          onClose={handleCameraClose}
          onUploaded={handleCameraUploaded}
          pendingAlbumId={pendingAlbumIdRef.current}
          destinationLabel={activeAlbum && activeAlbum.id === pendingAlbumIdRef.current ? albumDisplayName(activeAlbum) : undefined}
        />
      )}

      {/* Select mode: album pages have their own bar, so they get a top select bar here. */}
      {selectMode && !workerSurface && activeAlbum && (
        <div className="found-glass" style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 76,
          padding: "calc(env(safe-area-inset-top, 0px) + 4px) 10px 4px",
          display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", minHeight: 52,
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}>
          <div><SelectBarButton onClick={exitSelectMode}>Cancel</SelectBarButton></div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "white" }}>{selectTitle}</div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <SelectBarButton onClick={toggleSelectAll}>{allSelected ? "Deselect all" : "Select all"}</SelectBarButton>
          </div>
        </div>
      )}

      {/* Select toolbar (approved Dec 15): slim iPhone Photos-style bar, save on the left, trash on the right. */}
      {selectMode && !workerSurface && (
        <div className="found-glass" style={{
          position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 75,
          padding: "10px 20px max(env(safe-area-inset-bottom, 0px), 14px)",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <button
            onClick={downloadSelected}
            disabled={selectedIds.size === 0 || downloadingZip}
            aria-label="Download selected photos"
            style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", padding: 0, cursor: selectedIds.size === 0 ? "default" : "pointer", color: selectedIds.size === 0 ? "rgba(255,255,255,0.25)" : SIGNAL_GREEN }}
          >
            {downloadingZip ? <Spinner size={20} color={SIGNAL_GREEN} /> : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12M7 10l5 5 5-5M5 15v4a2 2 0 002 2h10a2 2 0 002-2v-4"/>
              </svg>
            )}
          </button>
          <span style={{ fontSize: 15, fontWeight: 600, color: "rgba(255,255,255,0.75)" }}>
            {downloadingZip ? "Getting photos ready..." : selectedIds.size === 0 ? "Tap photos to select" : `${selectedIds.size} photo${selectedIds.size !== 1 ? "s" : ""} selected`}
          </span>
          <button
            onClick={() => setShowBulkDeleteConfirm(true)}
            disabled={selectedIds.size === 0}
            aria-label="Delete selected photos"
            style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", padding: 0, cursor: selectedIds.size === 0 ? "default" : "pointer", color: selectedIds.size === 0 ? "rgba(255,255,255,0.25)" : "#FF6B61" }}
          >
            <TrashGlyph />
          </button>
        </div>
      )}

      {showBulkDeleteConfirm && (
        <DeletePhotosDialog
          photos={selectedPhotos}
          busy={deletingSelected}
          onConfirm={deleteSelected}
          onCancel={() => setShowBulkDeleteConfirm(false)}
        />
      )}
    </main>
  )
}

// Delete dialogs (approved Dec 15): centered Found pop-ups, photo previews instead of an emoji.
function SelectBarButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} style={{ height: 44, padding: "0 8px", background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 17, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
      {children}
    </button>
  )
}

function TrashGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>
    </svg>
  )
}

function photoPreviewUrl(photo: Photo) {
  if (isVideoMedia(photo.url)) return photo.poster_url || null
  return photo.thumb_url || photo.url
}

function DialogThumbs({ photos, badge }: { photos: Photo[]; badge?: React.ReactNode }) {
  const shown = photos.slice(0, 3)
  const extra = photos.length - shown.length
  const one = shown.length === 1
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", marginBottom: 16, minHeight: one ? 76 : 68 }}>
      {shown.map((photo, i) => {
        const src = photoPreviewUrl(photo)
        const tilt = one ? 0 : (i - (shown.length - 1) / 2) * 6
        return (
          <div key={photo.id} style={{
            position: "relative", width: one ? 76 : 64, height: one ? 76 : 64, borderRadius: 14,
            marginLeft: i === 0 ? 0 : -18, transform: `rotate(${tilt}deg)`,
            border: "2px solid #161A18", backgroundColor: "#24292A", overflow: "visible",
            boxShadow: "0 6px 18px rgba(0,0,0,0.35)",
          }}>
            {src && <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 12, display: "block" }} />}
            {one && badge}
          </div>
        )
      })}
      {extra > 0 && <span style={{ marginLeft: 10, fontSize: 15, fontWeight: 700, color: "rgba(255,255,255,0.6)" }}>+{extra}</span>}
    </div>
  )
}

function FoundDialog({ onDismiss, children }: { onDismiss: () => void; children: React.ReactNode }) {
  return (
    <>
      <div onClick={onDismiss} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", zIndex: 150, backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}/>
      <div role="dialog" aria-modal="true" style={{
        position: "fixed", left: 24, right: 24, top: "50%", transform: "translateY(-50%)", zIndex: 151,
        maxWidth: 400, margin: "0 auto", borderRadius: 22, backgroundColor: "#161A18",
        border: "1px solid rgba(255,255,255,0.08)", padding: "22px 20px 14px",
        boxShadow: "0 24px 70px rgba(0,0,0,0.55)", textAlign: "center",
      }}>
        {children}
      </div>
    </>
  )
}

const dialogTitleStyle: React.CSSProperties = { margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-0.3px", color: "white", lineHeight: 1.3 }
const dialogBodyStyle: React.CSSProperties = { margin: "6px 0 0", fontSize: 15, lineHeight: 1.45, color: "rgba(255,255,255,0.65)" }
const dialogSecondaryStyle: React.CSSProperties = { width: "100%", height: 46, marginTop: 4, borderRadius: 14, border: "none", background: "none", color: "rgba(255,255,255,0.8)", fontSize: 17, fontWeight: 600, cursor: "pointer" }
function dialogPrimaryStyle(color: string, text: string, busy = false): React.CSSProperties {
  return { width: "100%", height: 50, marginTop: 20, borderRadius: 14, border: "none", backgroundColor: color, color: text, fontSize: 17, fontWeight: 700, cursor: busy ? "default" : "pointer", opacity: busy ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }
}

function DeletePhotosDialog({ photos, busy = false, onConfirm, onCancel }: {
  photos: Photo[]; busy?: boolean; onConfirm: () => void; onCancel: () => void
}) {
  const count = photos.length
  const videos = photos.length > 0 && photos.every(p => isVideoMedia(p.url))
  const noun = count === 1 ? (videos ? "video" : "photo") : (videos ? "videos" : "photos")
  return (
    <FoundDialog onDismiss={() => !busy && onCancel()}>
      <DialogThumbs photos={photos} />
      <p style={dialogTitleStyle}>{count === 1 ? `Delete this ${noun}?` : `Delete ${count} ${noun}?`}</p>
      <p style={dialogBodyStyle}>{count === 1 ? "It'll be removed from Found." : "They'll be removed from Found."} This can't be undone.</p>
      <button type="button" onClick={onConfirm} disabled={busy} style={dialogPrimaryStyle("#FF453A", "#fff", busy)}>
        {busy ? "Deleting..." : count === 1 ? `Delete ${noun === "video" ? "Video" : "Photo"}` : `Delete ${count} ${noun === "videos" ? "Videos" : "Photos"}`}
      </button>
      <button type="button" onClick={onCancel} disabled={busy} style={dialogSecondaryStyle}>Cancel</button>
    </FoundDialog>
  )
}

const USE_PLACE: Record<string, string> = {
  Home: "Home page", About: "About page", Services: "Services page", Contact: "Contact page",
  Gallery: "Gallery", "Gallery header": "Gallery page", "Special or news": "Special or news",
  Products: "Products page", Menu: "Menu page", Booking: "Booking page", Estimate: "Estimate page",
  "Online ordering": "ordering page", "Home bottom and shared page backgrounds": "Home page",
}

function PhotoInUseDialog({ blocked, onGalleryRemove, onClose }: {
  blocked: BlockedDelete; onGalleryRemove: () => void; onClose: () => void
}) {
  const places = Array.from(new Set(blocked.uses.map(use => USE_PLACE[use] ?? (use.startsWith("Gallery album") ? "a shared album" : use))))
  const many = blocked.photos.length > 1
  const subject = many ? `These ${blocked.photos.length} photos are` : "This photo is"
  const title = places.length === 1 ? `${subject} on your ${places[0]}` : `${subject} on your site`
  const galleryOnly = places.every(place => place === "Gallery")
  const homeOnly = places.every(place => place === "Home page")
  const where = places.length > 1 ? `It's used on: ${places.join(", ")}. ` : ""
  const action = galleryOnly ? "Take it off the Gallery first, then you can delete it." : "Swap it out there first, then you can delete it."
  const done = blocked.deletedCount > 0 ? ` ${blocked.deletedCount === 1 ? "The other photo was" : `The other ${blocked.deletedCount} were`} deleted.` : ""
  const badge = (
    <div style={{ position: "absolute", right: -7, bottom: -7, width: 28, height: 28, borderRadius: 14, backgroundColor: SIGNAL_GREEN, border: "3px solid #161A18", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={FOUND_BLACK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {galleryOnly ? <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></> : <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>}
      </svg>
    </div>
  )
  return (
    <FoundDialog onDismiss={onClose}>
      <DialogThumbs photos={blocked.photos} badge={badge} />
      <p style={dialogTitleStyle}>{title}</p>
      <p style={dialogBodyStyle}>{where}{action}{done}</p>
      {galleryOnly ? (
        <button type="button" onClick={onGalleryRemove} style={dialogPrimaryStyle(SIGNAL_GREEN, FOUND_BLACK)}>
          Remove from Gallery
        </button>
      ) : (
        <a href="/site" style={dialogPrimaryStyle(SIGNAL_GREEN, FOUND_BLACK)}>
          {homeOnly ? "Change Home photo" : "Open Edit My Site"}
        </a>
      )}
      <button type="button" onClick={onClose} style={dialogSecondaryStyle}>Not now</button>
    </FoundDialog>
  )
}

// â”€â”€ Lightroom viewer â”€â”€
function PhotoLightroom({ photos, initialIndex, onClose, onFlag, onGallery, onPlace, destinations, onShare, onRequestDelete, album, onSetCover, onNoteSave, albums, albumLabel, onMove }: {
  photos: Photo[]
  initialIndex: number
  onClose: () => void
  onFlag?: (id: string, field: "for_website" | "for_social", current: boolean) => void
  onGallery?: (photo: Photo) => void
  onPlace?: (photo: Photo) => void
  destinations?: PhotoDestination[] | null
  onShare?: (photo: Photo) => void
  onRequestDelete?: (photo: Photo) => void
  album?: Album | null
  onSetCover?: (photo: Photo) => void
  onNoteSave?: (photo: Photo, note: string) => Promise<void>
  albums?: Album[]
  albumLabel?: { singular: string; plural: string }
  onMove?: (photo: Photo, albumId: string | null) => void
}) {
  const [index, setIndex] = useState(initialIndex)
  const [menuOpen, setMenuOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState("")
  const [savingNote, setSavingNote] = useState(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const photo = photos[Math.min(index, photos.length - 1)]
  const isJobPhoto = album?.album_type === "job"
  const isCover = isJobPhoto && album?.cover_photo_id === photo?.id

  useEffect(() => {
    setEditingNote(false)
    setNoteDraft(photo?.note ?? "")
  }, [photo?.id, photo?.note])

  // Apple's grid behind the viewer keeps the current photo in view, so closing flies it home.
  useEffect(() => {
    if (photo?.id && nativeGridActive()) void revealInNativeGrid(photo.id).catch(() => {})
  }, [photo?.id])

  async function saveNote() {
    if (!photo || !onNoteSave) return
    setSavingNote(true)
    await onNoteSave(photo, noteDraft)
    setSavingNote(false)
    setEditingNote(false)
  }

  // ── Motion, like the iPhone Photos app ──────────────────────────────────
  // Everything follows the finger directly (no waiting on React), then settles
  // with a spring. Opening grows the photo out of its square in the grid;
  // swiping down shrinks it and flies it back into that square.
  const rootRef = useRef<HTMLDivElement | null>(null)
  const backdropRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const currentRef = useRef<HTMLDivElement | null>(null)
  const placeholderRef = useRef<HTMLImageElement | null>(null)
  const [videoBarHost, setVideoBarHost] = useState<HTMLDivElement | null>(null)
  const gesture = useRef<{ x: number; y: number; axis: "x" | "y" | null; lastX: number; lastY: number; lastT: number; vx: number; vy: number; dx: number; dy: number } | null>(null)
  const busy = useRef(false)
  const indexRef = useRef(index)
  indexRef.current = index
  const SLIDE_GAP = 24
  const SPRING = "cubic-bezier(.2,.9,.3,1)"

  const setChrome = (hidden: boolean) => rootRef.current?.classList.toggle("lr-dragging", hidden)
  const setBackdrop = (opacity: number, ms = 0) => {
    const node = backdropRef.current
    if (!node) return
    node.style.transition = ms ? `opacity ${ms}ms ease` : "none"
    node.style.opacity = String(opacity)
  }
  const setTrack = (x: number, ms = 0) => {
    const node = trackRef.current
    if (!node) return
    node.style.transition = ms ? `transform ${ms}ms ${SPRING}` : "none"
    node.style.transform = `translate3d(${x}px,0,0)`
  }
  const setMedia = (tx: number, ty: number, scale: number, ms = 0, clip = "inset(0px)") => {
    const node = currentRef.current
    if (!node) return
    node.style.transition = ms ? `transform ${ms}ms ${SPRING}, clip-path ${ms}ms ${SPRING}` : "none"
    node.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${scale})`
    node.style.clipPath = clip
  }
  // The photo's square in the grid (Apple's native grid in the app, or the web grid).
  const sourceTile = (id: string) => {
    if (nativeGridActive()) {
      const rect = nativeGridRect(id)
      return rect ? { rect, hide: () => void setNativeGridHiddenPhoto(id), show: () => void setNativeGridHiddenPhoto(null) } : null
    }
    const tile = document.querySelector<HTMLElement>(`[data-photo-id="${CSS.escape(id)}"]`)
    if (!tile) return null
    const rect = tile.getBoundingClientRect()
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0
      ? { rect, hide: () => { tile.style.visibility = "hidden" }, show: () => { tile.style.visibility = "" } }
      : null
  }
  // Where the picture sits on screen inside the full-screen view (fitted, centered).
  const fittedRect = () => {
    const box = currentRef.current, img = placeholderRef.current
    if (!box || !img || !img.naturalWidth) return null
    const W = box.clientWidth, H = box.clientHeight
    const k = Math.min(W / img.naturalWidth, H / img.naturalHeight)
    const w = img.naturalWidth * k, h = img.naturalHeight * k
    return { W, H, w, h }
  }
  // The transform (and crop) that makes the full-screen picture sit exactly on its grid square.
  const toTile = (rect: DOMRect) => {
    const fit = fittedRect()
    if (!fit) return null
    const scale = Math.max(rect.width / fit.w, rect.height / fit.h)
    const tx = rect.left + rect.width / 2 - fit.W / 2, ty = rect.top + rect.height / 2 - fit.H / 2
    const localX = (x: number) => (x - fit.W / 2 - tx) / scale + fit.W / 2
    const localY = (y: number) => (y - fit.H / 2 - ty) / scale + fit.H / 2
    const clip = `inset(${localY(rect.top)}px ${fit.W - localX(rect.right)}px ${fit.H - localY(rect.bottom)}px ${localX(rect.left)}px round ${8 / scale}px)`
    return { tx, ty, scale, clip }
  }

  // Open: grow out of the grid square.
  useLayoutEffect(() => {
    const run = () => {
      const source = photo ? sourceTile(photo.id) : null
      const target = source ? toTile(source.rect) : null
      if (!source || !target) { setBackdrop(0); requestAnimationFrame(() => setBackdrop(1, 220)); return }
      busy.current = true
      source.hide()
      setChrome(true)
      setBackdrop(0)
      setMedia(target.tx, target.ty, target.scale, 0, target.clip)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setMedia(0, 0, 1, 380)
        setBackdrop(1, 300)
        setChrome(false)
        setTimeout(() => { source.show(); busy.current = false }, 400)
      }))
    }
    const img = placeholderRef.current
    if (img && !img.complete) {
      setBackdrop(0)
      const timer = setTimeout(run, 120)
      img.addEventListener("load", () => { clearTimeout(timer); run() }, { once: true })
    } else run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // After a swipe lands on the next photo, the strip resets under it in the same frame.
  useLayoutEffect(() => { setTrack(0) }, [index])

  function go(direction: 1 | -1) {
    const next = indexRef.current + direction
    if (busy.current || next < 0 || next >= photos.length) { setTrack(0, 300); return }
    busy.current = true
    const W = rootRef.current?.clientWidth ?? window.innerWidth
    setTrack(-direction * (W + SLIDE_GAP), 320)
    setTimeout(() => { setIndex(next); busy.current = false }, 320)
  }

  function close() {
    if (!photo) { onClose(); return }
    busy.current = true
    setChrome(true)
    const source = sourceTile(photo.id)
    const target = source ? toTile(source.rect) : null
    if (source && target) {
      source.hide()
      setMedia(target.tx, target.ty, target.scale, 380, target.clip)
      setBackdrop(0, 320)
      setTimeout(() => { source.show(); onCloseRef.current() }, 380)
    } else {
      const g = gesture.current
      setMedia(g?.dx ?? 0, window.innerHeight, 0.6, 300)
      setBackdrop(0, 280)
      setTimeout(() => onCloseRef.current(), 300)
    }
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") go(-1)
      else if (e.key === "ArrowRight") go(1)
      else if (e.key === "Escape") close()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  })

  // Deletion happens through the shared confirm dialog; if nothing is left, close.
  useEffect(() => {
    if (photos.length === 0) onCloseRef.current()
  }, [photos.length])

  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1 || menuOpen || moveOpen || editingNote || busy.current) { gesture.current = null; return }
    const t = e.touches[0]
    gesture.current = { x: t.clientX, y: t.clientY, axis: null, lastX: t.clientX, lastY: t.clientY, lastT: performance.now(), vx: 0, vy: 0, dx: 0, dy: 0 }
  }
  function onTouchMove(e: React.TouchEvent) {
    const g = gesture.current
    if (!g || e.touches.length !== 1) return
    const t = e.touches[0]
    const now = performance.now(), dt = Math.max(1, now - g.lastT)
    g.vx = 0.7 * ((t.clientX - g.lastX) / dt) + 0.3 * g.vx
    g.vy = 0.7 * ((t.clientY - g.lastY) / dt) + 0.3 * g.vy
    g.lastX = t.clientX; g.lastY = t.clientY; g.lastT = now
    g.dx = t.clientX - g.x; g.dy = t.clientY - g.y
    if (!g.axis) {
      if (Math.hypot(g.dx, g.dy) < 8) return
      g.axis = Math.abs(g.dx) > Math.abs(g.dy) ? "x" : g.dy > 0 ? "y" : null
      if (!g.axis) { gesture.current = null; return }
      if (g.axis === "y") setChrome(true)
    }
    if (g.axis === "x") {
      const atEdge = (g.dx > 0 && indexRef.current === 0) || (g.dx < 0 && indexRef.current === photos.length - 1)
      setTrack(atEdge ? g.dx * 0.3 : g.dx)
    } else {
      const down = Math.max(0, g.dy)
      const scale = Math.max(0.55, 1 - down / 700)
      setMedia(g.dx, g.dy > 0 ? g.dy : g.dy * 0.3, scale)
      setBackdrop(Math.max(0, 1 - down / 320))
    }
  }
  function onTouchEnd() {
    const g = gesture.current
    gesture.current = null
    if (!g || !g.axis) return
    const W = rootRef.current?.clientWidth ?? window.innerWidth
    if (g.axis === "x") {
      if ((g.dx < -W * 0.22 || g.vx < -0.45) && indexRef.current < photos.length - 1) go(1)
      else if ((g.dx > W * 0.22 || g.vx > 0.45) && indexRef.current > 0) go(-1)
      else setTrack(0, 320)
      return
    }
    if (g.dy > 90 || g.vy > 0.5) { gesture.current = g; close(); return }
    setMedia(0, 0, 1, 340)
    setBackdrop(1, 260)
    setChrome(false)
  }

  async function saveToPhone() {
    setMenuOpen(false)
    if (photo) await savePhotoToPhone(photo)
  }

  if (!photo) return null

  return (
    <div
      ref={rootRef}
      style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", flexDirection: "column", touchAction: "none" }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <style>{`.lr-chrome { transition: opacity .18s ease; } .lr-dragging .lr-chrome { opacity: 0 !important; pointer-events: none; }`}</style>
      <div ref={backdropRef} style={{ position: "absolute", inset: 0, backgroundColor: "#000" }} />
      <div ref={setVideoBarHost} className="lr-chrome" style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 3, pointerEvents: "none" }} />
      {/* Top bar: back, when it was taken, more. Glass, like the iPhone Photos app. */}
      <div className="lr-chrome" style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 102,
        padding: "max(env(safe-area-inset-top, 0px), 16px) 16px 0",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
      }}>
        <button onClick={close} aria-label="Back to photos" style={GLASS_CIRCLE}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        {photo.created_at && (
          <div style={{ ...GLASS_PILL, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.15 }}>
            <span style={{ color: "white", fontSize: 17, fontWeight: 700 }}>{lightroomDay(photo.created_at)}</span>
            <span style={{ color: "rgba(255,255,255,0.78)", fontSize: 14, fontWeight: 500 }}>{lightroomTime(photo.created_at)}</span>
          </div>
        )}
        <button onClick={() => setMenuOpen(open => !open)} aria-label="More" aria-expanded={menuOpen} style={GLASS_CIRCLE}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="white" aria-hidden="true"><circle cx="4.5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19.5" cy="12" r="2.1"/></svg>
        </button>
      </div>

      {menuOpen && (
        <>
          <div onClick={() => setMenuOpen(false)} style={{ position: "absolute", inset: 0, zIndex: 103 }} />
          <div role="menu" style={{
            position: "absolute", zIndex: 104, right: 16, top: "calc(max(env(safe-area-inset-top, 0px), 16px) + 62px)",
            minWidth: 236, borderRadius: 18, overflow: "hidden",
            backgroundColor: "rgba(38,40,39,0.72)", backdropFilter: "blur(28px) saturate(160%)", WebkitBackdropFilter: "blur(28px) saturate(160%)",
            border: "1px solid rgba(255,255,255,0.12)", boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
          }}>
            <LightroomMenuItem label="Save to my iPhone" onClick={saveToPhone} icon={<path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" />} />
            {onMove && albums && albums.length > 0 && (
              <LightroomMenuItem label={`Move to a ${(albumLabel?.singular ?? "Project").toLowerCase()}`} onClick={() => { setMenuOpen(false); setMoveOpen(true) }} icon={<path d="M3 7h6l2 2h10v10H3zM12 13h6m0 0l-2.5-2.5M18 13l-2.5 2.5" />} />
            )}
            {isJobPhoto && onSetCover && !isCover && (
              <LightroomMenuItem label={`Set as ${(albumLabel?.singular ?? "project").toLowerCase()} cover`} onClick={() => { setMenuOpen(false); onSetCover(photo) }} icon={<polygon points="12 3 14.8 8.6 21 9.5 16.5 13.9 17.6 20 12 17.1 6.4 20 7.5 13.9 3 9.5 9.2 8.6 12 3" />} />
            )}
            {onNoteSave && (
              <LightroomMenuItem label={photo.note ? "Edit note" : "Add a note"} onClick={() => { setMenuOpen(false); setEditingNote(true) }} icon={<path d="M4 20h4L19 9l-4-4L4 16v4z" />} />
            )}
          </div>
        </>
      )}

      {moveOpen && onMove && albums && (
        <>
          <div onClick={() => setMoveOpen(false)} style={{ position: "absolute", inset: 0, zIndex: 105, backgroundColor: "rgba(0,0,0,0.45)" }} />
          <div style={{
            position: "absolute", zIndex: 106, left: 0, right: 0, bottom: 0, maxHeight: "60%", overflowY: "auto",
            borderRadius: "22px 22px 0 0", padding: "10px 0 max(env(safe-area-inset-bottom, 0px), 18px)",
            backgroundColor: "rgba(28,30,29,0.92)", backdropFilter: "blur(28px)", WebkitBackdropFilter: "blur(28px)",
            borderTop: "1px solid rgba(255,255,255,0.1)",
          }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.2)", margin: "0 auto 12px" }} />
            <div style={{ padding: "0 20px 8px", color: "white", fontSize: 17, fontWeight: 700 }}>Move to a {(albumLabel?.singular ?? "Project").toLowerCase()}</div>
            {albums.map(item => (
              <button key={item.id} onClick={() => { setMoveOpen(false); onMove(photo, item.id) }} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "14px 20px",
                background: "none", border: "none", borderTop: "1px solid rgba(255,255,255,0.06)", color: "white", fontSize: 16, textAlign: "left", cursor: "pointer",
              }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{albumDisplayName(item)}</span>
                {photo.album_id === item.id && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
              </button>
            ))}
            {photo.album_id && (
              <button onClick={() => { setMoveOpen(false); onMove(photo, null) }} style={{
                display: "block", width: "100%", padding: "14px 20px", background: "none", border: "none", borderTop: "1px solid rgba(255,255,255,0.06)",
                color: "rgba(255,255,255,0.6)", fontSize: 16, textAlign: "left", cursor: "pointer",
              }}>Remove from {(albumLabel?.singular ?? "project").toLowerCase()}</button>
            )}
          </div>
        </>
      )}

      {/* Photos strip: previous, current, next. Follows the finger when swiping. */}
      <div ref={trackRef} style={{ position: "absolute", inset: 0, willChange: "transform" }}>
        {[-1, 0, 1].map(offset => {
          const item = photos[index + offset]
          if (!item) return null
          const video = isVideoMedia(item.url, item.mime_type)
          const still = video ? item.poster_url : (item.thumb_url || item.url)
          const current = offset === 0
          return (
            <div key={item.id} style={{ position: "absolute", top: 0, bottom: 0, width: "100%", left: `calc(${offset * 100}% + ${offset * SLIDE_GAP}px)` }}>
              <div ref={current ? currentRef : undefined} style={{ position: "absolute", inset: 0, transformOrigin: "50% 50%", willChange: current ? "transform" : undefined }}>
                {still && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img ref={current ? placeholderRef : undefined} src={still} alt="" draggable={false}
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none", userSelect: "none" }} />
                )}
                {!video && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt="" draggable={false} decoding="async"
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none", userSelect: "none" }} />
                )}
                {video && current && (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <LightroomVideo key={item.id} src={item.url} poster={item.poster_url} barHost={videoBarHost} raised={Boolean(onNoteSave && (isJobPhoto || editingNote || item.note))} />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {!isVideoMedia(photo.url, photo.mime_type) && index > 0 && (
        <button onClick={() => go(-1)} aria-label="Previous"
          style={{ position: "absolute", zIndex: 1, left: 0, top: "14%", bottom: "28%", width: "24%", background: "none", border: "none", cursor: "pointer" }} />
      )}
      {!isVideoMedia(photo.url, photo.mime_type) && index < photos.length - 1 && (
        <button onClick={() => go(1)} aria-label="Next"
          style={{ position: "absolute", zIndex: 1, right: 0, top: "14%", bottom: "28%", width: "24%", background: "none", border: "none", cursor: "pointer" }} />
      )}

      {/* Bottom action bar */}
      <div className="lr-chrome" style={{
        position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 2,
        background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.55) 55%, transparent 100%)",
        display: "flex", flexDirection: "column", gap: 14,
        padding: `56px 24px max(env(safe-area-inset-bottom, 0px), 36px)`,
      }}>
        {/* Photo note: always on job photos; on other photos once one is added */}
        {onNoteSave && (isJobPhoto || editingNote || photo.note) && (
          editingNote ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <input
                value={noteDraft}
                onChange={e => setNoteDraft(e.target.value)}
                placeholder="Add a note about this photo..."
                autoFocus
                style={{
                  flex: 1, padding: "10px 14px", borderRadius: 100,
                  border: "1px solid rgba(255,255,255,0.18)", backgroundColor: "rgba(255,255,255,0.1)",
                  color: "white", ...TYPE.footnote, outline: "none",
                }}
              />
              <button onClick={saveNote} disabled={savingNote} style={{ border: "none", background: "none", color: SIGNAL_GREEN, ...TYPE.footnote, fontWeight: 700, cursor: "pointer", padding: "6px 4px" }}>
                {savingNote ? "..." : "Save"}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setEditingNote(true)}
              style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "left" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              <span style={{ ...TYPE.footnote, color: photo?.note ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.45)" }}>
                {photo?.note || "Add a note about this photo"}
              </span>
            </button>
          )
        )}

        {(onGallery || onFlag || onSetCover || onPlace || onShare || onRequestDelete) && (
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-around" }}>
        {/* Gallery - public photo gallery */}
        {onGallery && (
        <button onClick={() => onGallery(photo)} style={{
          display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
          background: "none", border: "none", cursor: "pointer", padding: 0,
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            backgroundColor: (photo.in_gallery || (photo.for_website && !photo.website_section)) ? "rgba(50,208,116,0.2)" : "rgba(255,255,255,0.1)",
            border: `2px solid ${(photo.in_gallery || (photo.for_website && !photo.website_section)) ? "rgba(50,208,116,0.5)" : "rgba(255,255,255,0.14)"}`,
            backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.18s ease",
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24"
              fill="none"
              stroke={(photo.in_gallery || (photo.for_website && !photo.website_section)) ? SIGNAL_GREEN : "rgba(255,255,255,0.75)"}
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
            </svg>
          </div>
          <span style={{ fontSize: "0.6875rem", fontWeight: 600, color: (photo.in_gallery || (photo.for_website && !photo.website_section)) ? SIGNAL_GREEN : "rgba(255,255,255,0.5)", letterSpacing: "0.02em" }}>
            {(photo.in_gallery || (photo.for_website && !photo.website_section)) ? "In Gallery" : "Gallery"}
          </span>
        </button>
        )}

        {/* Heart - private favorite */}
        {onFlag && (
        <button onClick={() => onFlag(photo.id, "for_social", photo.for_social)} style={{
          display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
          background: "none", border: "none", cursor: "pointer", padding: 0,
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            backgroundColor: photo.for_social ? "rgba(255,75,139,0.28)" : "rgba(255,255,255,0.1)",
            border: `2px solid ${photo.for_social ? "rgba(255,75,139,0.55)" : "rgba(255,255,255,0.14)"}`,
            backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.18s ease",
          }}>
            <svg width="25" height="25" viewBox="0 0 24 24"
              fill={photo.for_social ? "#FF4B8B" : "none"}
              stroke={photo.for_social ? "#FF4B8B" : "rgba(255,255,255,0.75)"}
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
            </svg>
          </div>
          <span style={{ fontSize: "0.6875rem", fontWeight: 600, color: photo.for_social ? "#FF4B8B" : "rgba(255,255,255,0.5)", letterSpacing: "0.02em" }}>Favorite</span>
        </button>
        )}

        {/* Cover photo - job photos only, replaces Add to Site in this context */}
        {isJobPhoto && onSetCover && (
          <button onClick={() => onSetCover(photo)} disabled={isCover} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
            background: "none", border: "none", cursor: isCover ? "default" : "pointer", padding: 0,
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: "50%",
              backgroundColor: isCover ? "rgba(50,208,116,0.2)" : "rgba(255,255,255,0.1)",
              border: `2px solid ${isCover ? "rgba(50,208,116,0.5)" : "rgba(255,255,255,0.14)"}`,
              backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill={isCover ? SIGNAL_GREEN : "none"} stroke={isCover ? SIGNAL_GREEN : "rgba(255,255,255,0.75)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </div>
            <span style={{ fontSize: "0.6875rem", fontWeight: 600, color: isCover ? SIGNAL_GREEN : "rgba(255,255,255,0.5)", letterSpacing: "0.02em" }}>
              {isCover ? "Cover Photo" : "Set as Cover"}
            </span>
          </button>
        )}

        {/* Add to Site */}
        {!isJobPhoto && onPlace && (() => {
          const active = Boolean(photo.website_section && photo.website_section !== "announcement")
          const activeColor = active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.75)"
          const label = active ? `On ${photoSitePlacementLabel(photo, destinations) ?? "page"}` : "Use on Page"
          return (
            <button onClick={() => onPlace(photo)} style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
              background: "none", border: "none", cursor: "pointer", padding: 0,
            }}>
              <div style={{
                width: 64, height: 64, borderRadius: "50%",
                backgroundColor: active ? "rgba(0,0,0,0.48)" : "rgba(255,255,255,0.1)",
                border: `2px solid ${active ? "rgba(50,208,116,0.5)" : "rgba(255,255,255,0.14)"}`,
                backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.18s ease",
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={activeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="9" width="7" height="6" rx="1" fill={activeColor} stroke="none"/>
                </svg>
              </div>
              <span style={{ maxWidth: 86, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.6875rem", fontWeight: 700, color: active ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.5)", letterSpacing: "0.02em" }}>{label}</span>
            </button>
          )
        })()}

        {/* Share */}
        {onShare && (
          <button onClick={() => onShare(photo)} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
            background: "none", border: "none", cursor: "pointer", padding: 0,
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: "50%",
              backgroundColor: "rgba(255,255,255,0.1)",
              border: "2px solid rgba(255,255,255,0.14)",
              backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
              </svg>
            </div>
            <span style={{ fontSize: "0.6875rem", fontWeight: 600, color: "rgba(255,255,255,0.5)", letterSpacing: "0.02em" }}>Share</span>
          </button>
        )}

        {/* Trash — Delete */}
        {onRequestDelete && (
        <button onClick={() => onRequestDelete(photo)} style={{
          display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
          background: "none", border: "none", cursor: "pointer", padding: 0,
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            backgroundColor: "rgba(255,70,70,0.1)",
            border: "2px solid rgba(255,70,70,0.22)",
            backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,100,100,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          </div>
          <span style={{ fontSize: "0.6875rem", fontWeight: 600, color: "rgba(255,100,100,0.75)", letterSpacing: "0.02em" }}>Delete</span>
        </button>
        )}
        </div>
        )}
      </div>
    </div>
  )
}

const GLASS_CIRCLE: React.CSSProperties = {
  width: 52, height: 52, borderRadius: "50%", flexShrink: 0, border: "1px solid rgba(255,255,255,0.16)", cursor: "pointer", padding: 0,
  backgroundColor: "rgba(40,42,41,0.42)", backdropFilter: "blur(20px) saturate(160%)", WebkitBackdropFilter: "blur(20px) saturate(160%)",
  display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 18px rgba(0,0,0,0.25)",
}
const GLASS_PILL: React.CSSProperties = {
  padding: "7px 22px", minHeight: 52, boxSizing: "border-box", justifyContent: "center", borderRadius: 999, border: "1px solid rgba(255,255,255,0.16)",
  backgroundColor: "rgba(40,42,41,0.42)", backdropFilter: "blur(20px) saturate(160%)", WebkitBackdropFilter: "blur(20px) saturate(160%)",
  boxShadow: "0 4px 18px rgba(0,0,0,0.25)",
}

/** Saves the original to the phone through the iPhone share sheet (Save Image / Save Video). */
async function savePhotoToPhone(photo: Photo) {
  try {
    const res = await fetch(photo.url)
    const blob = await res.blob()
    const ext = isVideoMedia(photo.url, photo.mime_type) ? (photo.url.split(".").pop()?.split("?")[0] || "mov") : "jpg"
    const file = new File([blob], `found-${photo.id.slice(0, 8)}.${ext}`, { type: blob.type || (ext === "jpg" ? "image/jpeg" : "video/quicktime") })
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return }
    const link = document.createElement("a")
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  } catch { /* Share sheet closed or not available. */ }
}

// ── Full-screen pages opened from Apple's full-screen photo (no slide-ups, Dec 11) ──
function PhotoNotePage({ photo, onSave, onClose }: {
  photo: Photo
  onSave: (photo: Photo, note: string) => Promise<void>
  onClose: () => void
}) {
  const [text, setText] = useState(photo.note ?? "")
  const [saving, setSaving] = useState(false)
  return (
    <div role="dialog" aria-modal="true" aria-label="Photo note" style={{ position: "fixed", inset: 0, zIndex: 120, backgroundColor: "#0B0F0D", display: "flex", flexDirection: "column" }}>
      <FullScreenHeader title={photo.note ? "Edit Note" : "Add a Note"} onBack={onClose} />
      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "20px 16px calc(env(safe-area-inset-bottom, 0px) + 32px)" } as React.CSSProperties}>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          autoFocus
          rows={6}
          placeholder="Add a note about this photo..."
          style={{
            width: "100%", boxSizing: "border-box", padding: "14px 16px", borderRadius: 16,
            border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.06)",
            color: "white", fontSize: 17, lineHeight: 1.45, outline: "none", resize: "none", fontFamily: "inherit",
          }}
        />
        <button
          onClick={async () => { setSaving(true); await onSave(photo, text); setSaving(false); onClose() }}
          disabled={saving}
          style={{
            marginTop: 16, width: "100%", padding: "15px 0", borderRadius: 14, border: "none",
            backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 16, fontWeight: 800,
            cursor: saving ? "default" : "pointer", opacity: saving ? 0.7 : 1,
          }}
        >
          {saving ? "Saving..." : "Save note"}
        </button>
      </div>
    </div>
  )
}

function MovePhotoPage({ photo, albums, albumLabel, onMove, onClose }: {
  photo: Photo
  albums: Album[]
  albumLabel: { singular: string; plural: string }
  onMove: (photo: Photo, albumId: string | null) => void
  onClose: () => void
}) {
  const word = albumLabel.singular.toLowerCase()
  const row: React.CSSProperties = {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%",
    padding: "16px 20px", background: "none", border: "none", borderBottom: "1px solid rgba(255,255,255,0.07)",
    color: "white", fontSize: 17, textAlign: "left", cursor: "pointer",
  }
  return (
    <div role="dialog" aria-modal="true" aria-label={`Move to a ${word}`} style={{ position: "fixed", inset: 0, zIndex: 120, backgroundColor: "#0B0F0D", display: "flex", flexDirection: "column" }}>
      <FullScreenHeader title={`Move to a ${albumLabel.singular}`} onBack={onClose} />
      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "8px 0 calc(env(safe-area-inset-bottom, 0px) + 32px)" } as React.CSSProperties}>
        {albums.map(item => (
          <button key={item.id} onClick={() => { onMove(photo, item.id); onClose() }} style={row}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{albumDisplayName(item)}</span>
            {photo.album_id === item.id && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            )}
          </button>
        ))}
        {photo.album_id && (
          <button onClick={() => { onMove(photo, null); onClose() }} style={{ ...row, color: "rgba(255,255,255,0.6)" }}>
            Remove from {word}
          </button>
        )}
      </div>
    </div>
  )
}

function lightroomDay(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return "Today"
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday"
  return date.toLocaleDateString(undefined, { month: "long", day: "numeric", ...(date.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}) })
}
function lightroomTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
}

function LightroomMenuItem({ label, onClick, icon }: { label: string; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button role="menuitem" onClick={onClick} style={{
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, width: "100%",
      padding: "13px 16px", background: "none", border: "none", borderBottom: "1px solid rgba(255,255,255,0.08)",
      color: "white", fontSize: 16, fontWeight: 500, textAlign: "left", cursor: "pointer",
    }}>
      <span>{label}</span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
    </button>
  )
}

// Video in the full-screen view: Found's own glass player bar (play/pause, a timeline you
// can drag, mute) just above the action buttons, like the iPhone Photos app.
function LightroomVideo({ src, poster, raised, barHost }: { src: string; poster?: string | null; raised?: boolean; barHost?: HTMLElement | null }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const scrubbing = useRef(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = true
    void video.play().catch(() => setPlaying(false))
  }, [src])

  function toggle() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play().catch(() => {}); else video.pause()
  }
  function seekFrom(clientX: number) {
    const video = videoRef.current, track = trackRef.current
    if (!video || !track || !duration) return
    const rect = track.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    video.currentTime = ratio * duration
    setTime(video.currentTime)
  }
  const format = (value: number) => {
    const total = Math.max(0, Math.floor(value))
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
  }
  const progress = duration ? Math.min(1, time / duration) : 0

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        poster={poster ?? undefined}
        playsInline
        preload="auto"
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={e => { if (!scrubbing.current) setTime(e.currentTarget.currentTime) }}
        onVolumeChange={e => setMuted(e.currentTarget.muted)}
        style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", userSelect: "none" }}
      />
      {barHost ? createPortal(
      <div
        onTouchStart={e => e.stopPropagation()}
        onTouchEnd={e => e.stopPropagation()}
        style={{ pointerEvents: "auto",
          ...GLASS_PILL, position: "absolute", left: 16, right: 16, zIndex: 3,
          bottom: `calc(max(env(safe-area-inset-bottom, 0px), 36px) + ${raised ? 150 : 112}px)`,
          padding: "8px 14px", display: "flex", alignItems: "center", gap: 12,
        }}>
        <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} style={{ width: 32, height: 32, border: "none", background: "none", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {playing
            ? <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
            : <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M7 4.5v15l12.5-7.5z"/></svg>}
        </button>
        <span style={{ color: "rgba(255,255,255,0.75)", fontSize: 12, fontVariantNumeric: "tabular-nums", minWidth: 32 }}>{format(time)}</span>
        <div
          ref={trackRef}
          onPointerDown={e => { scrubbing.current = true; e.currentTarget.setPointerCapture(e.pointerId); seekFrom(e.clientX) }}
          onPointerMove={e => { if (scrubbing.current) seekFrom(e.clientX) }}
          onPointerUp={() => { scrubbing.current = false }}
          onPointerCancel={() => { scrubbing.current = false }}
          style={{ flex: 1, height: 28, display: "flex", alignItems: "center", cursor: "pointer", touchAction: "none" }}
        >
          <div style={{ position: "relative", width: "100%", height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.25)" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${progress * 100}%`, borderRadius: 3, backgroundColor: SIGNAL_GREEN }} />
            <div style={{ position: "absolute", top: "50%", left: `${progress * 100}%`, width: 14, height: 14, marginLeft: -7, marginTop: -7, borderRadius: "50%", backgroundColor: "white", boxShadow: "0 1px 4px rgba(0,0,0,0.4)" }} />
          </div>
        </div>
        <span style={{ color: "rgba(255,255,255,0.75)", fontSize: 12, fontVariantNumeric: "tabular-nums", minWidth: 32, textAlign: "right" }}>{format(duration)}</span>
        <button onClick={() => { const video = videoRef.current; if (video) video.muted = !video.muted }} aria-label={muted ? "Turn sound on" : "Mute"} style={{ width: 32, height: 32, border: "none", background: "none", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5L6 9H2v6h4l5 4V5z" fill="white" />
            {muted ? <><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></> : <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>}
          </svg>
        </button>
      </div>,
        barHost) : null}
    </>
  )
}

// â”€â”€ Date-grouped photo grid â”€â”€
function DateGroupedGrid({
  photos, onView, onFlag, onGallery, onPlace, destinations, onShare, onRequestDelete, selectMode, selectedIds, onToggleSelect, emptyTitle, emptySub, emptyIcon, onAdd, showAddCta, gridColumns = "1fr 1fr", cardVariant = "library", groupByDate = true
}: {
  photos: Photo[]
  onView: (photo: Photo) => void
  onFlag?: (id: string, field: "for_website" | "for_social", current: boolean) => void
  onGallery?: (photo: Photo) => void
  onPlace?: (photo: Photo) => void
  destinations?: PhotoDestination[] | null
  onShare?: (photo: Photo) => void
  onRequestDelete?: (photo: Photo) => void
  selectMode?: boolean
  selectedIds?: Set<string>
  onToggleSelect?: (id: string) => void
  emptyTitle: string
  emptySub: string
  emptyIcon?: React.ReactNode
  onAdd?: () => void
  showAddCta?: boolean
  gridColumns?: string
  cardVariant?: "library" | "job"
  // A Job is a bounded project record, not a rolling chronological stream -
  // "This week" headers borrow personal-photo-library framing that doesn't
  // fit there. Team-approved 2026-08-10: flat grid inside a Job, date
  // grouping stays for the general Photos/Gallery views.
  groupByDate?: boolean
}) {
  const columns = usePhotoGridColumns()
  const pinchRef = usePinchToResizeGrid<HTMLDivElement>()
  // The size lives in a CSS variable on the outer element so a pinch can change it instantly.
  const sizeVar = { "--photo-cols": columns } as React.CSSProperties
  const tileGrid = { display: "grid", gridTemplateColumns: "repeat(var(--photo-cols, 3), minmax(0, 1fr))", gap: 2 } as const
  // Small previews (about 14 KB each) for the first few hundred photos load right away, so
  // pinching to a bigger size never shows empty squares while pictures arrive.
  const eagerIds = new Set(photos.slice(0, 300).map(photo => photo.id))
  if (photos.length === 0) {
    return (
      <div style={{ paddingTop: 60, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          {emptyIcon ?? (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>
            </svg>
          )}
        </div>
        <p style={{ margin: "0 0 10px", fontSize: "1.375rem", fontWeight: 300, color: "white", letterSpacing: "-0.03em" }}>{emptyTitle}</p>
        <p style={{ margin: "0 0 32px", ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.7 }}>{emptySub}</p>
        {showAddCta && onAdd && (
          <button onClick={onAdd} style={{
            padding: "14px 32px", borderRadius: 100,
            backgroundColor: SIGNAL_GREEN, border: "none",
            color: FOUND_BLACK, fontSize: 14, fontWeight: 700, cursor: "pointer",
            boxShadow: `0 4px 20px ${SIGNAL_GREEN}44`,
          }}>Add a Photo</button>
        )}
      </div>
    )
  }

  if (!groupByDate) {
    return (
      <div ref={pinchRef} style={{ ...tileGrid, ...sizeVar }}>
        {photos.map(photo => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            onView={onView}
            onFlag={onFlag}
            onGallery={onGallery}
            onPlace={onPlace}
            destinations={destinations}
            onShare={onShare}
            onRequestDelete={onRequestDelete}
            selectMode={selectMode}
            selected={selectedIds?.has(photo.id)}
            onToggleSelect={onToggleSelect}
            variant={cardVariant}
            eager={eagerIds.has(photo.id)}
          />
        ))}
      </div>
    )
  }

  const groups = groupPhotosByDate(photos)

  return (
    <div ref={pinchRef} style={{ display: "flex", flexDirection: "column", gap: 18, ...sizeVar }}>
      {groups.map(group => (
        <div key={group.label}>
          <div style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginBottom: 10 }}>
            {group.label}
          </div>
          <div style={tileGrid}>
            {group.photos.map(photo => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                onView={onView}
                onFlag={onFlag}
                onGallery={onGallery}
                onPlace={onPlace}
                destinations={destinations}
                onShare={onShare}
                onRequestDelete={onRequestDelete}
                selectMode={selectMode}
                selected={selectedIds?.has(photo.id)}
                onToggleSelect={onToggleSelect}
                variant={cardVariant}
                eager={eagerIds.has(photo.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Albums tab
// â”€â”€ Album title editor (inside album detail header) â”€â”€
function AlbumTitleEditor({ album, usesJobs, onRename, initialEditing = false, onDone }: { album: Album; usesJobs?: boolean; onRename: (a: Album, name: string) => void; initialEditing?: boolean; onDone?: () => void }) {
  const [editing, setEditingState] = useState(initialEditing)
  const setEditing = (value: boolean) => { setEditingState(value); if (!value) onDone?.() }
  const displayName = albumDisplayName(album, usesJobs)
  const [name, setName] = useState(displayName)

  useEffect(() => { setName(albumDisplayName(album, usesJobs)) }, [album.name, album.album_type, usesJobs])

  function save() {
    onRename(album, name)
    setEditing(false)
  }

  if (editing) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false) }}
          style={{
            background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.18)",
            borderRadius: 14, padding: "12px 14px", color: "white",
            fontSize: "1.75rem", fontWeight: 500, letterSpacing: "-0.03em",
            outline: "none", width: "100%",
          }}
        />
        <div style={{ display: "flex", gap: 18, justifyContent: "flex-end", alignItems: "center" }}>
          <button onClick={() => setEditing(false)} style={{ border: "none", background: "none", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.caption, cursor: "pointer", padding: 0 }}>Cancel</button>
          <button onClick={save} style={{ border: "none", background: "none", color: SIGNAL_GREEN, ...TYPE.caption, cursor: "pointer", padding: 0 }}>Save</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 }}>
      <h1 style={{ margin: 0, ...TYPE.largeTitle, color: "white", lineHeight: 1.02, overflowWrap: "anywhere" }}>{displayName}</h1>
      <button onClick={() => setEditing(true)} style={{ border: "none", background: "none", padding: "4px", cursor: "pointer", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, display: "flex", alignItems: "center", flexShrink: 0, marginTop: 2 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>
    </div>
  )
}

function JobDetailsEditor({
  album,
  word = "Job",
  onSave,
  initialEditing = false,
  onDone,
}: {
  album: Album
  word?: string
  onSave: (album: Album, details: Partial<Pick<Album, "customer_name" | "customer_phone" | "customer_email" | "service_address" | "show_address_public">>) => Promise<void>
  initialEditing?: boolean
  onDone?: () => void
}) {
  const [editing, setEditingState] = useState(initialEditing)
  const setEditing = (value: boolean) => { setEditingState(value); if (!value) onDone?.() }
  const [saving, setSaving] = useState(false)
  const [customerName, setCustomerName] = useState(album.customer_name ?? "")
  const [address, setAddress] = useState(normalizeAddressText(album.service_address))
  const [phone, setPhone] = useState(album.customer_phone ?? "")
  const [email, setEmail] = useState(album.customer_email ?? "")
  const [showAddressPublic, setShowAddressPublic] = useState(Boolean(album.show_address_public))
  const hasDetails = Boolean(album.customer_name || album.service_address || album.customer_phone || album.customer_email)

  useEffect(() => {
    setCustomerName(album.customer_name ?? "")
    setAddress(normalizeAddressText(album.service_address))
    setPhone(album.customer_phone ?? "")
    setEmail(album.customer_email ?? "")
    setShowAddressPublic(Boolean(album.show_address_public))
    setEditingState(initialEditing)
  }, [initialEditing, album.id, album.customer_name, album.service_address, album.customer_phone, album.customer_email, album.show_address_public])

  async function save() {
    setSaving(true)
    await onSave(album, {
      customer_name: customerName,
      service_address: normalizeAddressText(address),
      customer_phone: phone,
      customer_email: email,
      show_address_public: showAddressPublic,
    })
    setSaving(false)
    setEditing(false)
  }

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.06)",
    color: "white",
    ...TYPE.subhead,
    outline: "none",
    boxSizing: "border-box",
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        style={{
          marginTop: 10,
          padding: "10px 12px",
          borderRadius: 13,
          border: `1px solid ${hasDetails ? "rgba(255,255,255,0.1)" : `${SIGNAL_GREEN}33`}`,
          backgroundColor: hasDetails ? "rgba(255,255,255,0.04)" : `${SIGNAL_GREEN}10`,
          color: hasDetails ? `rgba(255,255,255,${TEXT_OPACITY.secondary})` : SIGNAL_GREEN,
          ...TYPE.footnote,
          fontWeight: 700,
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        {hasDetails ? "Edit customer details" : "Add customer or address"}
      </button>
    )
  }

  return (
    <div style={{ marginTop: 12, padding: 14, borderRadius: 18, border: `1px solid ${SIGNAL_GREEN}22`, backgroundColor: "rgba(255,255,255,0.045)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ ...TYPE.footnote, fontWeight: 700, color: SIGNAL_GREEN }}>Customer details</div>
      <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Customer name" style={fieldStyle} />
      <input value={address} onChange={e => setAddress(e.target.value)} onBlur={() => setAddress(normalizeAddressText(address))} placeholder={`${word} address`} style={fieldStyle} />
      <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={showAddressPublic}
          onChange={e => setShowAddressPublic(e.target.checked)}
          style={{ marginTop: 3 }}
        />
        <span style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          Show this address on the shared {word.toLowerCase()} link (off by default — the customer's name still shows either way)
        </span>
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" style={fieldStyle} />
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" style={fieldStyle} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 18, paddingTop: 2 }}>
        <button onClick={() => setEditing(false)} disabled={saving} style={{ border: "none", background: "none", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.caption, cursor: "pointer", padding: 0 }}>Cancel</button>
        <button onClick={save} disabled={saving} style={{ border: "none", background: "none", color: SIGNAL_GREEN, ...TYPE.caption, cursor: "pointer", padding: 0 }}>
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  )
}

function JobNotesEditor({
  album,
  onSave,
  industry,
  subIndustry,
  albumSingular,
  variant = "card",
}: {
  album: Album
  onSave: (album: Album, details: Partial<Pick<Album, "notes" | "notes_overview" | "notes_materials" | "notes_measurements" | "notes_labor" | "notes_follow_up">>) => Promise<void>
  industry: string | null
  subIndustry: string | null
  albumSingular: string
  variant?: "card" | "row"
}) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const copy = workNotesCopyFor(industry, subIndustry, albumSingular)
  const [fields, setFields] = useState<Record<WorkNoteKey, string>>(() => ({
    notes_overview: album.notes_overview ?? album.notes ?? "",
    notes_materials: album.notes_materials ?? "",
    notes_measurements: album.notes_measurements ?? "",
    notes_labor: album.notes_labor ?? "",
    notes_follow_up: album.notes_follow_up ?? "",
  }))

  const currentFields: Record<WorkNoteKey, string> = {
    notes_overview: album.notes_overview ?? album.notes ?? "",
    notes_materials: album.notes_materials ?? "",
    notes_measurements: album.notes_measurements ?? "",
    notes_labor: album.notes_labor ?? "",
    notes_follow_up: album.notes_follow_up ?? "",
  }

  const filledSections = copy.sections
    .map(section => ({ ...section, value: currentFields[section.key]?.trim() ?? "" }))
    .filter(section => section.value)
  const hasStructuredNotes = filledSections.length > 0

  useEffect(() => {
    setFields({
      notes_overview: album.notes_overview ?? album.notes ?? "",
      notes_materials: album.notes_materials ?? "",
      notes_measurements: album.notes_measurements ?? "",
      notes_labor: album.notes_labor ?? "",
      notes_follow_up: album.notes_follow_up ?? "",
    })
    setEditing(false)
  }, [album.id, album.notes, album.notes_overview, album.notes_materials, album.notes_measurements, album.notes_labor, album.notes_follow_up])

  function updateField(key: WorkNoteKey, value: string) {
    setFields(prev => ({ ...prev, [key]: value }))
  }

  function summaryFromFields(values: Record<WorkNoteKey, string>) {
    const lines = copy.sections
      .map(section => {
        const value = values[section.key]?.trim()
        return value ? `${section.label}: ${value}` : null
      })
      .filter(Boolean)
    return lines.join("\n\n")
  }

  async function save() {
    setSaving(true)
    await onSave(album, {
      notes: summaryFromFields(fields),
      notes_overview: fields.notes_overview,
      notes_materials: fields.notes_materials,
      notes_measurements: fields.notes_measurements,
      notes_labor: fields.notes_labor,
      notes_follow_up: fields.notes_follow_up,
    })
    setSaving(false)
    setEditing(false)
  }

  if (!editing && variant === "row") {
    const preview = filledSections[0]?.value.replace(/\s+/g, " ") ?? ""
    return <SettingsRow label="Notes" value={preview || "Add"} onClick={() => setEditing(true)} />
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        style={{
          marginTop: 10,
          padding: hasStructuredNotes ? "12px 14px" : "13px 14px",
          borderRadius: 14,
          border: hasStructuredNotes ? "1px solid rgba(255,255,255,0.06)" : `1px solid ${SIGNAL_GREEN}22`,
          backgroundColor: hasStructuredNotes ? "rgba(255,255,255,0.025)" : `${SIGNAL_GREEN}08`,
          color: "white",
          textAlign: "left",
          cursor: "pointer",
          display: "flex",
          flexDirection: "column",
          gap: hasStructuredNotes ? 8 : 8,
        }}
      >
        <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span style={{ ...TYPE.caption, color: hasStructuredNotes ? `rgba(255,255,255,${TEXT_OPACITY.tertiary})` : SIGNAL_GREEN }}>
            {copy.label.toUpperCase()}
          </span>
          <span style={{ ...TYPE.caption, color: SIGNAL_GREEN }}>
            {hasStructuredNotes ? "EDIT" : "ADD"}
          </span>
        </span>
        {hasStructuredNotes ? (
          <span style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filledSections.slice(0, 3).map(section => (
              <span key={section.key} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {filledSections.length > 1 && (
                  <span style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{section.label.toUpperCase()}</span>
                )}
                <span style={{ ...TYPE.subhead, color: "white", whiteSpace: "pre-wrap", lineHeight: 1.45 }}>{section.value}</span>
              </span>
            ))}
            {filledSections.length > 3 && (
              <span style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                +{filledSections.length - 3} more section{filledSections.length - 3 === 1 ? "" : "s"}
              </span>
            )}
          </span>
        ) : (
          <span style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.45 }}>
            {copy.helper}
          </span>
        )}
      </button>
    )
  }

  // Full Notes page (D2, approved Dec 12): no slide-up. Back saves anything
  // changed, so notes are never lost by tapping back.
  const dirty = copy.sections.some(section => (fields[section.key] ?? "") !== (currentFields[section.key] ?? ""))
  async function goBack() {
    if (saving) return
    if (dirty) await save()
    else setEditing(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notes"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 130,
        backgroundColor: "#0B0F0D",
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: "contain",
        display: "flex",
        flexDirection: "column",
      } as React.CSSProperties}
    >
      <InnerPageBar title="Notes" subtitle={album.name} onBack={goBack} />
      <div style={{ flex: 1, width: "100%", maxWidth: 620, margin: "0 auto", padding: "16px 20px 0", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
        <p style={{ margin: "0 0 16px", ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.45 }}>
          Jot down what you see. It fills in your estimate later.
        </p>
        <div style={{ borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.035)", overflow: "hidden" }}>
          {copy.sections.map((section, index) => (
            <label key={section.key} style={{ display: "flex", flexDirection: "column", gap: 4, padding: "14px 16px", borderTop: index === 0 ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
              <span style={{ ...TYPE.footnote, fontWeight: 700, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
                {section.label}
              </span>
              <textarea
                value={fields[section.key]}
                onChange={e => updateField(section.key, e.target.value)}
                placeholder={section.placeholder}
                rows={index === 0 ? 4 : 3}
                style={{
                  width: "100%",
                  border: "none",
                  background: "transparent",
                  color: "white",
                  ...TYPE.body,
                  lineHeight: 1.45,
                  outline: "none",
                  resize: "none",
                  padding: 0,
                  fontFamily: "inherit",
                  boxSizing: "border-box",
                }}
              />
            </label>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 24 }} />
        <InnerPageAction label={saving ? "Saving..." : "Save notes"} onClick={save} disabled={saving} />
      </div>
    </div>
  )
}

// ── Projects (Jobs, Events, Shoots...) ──
// Approved redesign (Shawn, Dec 12, mockup C1-C4): one obvious next step per
// project, settings-style rows, nothing technical. The word comes from the
// industry; the workflow is the same for every business.

type ProjectStep = {
  label: string
  hint: string
  action: "photos" | "create" | "open" | "share"
  estimateId?: string
  done?: boolean
}

function estimateStatusWord(estimate: JobEstimate): string {
  if (estimate.payment_status === "paid") return "Paid"
  switch (estimate.status) {
    case "draft": return "Estimate started"
    case "sent": return "Estimate sent"
    case "viewed": return "Estimate viewed"
    case "accepted": return "Accepted"
    case "declined": return "Declined"
    case "expired": return "Expired"
    default: return "Estimate"
  }
}

function projectStepFor(photoCount: number, estimate: JobEstimate | undefined, estimatesAccess: boolean): ProjectStep {
  if (!estimatesAccess) {
    // No estimate tool on this plan: photos, then share with the customer.
    if (photoCount === 0) return { label: "Take photos", hint: "Step 1 of 2 · then share with your customer", action: "photos" }
    return { label: "Share with customer", hint: "Step 2 of 2 · photos done", action: "share" }
  }
  if (estimate) {
    if (estimate.status === "draft") {
      return { label: "Finish & send estimate", hint: "Step 3 of 3 · send it to your customer", action: "open", estimateId: estimate.id }
    }
    return { label: "View estimate", hint: estimateStatusWord(estimate), action: "open", estimateId: estimate.id, done: true }
  }
  if (photoCount === 0) return { label: "Take photos", hint: "Step 1 of 3 · then estimate, then send", action: "photos" }
  return { label: "Create estimate", hint: "Step 2 of 3 · photos done", action: "create" }
}

function CameraGlyph({ size = 20, color = "currentColor", strokeWidth = 2 }: { size?: number; color?: string; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>
    </svg>
  )
}

function ChevronRight({ color = "rgba(255,255,255,0.3)" }: { color?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  )
}

function ProjectThumb({ url, size }: { url: string | null; size: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size > 60 ? 12 : 10, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {url ? (
        isVideoMedia(url) ? <VideoPreviewTile src={url} /> : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )
      ) : (
        <CameraGlyph size={20} color="rgba(255,255,255,0.3)" strokeWidth={1.6} />
      )}
    </div>
  )
}

const settingsGroupStyle: React.CSSProperties = {
  borderRadius: 16,
  backgroundColor: "rgba(255,255,255,0.045)",
  border: "1px solid rgba(255,255,255,0.08)",
  overflow: "hidden",
}

function SettingsRow({ label, value, onClick, valueColor, trailing }: {
  label: string
  value?: string
  onClick?: () => void
  valueColor?: string
  trailing?: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: "100%", minHeight: 52, padding: "13px 16px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        border: "none", borderBottom: "1px solid rgba(255,255,255,0.07)",
        backgroundColor: "transparent", color: "white", textAlign: "left",
        cursor: onClick ? "pointer" : "default", fontFamily: "inherit",
      }}
    >
      <span style={{ ...TYPE.body, flexShrink: 0 }}>{label}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        {value && (
          <span style={{ ...TYPE.subhead, color: valueColor ?? `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {value}
          </span>
        )}
        {trailing ?? (onClick ? <ChevronRight /> : null)}
      </span>
    </button>
  )
}

function ProjectsTab({
  albums, photos, estimates, estimatesAccess, albumLabel, usesJobs,
  onShowNew, onOpen, readOnly = false,
}: {
  albums: Album[]
  photos: Photo[]
  estimates: JobEstimate[]
  estimatesAccess: boolean
  albumLabel: { singular: string; plural: string; create: string }
  usesJobs: boolean
  onShowNew: () => void
  onOpen: (a: Album) => void
  readOnly?: boolean
}) {
  const stats = new Map<string, { count: number; latestAt: number; thumb: string | null }>()
  for (const photo of photos) {
    if (!photo.album_id) continue
    const entry = stats.get(photo.album_id) ?? { count: 0, latestAt: 0, thumb: null }
    entry.count += 1
    const at = new Date(photo.created_at).getTime()
    if (at > entry.latestAt) { entry.latestAt = at; entry.thumb = photo.url }
    stats.set(photo.album_id, entry)
  }
  const statFor = (album: Album) => stats.get(album.id) ?? { count: 0, latestAt: 0, thumb: null }
  const coverFor = (album: Album) => album.cover_url ?? statFor(album).thumb
  const estimateFor = (album: Album) => estimates.find(e => e.job_id === album.id)
  const lastActivity = (album: Album) => Math.max(new Date(album.created_at).getTime() || 0, statFor(album).latestAt)

  // "Pick up where you left off": the project worked on most recently in the
  // last 14 days (new photos, or newly created).
  const since = Date.now() - 14 * 86400000
  const pickUp = albums.length > 0
    ? albums.reduce<Album | null>((best, album) => {
        if (lastActivity(album) < since) return best
        return !best || lastActivity(album) > lastActivity(best) ? album : best
      }, null)
    : null
  const others = albums.filter(album => album.id !== pickUp?.id)
  const word = albumLabel.singular.toLowerCase()

  function statusLine(album: Album) {
    const count = statFor(album).count
    const estimate = estimateFor(album)
    const photosText = count === 0 ? "No photos yet" : `${count} photo${count !== 1 ? "s" : ""}`
    return estimate ? `${photosText} · ${estimateStatusWord(estimate)}` : photosText
  }

  function whoLine(album: Album) {
    return album.customer_name || normalizeAddressText(album.service_address) || ""
  }

  const sectionLabel: React.CSSProperties = { margin: "22px 4px 8px", ...TYPE.subhead, fontWeight: 600, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }

  return (
    <div style={{ display: "flex", flexDirection: "column", paddingTop: 4 }}>
      {!readOnly && (
        <button onClick={onShowNew} style={{
          width: "100%", minHeight: 54, borderRadius: 16,
          border: "none", backgroundColor: SIGNAL_GREEN,
          color: FOUND_BLACK, ...TYPE.headline, fontWeight: 700,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          {albumLabel.create}
        </button>
      )}

      {albums.length === 0 ? (
        <div style={{ paddingTop: 40, textAlign: "center" }}>
          <p style={{ margin: "0 0 8px", ...TYPE.title, fontWeight: 600, color: "white" }}>Create your first {word}.</p>
          <p style={{ margin: "0 auto", maxWidth: 300, ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.5 }}>
            {readOnly
              ? `The owner has not created any ${albumLabel.plural.toLowerCase()} yet. Photos can still upload for the owner to organize.`
              : `Keep the customer, the photos and the estimate for each ${word} in one place.`}
          </p>
        </div>
      ) : (
        <>
          {pickUp && (() => {
            const step = projectStepFor(statFor(pickUp).count, estimateFor(pickUp), estimatesAccess)
            const who = whoLine(pickUp)
            const count = statFor(pickUp).count
            return (
              <>
                <div style={sectionLabel}>Pick up where you left off</div>
                <button onClick={() => onOpen(pickUp)} style={{
                  display: "flex", alignItems: "center", gap: 14, padding: 12, borderRadius: 18,
                  backgroundColor: "rgba(255,255,255,0.045)", border: `1px solid ${SIGNAL_GREEN}55`,
                  cursor: "pointer", textAlign: "left", color: "white", fontFamily: "inherit",
                }}>
                  <ProjectThumb url={coverFor(pickUp)} size={72} />
                  <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ ...TYPE.headline, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{albumDisplayName(pickUp, usesJobs)}</span>
                    <span style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {[who, count === 0 ? "No photos yet" : `${count} photo${count !== 1 ? "s" : ""}`].filter(Boolean).join(" · ")}
                    </span>
                    {!readOnly && (
                      <span style={{ ...TYPE.footnote, fontWeight: 600, color: SIGNAL_GREEN }}>
                        {step.done ? step.hint : `Next: ${step.label}`}
                      </span>
                    )}
                  </span>
                  <ChevronRight color="rgba(255,255,255,0.4)" />
                </button>
              </>
            )
          })()}

          {others.length > 0 && (
            <>
              <div style={sectionLabel}>{pickUp ? `All ${albumLabel.plural.toLowerCase()}` : `Your ${albumLabel.plural.toLowerCase()}`}</div>
              <div style={settingsGroupStyle}>
                {others.map(album => {
                  const who = whoLine(album)
                  return (
                    <button key={album.id} onClick={() => onOpen(album)} style={{
                      width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "12px 14px",
                      border: "none", borderBottom: "1px solid rgba(255,255,255,0.07)",
                      backgroundColor: "transparent", cursor: "pointer", textAlign: "left", color: "white", fontFamily: "inherit",
                    }}>
                      <ProjectThumb url={coverFor(album)} size={48} />
                      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ ...TYPE.headline, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{albumDisplayName(album, usesJobs)}</span>
                        <span style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {[who, statusLine(album)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <ChevronRight />
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

function ProjectPage({
  album, albumLabel, displayName, photoCount, estimate, estimatesAccess, creatingEstimate, isPro, readOnly,
  industry, subIndustry, canSelect, children,
  onBack, onRename, onSaveDetails, onToggleWebsite, onTakePhotos, onSelect, onCreateEstimate, onOpenEstimate, onShare, onDelete,
}: {
  album: Album
  albumLabel: { singular: string; plural: string; create: string }
  displayName: string
  photoCount: number
  estimate: JobEstimate | undefined
  estimatesAccess: boolean
  creatingEstimate: boolean
  isPro: boolean
  readOnly: boolean
  industry: string | null
  subIndustry: string | null
  canSelect: boolean
  children?: React.ReactNode
  onBack: () => void
  onRename: (album: Album, name: string) => void
  onSaveDetails: (album: Album, details: Partial<Album>) => Promise<void>
  onToggleWebsite: (album: Album) => Promise<void>
  onTakePhotos: () => void
  onSelect: () => void
  onCreateEstimate: () => void
  onOpenEstimate: (id: string) => void
  onShare: () => void
  onDelete: () => void
}) {
  const [renaming, setRenaming] = useState(false)
  const [editingDetails, setEditingDetails] = useState(false)
  const [savingWebsite, setSavingWebsite] = useState(false)
  useEffect(() => { setRenaming(false); setEditingDetails(false) }, [album.id])

  const word = albumLabel.singular
  const address = normalizeAddressText(album.service_address)
  const step = projectStepFor(photoCount, estimate, estimatesAccess)
  const shownOnWebsite = Boolean(album.show_on_website_gallery)
  const formatMoney = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  function runStep() {
    if (step.action === "photos") onTakePhotos()
    else if (step.action === "create") onCreateEstimate()
    else if (step.action === "share") onShare()
    else if (step.estimateId) onOpenEstimate(step.estimateId)
  }

  async function toggleWebsite() {
    if (savingWebsite) return
    setSavingWebsite(true)
    await onToggleWebsite(album)
    setSavingWebsite(false)
  }

  const linkStyle: React.CSSProperties = { ...TYPE.subhead, color: SIGNAL_GREEN, textDecoration: "none", display: "block", marginTop: 4, overflowWrap: "anywhere" }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Standard inner-page bar (D1): back, centered name (tap to rename),
          share on the right. Stays pinned; the FOUND bar hides meanwhile. */}
      <InnerPageBar
        bleed={24}
          title={displayName}
          onBack={onBack}
          onTitleClick={readOnly ? undefined : () => setRenaming(true)}
          right={!readOnly ? (
            <button type="button" onClick={onShare} aria-label={`Share ${displayName}`} style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0 }}>
              <ShareGlyph />
            </button>
          ) : undefined}
        />

      {renaming && (
        <AlbumTitleEditor album={album} usesJobs onRename={onRename} initialEditing onDone={() => setRenaming(false)} />
      )}

      {/* Customer */}
      {!readOnly && (editingDetails ? (
        <JobDetailsEditor album={album} word={word} onSave={onSaveDetails} initialEditing onDone={() => setEditingDetails(false)} />
      ) : (
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            {album.customer_name ? (
              <div style={{ ...TYPE.headline, color: "white" }}>{album.customer_name}</div>
            ) : (
              <button type="button" onClick={() => setEditingDetails(true)} style={{ border: "none", background: "none", padding: 0, ...TYPE.headline, color: SIGNAL_GREEN, cursor: "pointer", fontFamily: "inherit" }}>
                Add customer
              </button>
            )}
            {address && (
              <a href={`https://maps.apple.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" style={linkStyle}>{address}</a>
            )}
            {album.customer_phone && (
              <a href={`tel:${album.customer_phone.replace(/[^\d+]/g, "")}`} style={linkStyle}>{album.customer_phone}</a>
            )}
            {album.customer_email && (
              <a href={`mailto:${album.customer_email}`} style={linkStyle}>{album.customer_email}</a>
            )}
          </div>
          {(album.customer_name || address || album.customer_phone || album.customer_email) && (
            <button type="button" onClick={() => setEditingDetails(true)} style={{ border: "none", background: "none", padding: "2px 0", ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, cursor: "pointer", flexShrink: 0, fontFamily: "inherit" }}>
              Edit
            </button>
          )}
        </div>
      ))}

      {/* Photos */}
      {photoCount === 0 ? (
        <button type="button" onClick={onTakePhotos} style={{
          borderRadius: 18, border: "1px dashed rgba(255,255,255,0.2)", backgroundColor: "transparent",
          padding: "30px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
          color: "white", cursor: "pointer", fontFamily: "inherit",
        }}>
          <CameraGlyph size={34} color="rgba(255,255,255,0.45)" strokeWidth={1.6} />
          <span style={{ ...TYPE.headline }}>Start with photos</span>
          <span style={{ ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.45, maxWidth: 280 }}>
            Take pictures of the space, the measurements, anything you&apos;ll need for this {word.toLowerCase()}.
          </span>
        </button>
      ) : (
        <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
            <span style={{ ...TYPE.subhead, fontWeight: 600, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>Photos · {photoCount}</span>
            <span style={{ display: "flex", gap: 18 }}>
              {canSelect && (
                <button type="button" onClick={onSelect} style={{ border: "none", background: "none", padding: 0, ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, cursor: "pointer", fontFamily: "inherit" }}>Select</button>
              )}
              <button type="button" onClick={onTakePhotos} style={{ border: "none", background: "none", padding: 0, ...TYPE.subhead, color: SIGNAL_GREEN, cursor: "pointer", fontFamily: "inherit" }}>Add more</button>
            </span>
          </div>
          {children}
        </section>
      )}

      {/* Settings rows */}
      {!readOnly && (
        <>
          <div style={settingsGroupStyle}>
            <JobNotesEditor
              album={album}
              onSave={onSaveDetails}
              industry={industry}
              subIndustry={subIndustry}
              albumSingular={word}
              variant="row"
            />
            {estimatesAccess && (
              <SettingsRow
                label="Estimate"
                value={creatingEstimate ? "Creating..." : estimate ? `${estimateStatusWord(estimate)} · ${formatMoney(estimate.total)}` : "Not started"}
                onClick={() => estimate ? onOpenEstimate(estimate.id) : onCreateEstimate()}
              />
            )}
            <SettingsRow
              label="Share with customer"
              value={isPro ? undefined : "Pro"}
              onClick={onShare}
            />
            <SettingsRow
              label="Show on my website"
              onClick={toggleWebsite}
              trailing={
                <span role="switch" aria-checked={shownOnWebsite} style={{
                  width: 51, height: 31, borderRadius: 999, flexShrink: 0, padding: 2, boxSizing: "border-box",
                  backgroundColor: shownOnWebsite ? SIGNAL_GREEN : "rgba(255,255,255,0.16)",
                  display: "flex", justifyContent: shownOnWebsite ? "flex-end" : "flex-start",
                  transition: "background-color 0.18s ease", opacity: savingWebsite ? 0.6 : 1,
                }}>
                  <span style={{ width: 27, height: 27, borderRadius: "50%", backgroundColor: "white", boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }} />
                </span>
              }
            />
          </div>
          <button type="button" onClick={onDelete} style={{ alignSelf: "center", border: "none", background: "none", padding: "6px 12px", ...TYPE.subhead, color: "#FF6B6B", cursor: "pointer", fontFamily: "inherit" }}>
            Delete {word.toLowerCase()}
          </button>
        </>
      )}

      {/* The one next step, pinned in a glass bar above the dock. Fixed to
          the screen so it never moves or lets rows show through. */}
      {!readOnly && (
        <>
          <BottomActionSpacer height={96} />
          <BottomActionBar aboveDock>
            <PrimaryActionButton
              label={creatingEstimate ? "Creating estimate..." : step.label}
              onClick={runStep}
              disabled={creatingEstimate}
              muted={step.done}
              icon={step.action === "photos" ? <CameraGlyph size={20} /> : undefined}
            />
            <ActionHint>{step.hint}</ActionHint>
          </BottomActionBar>
        </>
      )}
    </div>
  )
}

// â”€â”€ Photo card â€” tap to open lightroom â”€â”€
// Grid tile, like the iPhone Photos grid: just the picture. Tap opens it (heart, gallery,
// use on page, share and delete live there); press and hold opens "Use on page".
function PhotoCard({ photo, onView, onPlace, selectMode, selected, onToggleSelect, eager }: {
  photo: Photo
  eager?: boolean
  onView: (photo: Photo) => void
  onFlag?: (id: string, field: "for_website" | "for_social", current: boolean) => void
  onGallery?: (photo: Photo) => void
  onPlace?: (photo: Photo) => void
  destinations?: PhotoDestination[] | null
  onShare?: (photo: Photo) => void
  onRequestDelete?: (photo: Photo) => void
  selectMode?: boolean
  selected?: boolean
  onToggleSelect?: (id: string) => void
  variant?: "library" | "job"
}) {
  const isVideo = isVideoMedia(photo.url, photo.mime_type)
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressFired = useRef(false)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)
  const preview = isVideo ? photo.poster_url : (photo.thumb_url || photo.url)
  const [shown, setShown] = useState(false)
  const [failed, setFailed] = useState(false)

  function clearLongPress() {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }
  function handlePointerDown(e: React.PointerEvent) {
    if (!e.isPrimary) { clearLongPress(); return }
    if (selectMode || !onPlace) return
    longPressFired.current = false
    pointerStart.current = { x: e.clientX, y: e.clientY }
    longPressTimer.current = setTimeout(() => {
      if (recentlyPinched()) return
      longPressFired.current = true
      onPlace(photo)
    }, 500)
  }
  function handlePointerMove(e: React.PointerEvent) {
    if (!pointerStart.current) return
    const dx = e.clientX - pointerStart.current.x
    const dy = e.clientY - pointerStart.current.y
    if (Math.sqrt(dx * dx + dy * dy) > 10) clearLongPress()
  }

  return (
    <div
      data-photo-id={photo.id}
      style={{ position: "relative", aspectRatio: "1", overflow: "hidden", backgroundColor: "#202322" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearLongPress}
      onPointerLeave={clearLongPress}
      onPointerCancel={clearLongPress}
    >
      <button
        onClick={() => {
          if (longPressFired.current) { longPressFired.current = false; return }
          if (recentlyPinched()) return
          selectMode ? onToggleSelect?.(photo.id) : onView(photo)
        }}
        aria-label={selectMode ? (isVideo ? "Select video" : "Select photo") : (isVideo ? "Open video" : "Open photo")}
        aria-pressed={selectMode ? Boolean(selected) : undefined}
        onContextMenu={(e) => e.preventDefault()}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", padding: 0, border: "none", background: "transparent", cursor: "pointer", display: "block", WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }}
      >
        {preview && !failed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            onLoad={() => setShown(true)}
            onError={() => setFailed(true)}
            onContextMenu={(e) => e.preventDefault()}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: shown ? 1 : 0, transition: "opacity 160ms ease", WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }}
          />
        )}
      </button>
      {isVideo && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="white" aria-hidden="true" style={{ position: "absolute", right: 6, bottom: 6, pointerEvents: "none", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }}><path d="M7 4.5v15l12.5-7.5z" /></svg>
      )}
      {photo.for_social && !selectMode && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="white" aria-label="Favorite" style={{ position: "absolute", left: 6, bottom: 6, pointerEvents: "none", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }}>
          <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
        </svg>
      )}
      {selectMode && (
        <>
          <div style={{ position: "absolute", inset: 0, backgroundColor: selected ? "rgba(255,255,255,0.18)" : "transparent", pointerEvents: "none" }} />
          {selected && (
            <div style={{ position: "absolute", right: 5, bottom: 5, width: 20, height: 20, borderRadius: "50%", border: "1.5px solid white", backgroundColor: SIGNAL_GREEN, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={FOUND_BLACK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function FilterLinesIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 7h14" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M7.5 12h9" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M10 17h4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  )
}

function PhotoFilterPopover({ active, labels, counts, options = ["all", "favorites", "unused"], onSelect, onClose }: {
  active: PhotoFilter
  labels: Record<PhotoFilter, string>
  counts: Record<PhotoFilter, number>
  options?: PhotoFilter[]
  onSelect: (filter: PhotoFilter) => void
  onClose: () => void
}) {
  const icons: Record<PhotoFilter, React.ReactNode> = {
    all: <FilterLinesIcon />,
    favorites: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="#FF4B8B" stroke="#FF4B8B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
      </svg>
    ),
    unused: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
      </svg>
    ),
  }

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "transparent",
          zIndex: 31,
        }}
      />
      <div style={{
        position: "absolute",
        top: "calc(100% + 8px)",
        right: 24,
        width: "min(286px, calc(100vw - 48px))",
        zIndex: 32,
        backgroundColor: "rgba(15,18,16,0.96)",
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.11)",
        padding: 8,
        boxShadow: "0 18px 54px rgba(0,0,0,0.46)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, position: "relative" }}>
          {options.map(filter => {
            const selected = active === filter
            return (
              <button
                key={filter}
                onClick={() => onSelect(filter)}
                style={{
                  minHeight: 60,
                  borderRadius: 16,
                  border: "1px solid transparent",
                  backgroundColor: selected ? "rgba(255,255,255,0.055)" : "transparent",
                  color: "white",
                  cursor: "pointer",
                  padding: "0 12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  textAlign: "left",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <span style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    backgroundColor: "rgba(255,255,255,0.07)",
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)",
                    color: "rgba(255,255,255,0.66)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    {icons[filter]}
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 17, fontWeight: 780, color: "rgba(255,255,255,0.95)" }}>{labels[filter]}</span>
                  </span>
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 780, color: "rgba(255,255,255,0.42)" }}>{counts[filter]}</span>
                  {selected && (
                    <span style={{ width: 24, height: 24, borderRadius: "50%", backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

// ── Small glyphs for destination rows ──
function DestinationGlyph({ icon, color }: { icon: PhotoDestination["icon"]; color: string }) {
  const common = { width: 15, height: 15, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  switch (icon) {
    case "home":
      return <svg {...common}><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>
    case "person":
      return <svg {...common}><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>
    case "wrench":
      return <svg {...common}><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94z"/></svg>
    case "phone":
      return <svg {...common}><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z"/></svg>
    case "tag":
      return <svg {...common}><path d="M20.59 13.41L13.42 20.58a2 2 0 01-2.83 0L2.5 12.5V4a2 2 0 012-2h8.5l7.59 7.59a2 2 0 010 2.82z"/><circle cx="7.5" cy="7.5" r="1" fill={color} stroke="none"/></svg>
    case "star":
      return <svg {...common} fill={color}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
    case "grid":
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
  }
}

// ── Use on Page: one spot in a grouped list ──
type SlotStatus = { mine: boolean; taken: boolean; thumb: string | null }

// Short names inside the grouped list ("About page photo" -> "About").
function spotName(dest: PhotoDestination) {
  if (dest.slot === "hero") return "Top photo"
  if (dest.slot === "cta") return "Bottom photo"
  return dest.label.replace(/ page photo$/, "").replace(/ photo$/, "")
}

const GALLERY_DEST: PhotoDestination = { slot: "gallery", label: "Show in my gallery", icon: "grid", toggle: true }

function SpotRow({ dest, status, placing, onPlace, last }: {
  dest: PhotoDestination
  status: SlotStatus | undefined
  placing: boolean
  onPlace: (destination: PhotoDestination) => void
  last: boolean
}) {
  const mine = Boolean(status?.mine)
  return (
    <>
      <button
        onClick={() => onPlace(dest)}
        disabled={placing}
        aria-pressed={mine}
        style={{
          width: "100%", minHeight: 56, padding: "0 14px", border: "none", textAlign: "left",
          display: "flex", alignItems: "center", gap: 12, cursor: placing ? "default" : "pointer",
          backgroundColor: mine ? `${SIGNAL_GREEN}1A` : "transparent", color: "white",
        }}
      >
        <DestinationGlyph icon={dest.icon} color={mine ? SIGNAL_GREEN : "rgba(255,255,255,0.65)"} />
        <span style={{ flex: 1, minWidth: 0, ...TYPE.subhead, fontWeight: 600, color: "white" }}>{spotName(dest)}</span>
        {placing ? (
          <Spinner size={16} color={SIGNAL_GREEN} />
        ) : mine ? (
          <span style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.footnote, fontWeight: 700, color: SIGNAL_GREEN, whiteSpace: "nowrap" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
            This photo
          </span>
        ) : status?.taken ? (
          status.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={status.thumb} alt="Current photo" style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover", display: "block", flexShrink: 0 }} />
          ) : (
            <span aria-label="Has a photo" style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.12)", flexShrink: 0 }} />
          )
        ) : (
          <span style={{ ...TYPE.footnote, color: "rgba(255,255,255,0.55)" }}>Empty</span>
        )}
      </button>
      {!last && <div style={{ height: 1, marginLeft: 46, backgroundColor: "rgba(255,255,255,0.08)" }} />}
    </>
  )
}

function SpotGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ padding: "0 4px", fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)" }}>{title}</div>
      <div style={{ borderRadius: 16, backgroundColor: "#161B18", overflow: "hidden" }}>{children}</div>
    </div>
  )
}

// ── Use on Page — pick every spot on the site where this photo shows ──
function PlacementSheet({ photo, slotStatus, destinations, loading, placingSlot, confirm, onPlace, onConfirmReplace, onCancelConfirm, onClose }: {
  photo: Photo
  slotStatus: Record<string, SlotStatus>
  destinations: PhotoDestination[] | null
  loading: boolean
  placingSlot: string | null
  confirm: { slot: string; label: string } | null
  onPlace: (destination: PhotoDestination) => void
  onConfirmReplace: () => void
  onCancelConfirm: () => void
  onClose: () => void
}) {
  // Full-screen page, like every other task in the dashboard (no slide-ups, Dec 11).
  // It stays open so the owner can pick several spots; Done closes it.
  const isVideo = isVideoMedia(photo.url, photo.mime_type)
  const ownThumb = isVideo ? photo.poster_url ?? null : (photo.thumb_url || photo.url)
  const homeDests = (destinations ?? []).filter(d => d.group === "home")
  const otherDests = (destinations ?? []).filter(d => d.group !== "home")
  const replacing = confirm ? slotStatus[confirm.slot] : undefined
  const submitting = Boolean(confirm && placingSlot === confirm.slot)

  return (
    <div role="dialog" aria-modal="true" aria-label="Use on page" style={{ position: "fixed", inset: 0, zIndex: 120, backgroundColor: "#0B0F0D", display: "flex", flexDirection: "column" }}>
      <FullScreenHeader title="Use on Page" onBack={onClose} action={{ label: "Done", onClick: onClose }} />
      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain", padding: "20px 16px calc(env(safe-area-inset-bottom, 0px) + 32px)", display: "flex", flexDirection: "column", gap: 22 } as React.CSSProperties}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 64, height: 64, borderRadius: 12, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", flexShrink: 0 }}>
            {ownThumb && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ownThumb} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: 22, lineHeight: 1.2, fontWeight: 800, color: "white" }}>Show it on your site</h3>
            <p style={{ margin: 0, ...TYPE.footnote, fontSize: 14, color: "rgba(255,255,255,0.62)" }}>Choose as many spots as you like.</p>
          </div>
        </div>

        {loading || !destinations ? (
          <div style={{ padding: "30px 0", display: "flex", justifyContent: "center" }}>
            <Spinner color={SIGNAL_GREEN} />
          </div>
        ) : (
          <>
            {homeDests.length > 0 && (
              <SpotGroup title="Home page">
                {homeDests.map((dest, i) => (
                  <SpotRow key={dest.slot} dest={dest} status={slotStatus[dest.slot]} placing={placingSlot === dest.slot} onPlace={onPlace} last={i === homeDests.length - 1} />
                ))}
              </SpotGroup>
            )}
            {otherDests.length > 0 && (
              <SpotGroup title="Other pages">
                {otherDests.map((dest, i) => (
                  <SpotRow key={dest.slot} dest={dest} status={slotStatus[dest.slot]} placing={placingSlot === dest.slot} onPlace={onPlace} last={i === otherDests.length - 1} />
                ))}
              </SpotGroup>
            )}
            <SpotGroup title="Gallery">
              <div style={{ minHeight: 56, padding: "0 14px", display: "flex", alignItems: "center", gap: 12 }}>
                <DestinationGlyph icon="grid" color={photo.in_gallery ? SIGNAL_GREEN : "rgba(255,255,255,0.65)"} />
                <span id="use-on-page-gallery" style={{ flex: 1, ...TYPE.subhead, fontWeight: 600, color: "white" }}>Show in my gallery</span>
                {placingSlot === GALLERY_DEST.slot ? (
                  <Spinner size={16} color={SIGNAL_GREEN} />
                ) : (
                  <button
                    role="switch"
                    aria-checked={Boolean(photo.in_gallery)}
                    aria-labelledby="use-on-page-gallery"
                    onClick={() => onPlace(GALLERY_DEST)}
                    style={{ width: 51, height: 31, borderRadius: 16, border: "none", padding: 0, position: "relative", cursor: "pointer", backgroundColor: photo.in_gallery ? SIGNAL_GREEN : "rgba(255,255,255,0.22)", transition: "background-color 0.2s" }}
                  >
                    <span style={{ position: "absolute", top: 2, left: photo.in_gallery ? 22 : 2, width: 27, height: 27, borderRadius: "50%", backgroundColor: "white", transition: "left 0.2s" }} />
                  </button>
                )}
              </div>
            </SpotGroup>
          </>
        )}
      </div>

      {confirm && (
        <div style={{ position: "fixed", inset: 0, zIndex: 130, backgroundColor: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="use-on-page-replace" style={{ width: "100%", maxWidth: 360, borderRadius: 22, backgroundColor: "#161B18", border: "1px solid rgba(255,255,255,0.1)", padding: "24px 20px 20px", display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: 84, height: 84, borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.12)" }}>
                  {replacing?.thumb && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={replacing.thumb} alt="Current photo" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  )}
                </div>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>Now</span>
              </div>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: 84, height: 84, borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", outline: `2px solid ${SIGNAL_GREEN}`, outlineOffset: 2 }}>
                  {ownThumb && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ownThumb} alt="This photo" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  )}
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: SIGNAL_GREEN }}>This photo</span>
              </div>
            </div>
            <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 6 }}>
              <h3 id="use-on-page-replace" style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "white" }}>Replace the {confirm.label}?</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: "rgba(255,255,255,0.65)" }}>The old photo stays in your Photos. It just comes off this spot.</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button onClick={onConfirmReplace} disabled={submitting} style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                height: 50, borderRadius: 14, border: "none",
                backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 16, fontWeight: 800,
                cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.75 : 1,
              }}>
                {submitting && <Spinner size={16} color={FOUND_BLACK} />}
                {submitting ? "Replacing..." : "Replace it"}
              </button>
              <button onClick={onCancelConfirm} disabled={submitting} style={{ height: 50, borderRadius: 14, border: "1px solid rgba(255,255,255,0.16)", backgroundColor: "transparent", color: "rgba(255,255,255,0.85)", fontSize: 16, fontWeight: 700, cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.5 : 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// â”€â”€ Upgrade sheet â”€â”€
function UpgradeSheet({ onClose }: { onClose: () => void }) {
  // Apple review: no upgrade offers inside the FoundCo app; plans live on the website.
  const [inNativeApp, setInNativeApp] = useState(false)
  useEffect(() => { setInNativeApp(isFoundNativeApp()) }, [])
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)", zIndex: 60, backdropFilter: "blur(4px)" }}/>
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 70, backgroundColor: "#101411", borderTop: "1px solid rgba(255,255,255,0.1)", borderRadius: "28px 28px 0 0", padding: "14px 24px 40px" }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.15)", margin: "0 auto 22px" }}/>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: `${SIGNAL_GREEN}12`, border: `1px solid ${SIGNAL_GREEN}22`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
          </div>
        </div>
        <h3 style={{ margin: "0 0 8px", ...TYPE.title, color: "white", textAlign: "center" }}>Found Pro</h3>
        <p style={{ margin: "0 0 24px", ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.6, textAlign: "center" }}>
          Share organized project galleries with clients. Upgrade to unlock client sharing.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
          {["Share project galleries with clients", "Branded gallery link - your colors", "Client sees only the photos you choose"].map(f => (
            <div key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 18, height: 18, borderRadius: "50%", backgroundColor: `${SIGNAL_GREEN}18`, border: `1px solid ${SIGNAL_GREEN}33`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <span style={{ ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{f}</span>
            </div>
          ))}
        </div>
        {inNativeApp ? (
          <p style={{ margin: 0, ...TYPE.subhead, fontWeight: 600, color: "white", textAlign: "center" }}>Included with Found Pro.</p>
        ) : (
      <a href="/billing" onClick={onClose} style={{
            display: "block", width: "100%", padding: "16px 0", borderRadius: 14, border: "none",
            backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, textDecoration: "none",
            ...TYPE.subhead, fontWeight: 700, cursor: "pointer", textAlign: "center",
            boxShadow: `0 0 28px ${SIGNAL_GREEN}33`,
          }}>
            Upgrade to Pro →
          </a>
        )}
        <button onClick={onClose} style={{ display: "block", width: "100%", marginTop: 12, padding: "13px 0", background: "none", border: "none", cursor: "pointer", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})` }}>
          Maybe later
        </button>
      </div>
    </>
  )
}

// Add Photos: a full-screen page (no slide-up). Camera and Library at the
// top; the owner's recent Found photos shown right on the page, newest first,
// grouped by day, with Show more for older ones.
const ADD_PHOTOS_PAGE_SIZE = 24

function addPhotosDayGroup(createdAt: string, now: Date): string {
  const d = new Date(createdAt)
  if (Number.isNaN(d.getTime())) return "Earlier"
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const t = d.getTime()
  if (t >= startOfToday) return "Today"
  if (t >= startOfToday - 86_400_000) return "Yesterday"
  if (t >= startOfToday - 6 * 86_400_000) return "This week"
  return "Earlier"
}

// iOS Settings-style top bar for full-screen pages: arrow-only back on the
// left, the page title centered.
function FullScreenHeader({ title, onBack, action }: { title: string; onBack: () => void; action?: { label: string; onClick: () => void } }) {
  return (
    <div style={{ padding: "calc(env(safe-area-inset-top, 0px) + 6px) 8px 6px", display: "grid", gridTemplateColumns: "48px 1fr 48px", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
      <button onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0 }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <h2 style={{ margin: 0, textAlign: "center", ...TYPE.headline, fontWeight: 700, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h2>
      {action ? (
        <button onClick={action.onClick} style={{ height: 44, minWidth: 44, padding: 0, background: "none", border: "none", color: SIGNAL_GREEN, ...TYPE.headline, fontWeight: 700, cursor: "pointer", justifySelf: "end" }}>{action.label}</button>
      ) : <span aria-hidden="true" />}
    </div>
  )
}

// Full-screen "New Job" form (replaces the inline form in the Jobs tab so the
// keyboard never covers the job list).
function NewJobPage({ albumLabel, usesJobs, name, customerName, address, phone, email, saving, onNameChange, onCustomerNameChange, onAddressChange, onPhoneChange, onEmailChange, onCreate, onClose }: {
  albumLabel: { singular: string; plural: string; create: string }
  usesJobs: boolean
  name: string
  customerName: string
  address: string
  phone: string
  email: string
  saving: boolean
  onNameChange: (s: string) => void
  onCustomerNameChange: (s: string) => void
  onAddressChange: (s: string) => void
  onPhoneChange: (s: string) => void
  onEmailChange: (s: string) => void
  onCreate: () => void
  onClose: () => void
}) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = previous }
  }, [])

  const word = albumLabel.singular
  const canCreate = usesJobs
    ? Boolean(name.trim() || customerName.trim() || address.trim())
    : Boolean(name.trim())
  const field: React.CSSProperties = {
    width: "100%", padding: "15px 16px", borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
    color: "white", fontSize: "1rem", outline: "none", boxSizing: "border-box", fontFamily: "inherit",
  }
  const label: React.CSSProperties = { display: "block", margin: "0 0 6px", ...TYPE.footnote, fontWeight: 600, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }
  const submit = () => { if (canCreate && !saving) onCreate() }

  return (
    <div role="dialog" aria-modal="true" aria-label={albumLabel.create} style={{ position: "fixed", inset: 0, zIndex: 80, backgroundColor: "#0B0F0D", display: "flex", flexDirection: "column" }}>
      <FullScreenHeader title={albumLabel.create} onBack={onClose} />
      <form
        onSubmit={e => { e.preventDefault(); submit() }}
        style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "22px 16px 24px", display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div>
          <label style={label} htmlFor="new-job-name">{word} name</label>
          <input id="new-job-name" value={name} onChange={e => onNameChange(e.target.value)} placeholder={usesJobs ? `e.g. Kitchen remodel` : `${word} name`} style={field} enterKeyHint="next" />
        </div>
        {usesJobs && (
          <>
            <div>
              <label style={label} htmlFor="new-job-customer">Customer name</label>
              <input id="new-job-customer" value={customerName} onChange={e => onCustomerNameChange(e.target.value)} autoComplete="off" style={field} enterKeyHint="next" />
            </div>
            <div>
              <label style={label} htmlFor="new-job-address">{word} address</label>
              <input id="new-job-address" value={address} onChange={e => onAddressChange(e.target.value)} onBlur={() => onAddressChange(normalizeAddressText(address))} autoComplete="off" style={field} enterKeyHint="next" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={label} htmlFor="new-job-phone">Phone</label>
                <input id="new-job-phone" value={phone} onChange={e => onPhoneChange(e.target.value)} inputMode="tel" autoComplete="off" style={field} />
              </div>
              <div>
                <label style={label} htmlFor="new-job-email">Email</label>
                <input id="new-job-email" value={email} onChange={e => onEmailChange(e.target.value)} type="email" autoComplete="off" autoCapitalize="none" style={field} />
              </div>
            </div>
            <p style={{ margin: 0, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
              Only a name, customer or address is needed to start. You can add the rest later.
            </p>
          </>
        )}
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
      <div style={{ padding: "12px 16px calc(env(safe-area-inset-bottom, 0px) + 12px)", borderTop: "1px solid rgba(255,255,255,0.06)", backgroundColor: "#0B0F0D" }}>
        <button
          onClick={submit}
          disabled={!canCreate || saving}
          style={{ width: "100%", minHeight: 54, borderRadius: 16, border: "none", backgroundColor: canCreate ? SIGNAL_GREEN : "rgba(255,255,255,0.08)", color: canCreate ? FOUND_BLACK : "rgba(255,255,255,0.3)", ...TYPE.headline, fontWeight: 800, cursor: canCreate && !saving ? "pointer" : "default" }}
        >
          {saving ? "Creating…" : `Create ${word}`}
        </button>
      </div>
    </div>
  )
}

function AddPhotosPage({ album, albumWord, photos, albums, onTakePhoto, onUpload, onClose, onConfirm }: {
  album: Album
  albumWord: string
  photos: Photo[]
  albums: Album[]
  onTakePhoto: () => void
  onUpload: () => void
  onClose: () => void
  onConfirm: (ids: string[]) => void
}) {
  const usesJobs = album.album_type === "job"
  const word = (usesJobs ? albumWord : "album").toLowerCase()
  const context = albumContextLine(album)
  const displayName = albumDisplayName(album, usesJobs)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [visibleCount, setVisibleCount] = useState(ADD_PHOTOS_PAGE_SIZE)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = previous }
  }, [])

  const recent = [...photos].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
  const shown = recent.slice(0, visibleCount)
  const now = new Date()
  const groups: { label: string; items: Photo[] }[] = []
  for (const photo of shown) {
    const label = addPhotosDayGroup(photo.created_at, now)
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.items.push(photo)
    else groups.push({ label, items: [photo] })
  }
  const albumNames = new Map(albums.map(a => [a.id, albumDisplayName(a, a.album_type === "job")]))

  function toggle(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const actionButton = (primary: boolean): React.CSSProperties => ({
    flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10,
    padding: "16px", borderRadius: 18, cursor: "pointer", textAlign: "left",
    backgroundColor: primary ? SIGNAL_GREEN : "rgba(255,255,255,0.06)",
    border: primary ? "none" : "1px solid rgba(255,255,255,0.1)",
    color: primary ? FOUND_BLACK : "white",
  })

  return (
    <div role="dialog" aria-modal="true" aria-label={`Add photos to ${displayName}`} style={{ position: "fixed", inset: 0, zIndex: 80, backgroundColor: "#0B0F0D", display: "flex", flexDirection: "column" }}>
      <FullScreenHeader title="Add Photos" onBack={onClose} />

      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: `20px 16px calc(env(safe-area-inset-bottom, 0px) + ${selected.size > 0 ? 104 : 32}px)` }}>
        <h3 style={{ margin: "0 0 4px", ...TYPE.title, color: "white", lineHeight: 1.1, overflowWrap: "anywhere" }}>{displayName}</h3>
        {context && (
          <p style={{ margin: 0, ...TYPE.subhead, fontWeight: 500, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{context}</p>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button onClick={onTakePhoto} style={actionButton(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span style={{ ...TYPE.subhead, fontWeight: 700 }}>Camera</span>
          </button>
          <button onClick={onUpload} style={actionButton(false)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3"/></svg>
            <span style={{ ...TYPE.subhead, fontWeight: 700 }}>Library</span>
          </button>
        </div>

        <h3 style={{ margin: "28px 0 4px", ...TYPE.headline, color: "white" }}>Recent photos</h3>
        <p style={{ margin: "0 0 12px", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          Tap the ones you took for this {word}.
        </p>

        {recent.length === 0 ? (
          <div style={{ padding: "28px 16px", borderRadius: 16, border: "1px dashed rgba(255,255,255,0.14)", textAlign: "center", ...TYPE.subhead, fontWeight: 500, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.4 }}>
            Photos you take with the FoundCo camera show up here.
          </div>
        ) : (
          <>
            {groups.map(group => (
              <div key={group.label} style={{ marginBottom: 16 }}>
                <p style={{ margin: "0 0 8px", ...TYPE.caption, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{group.label}</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
                  {group.items.map(p => {
                    const isSelected = selected.has(p.id)
                    const otherAlbum = p.album_id ? albumNames.get(p.album_id) : null
                    return (
                      <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={isSelected} aria-label={otherAlbum ? `Photo in ${otherAlbum}` : "Photo"} style={{ position: "relative", aspectRatio: "1", padding: 0, border: "none", borderRadius: 8, overflow: "hidden", cursor: "pointer", backgroundColor: "rgba(255,255,255,0.05)" }}>
                        {isVideoMedia(p.url, p.mime_type) ? (
                          <VideoPreviewTile src={p.url} poster={p.poster_url} photoId={p.id} />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        )}
                        <div style={{ position: "absolute", inset: 0, backgroundColor: isSelected ? `${SIGNAL_GREEN}48` : "transparent", transition: "background-color 0.12s ease" }} />
                        {otherAlbum && (
                          <span style={{ position: "absolute", left: 4, right: 4, bottom: 4, padding: "2px 6px", borderRadius: 6, backgroundColor: "rgba(0,0,0,0.6)", color: "white", fontSize: 10, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textAlign: "left" }}>
                            In {otherAlbum}
                          </span>
                        )}
                        <div style={{
                          position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: "50%",
                          border: `2px solid ${isSelected ? SIGNAL_GREEN : "rgba(255,255,255,0.7)"}`,
                          backgroundColor: isSelected ? SIGNAL_GREEN : "rgba(0,0,0,0.35)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          {isSelected && (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            {recent.length > visibleCount && (
              <button onClick={() => setVisibleCount(c => c + ADD_PHOTOS_PAGE_SIZE)} style={{ display: "block", width: "100%", marginTop: 4, padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.04)", color: "white", ...TYPE.subhead, fontWeight: 700, cursor: "pointer" }}>
                Show more
              </button>
            )}
            {selected.size > 0 && Array.from(selected).some(id => recent.find(p => p.id === id)?.album_id) && (
              <p style={{ margin: "12px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
                Photos marked &ldquo;In&rdquo; another {word} will move to this one.
              </p>
            )}
          </>
        )}
      </div>
      {selected.size > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 16px calc(env(safe-area-inset-bottom, 0px) + 12px)", background: "linear-gradient(180deg, rgba(11,15,13,0) 0%, #0B0F0D 28%)" }}>
          <button
            onClick={() => onConfirm(Array.from(selected))}
            style={{ width: "100%", minHeight: 54, padding: "0 16px", borderRadius: 16, border: "none", backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, ...TYPE.headline, fontWeight: 800, cursor: "pointer", boxShadow: `0 8px 28px ${SIGNAL_GREEN}40`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            Add {selected.size} {selected.size === 1 ? "photo" : "photos"} to {displayName}
          </button>
        </div>
      )}
    </div>
  )
}

// â”€â”€ Share sheet â”€â”€
// Full "Show off your work" page (D4, approved Dec 12): a preview of what
// the customer sees, no raw link, one obvious Send button.
function SharePage({ album, siteSlug, customDomain, usesJobs, businessName, brandColor, photoUrls, copied, onSend, onCopy, onClose }: {
  album: Album
  siteSlug: string
  customDomain: string | null
  usesJobs: boolean
  businessName: string
  brandColor: string | null
  photoUrls: string[]
  copied: boolean
  onSend: (album: Album) => void
  onCopy: (album: Album) => void
  onClose: () => void
}) {
  const displayName = albumDisplayName(album, usesJobs)
  const url = siteSlug ? `${getPublicSiteOrigin(siteSlug, customDomain)}/gallery/${albumPublicSlug(album, usesJobs)}` : null
  const cover = album.cover_url ?? photoUrls[0] ?? null
  const extra = photoUrls.filter(u => u !== cover).slice(0, 2)
  const initials = (businessName || "F").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join("")
  const count = photoUrls.length
  const tile = (src: string, key: string, style: React.CSSProperties) => (
    <div key={key} style={{ overflow: "hidden", backgroundColor: "rgba(255,255,255,0.06)", ...style }}>
      {isVideoMedia(src) ? <VideoPreviewTile src={src} /> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      )}
    </div>
  )

  return (
    <div role="dialog" aria-modal="true" aria-label="Share with customer" style={{ position: "fixed", inset: 0, zIndex: 90, backgroundColor: "#0B0F0D", overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain", display: "flex", flexDirection: "column" } as React.CSSProperties}>
      <InnerPageBar title="Share with customer" onBack={onClose} />
      <div style={{ flex: 1, width: "100%", maxWidth: 560, margin: "0 auto", padding: "22px 20px 0", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
        <h1 style={{ margin: 0, ...TYPE.title, color: "white" }}>Show off your work</h1>
        <p style={{ margin: "6px 0 18px", ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.45 }}>
          Your customer gets a private page with just this {usesJobs ? "job" : "project"}&apos;s photos.
        </p>

        {/* Preview card: what the customer sees */}
        <div style={{ borderRadius: 18, overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.04)" }}>
          {cover ? (
            <div style={{ display: "grid", gridTemplateColumns: extra.length ? "2fr 1fr" : "1fr", gridTemplateRows: "1fr 1fr", gap: 2, height: 200 }}>
              {tile(cover, "cover", { gridRow: "1 / span 2" })}
              {extra.map((src, i) => tile(src, `x${i}`, extra.length === 1 ? { gridRow: "1 / span 2" } : {}))}
            </div>
          ) : (
            <div style={{ height: 140, display: "flex", alignItems: "center", justifyContent: "center", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.subhead }}>
              Add photos to make this shine
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}>
            <div aria-hidden="true" style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: brandColor || SIGNAL_GREEN, color: "#080A09", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, flexShrink: 0 }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ ...TYPE.headline, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</div>
              <div style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
                {[businessName, `${count} photo${count === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", margin: "14px 2px 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          <span><span style={{ color: SIGNAL_GREEN }}>✓</span> No login needed</span>
          <span><span style={{ color: SIGNAL_GREEN }}>✓</span> Only this {usesJobs ? "job" : "project"}</span>
        </div>

        {url && (
          <a href={url} target="_blank" rel="noreferrer" style={{ display: "block", marginTop: 18, ...TYPE.subhead, fontWeight: 600, color: SIGNAL_GREEN, textDecoration: "none" }}>
            Preview as customer
          </a>
        )}

        <div style={{ flex: 1, minHeight: 28 }} />
        <p style={{ margin: "0 0 4px", textAlign: "center", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
          Happy customers share this. It&apos;s free advertising.
        </p>
        <BottomActionSpacer height={140} />
        <BottomActionBar>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <PrimaryActionButton label="Send to customer" icon={<ShareGlyph size={18} />} onClick={() => onSend(album)} disabled={!url} />
            <button type="button" onClick={() => onCopy(album)} disabled={!url} style={{ width: "100%", minHeight: 48, borderRadius: 16, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(255,255,255,0.04)", color: "white", ...TYPE.subhead, fontWeight: 700, cursor: url ? "pointer" : "default", fontFamily: "inherit" }}>
              {copied ? "Link copied ✓" : "Copy link"}
            </button>
          </div>
        </BottomActionBar>
      </div>
    </div>
  )
}
