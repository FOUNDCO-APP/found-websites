"use client"
import { TabPageHeader, BackArrow, useHideAppHeader } from "@/components/dashboard/InnerPageBar"

import React, { useEffect, useRef, useState, useTransition } from "react"
import { createPortal } from "react-dom"
import * as Sentry from "@sentry/nextjs"
import { updateSiteField, regenerateSection, assignPhotoToSection, clearHeroPhoto, removeStockImage, updatePrimaryIntent, updateCompanyField, updateCompanyLogo, updateCompanyLogoWhiteUrl, removeCompanyLogo, uploadCompanyLogoWhiteFile, toggleGalleryPhoto, updateAddressVisibility, updatePrimaryActionOverride, updateLayoutOverride, updatePrimaryColor, updateNavbarDark, detectLogoColors, useLogoForSiteIcon, useInitialsForSiteIcon, uploadSiteIcon } from "./actions"
import { getLayout, type LayoutType } from "@/lib/layout"
import { palettes } from "@/lib/palettes"
import { TYPE, TEXT_OPACITY, GREEN, BLACK } from "@/lib/dashboard/typography"
import DomainConnector from "./DomainConnector"
import CatalogManager from "@/components/dashboard/CatalogManager"
import StockPhotoLibraryPicker from "@/components/dashboard/StockPhotoLibraryPicker"
import { canPlaceStockPhoto } from "@/lib/stockPhotoPlacement"
import { polishServices, polishWebsiteField, getAboutHeroSubtitle } from "@/lib/copyPolish"
import { isVideoMedia } from "@/lib/mediaKind"
import { formatPhoneDisplay } from "@/lib/formatPhone"
import VideoPreviewTile from "@/components/dashboard/VideoPreviewTile"
import { getFeaturedUpdateDraft, isGenericFeaturedCopy, isStarterFeaturedTitle, isLastResortFeaturedTitle } from "@/lib/featuredUpdate"
import { getPublicSiteOrigin } from "@/lib/siteUrl"
import { tapLight, tickSelection } from "@/lib/nativeHaptics"
import { getAvailablePrimaryActions, getSiteCTAs } from "@/lib/industryCTAs"
import { getEffectiveAddons, ALL_ADDONS } from "@/lib/featureAccess"
import SiteFeatureVisibilityPanel from "@/components/dashboard/SiteFeatureVisibilityPanel"
import { getIndustryDefaults } from "@/lib/industryDefaults"
import { getVocab } from "@/lib/subIndustryVocabulary"
import { getSitePhotoSections, getIndependentHeaderSlots, type SitePhotoSlot } from "@/lib/siteSectionRegistry"
import { mergePhotoPlacement, isPhotoPlacementResult } from "@/lib/photoPlacement"
import HomepageHighlightEditor from "@/components/dashboard/HomepageHighlightEditor"
import { ANNOUNCEMENT_PHOTO_HREF, isHighlightPhotoHref, resolveHighlightHref } from "@/lib/highlightLinks"
import { publishAnnouncementPhoto } from "./highlightActions"

type Config = Record<string, unknown>
type Photo = { id: string; url: string; website_section: string | null; in_gallery?: boolean; media_type?: "photo" | "video"; mime_type?: string | null; poster_url?: string | null; thumb_url?: string | null; album_id?: string | null; for_social?: boolean | null; created_at?: string | null }
type Section = "hero" | "about" | "services" | "tagline"
type PhotoSlot = SitePhotoSlot
type AnnouncementStyle = "default" | "light" | "dark" | "accent" | "image" | "artwork"
type View = "hub" | "business" | "mainButton" | "special" | "home" | "about" | "contact" | "catalog" | "services" | "photos" | "galleryPicker" | "businessInfo" | "domain" | "design" | "features"

function siteIconInitials(name: string) {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) return "F"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

type Props = {
  company: { id: string; name: string; slug: string; contact_name?: string | null; sub_industry?: string | null; phone: string | null; email: string | null; city: string | null; state: string | null; address?: string | null; zip?: string | null; address_visible?: boolean | null; logo_url?: string | null; logo_white_url?: string | null }
  config: Config | null
  photos: Photo[]
  stockImages: string[]
  mediaPhotos: { id: string; url: string }[]
  primaryIntent: string
  industryCategory: string
  activeAddons: string[]
  plan: string | null
  subscriptionStatus: string | null
  bookingCtaLabel: string | null
  vibe: string
  layoutOverride: string | null
  primaryColor: string
  navbarDark: boolean
  includedAddonSlug: string | null
  disabledAddons: string[]
  enableDomainConnectProbe?: boolean
}

export default function SiteEditor({ company, config: initialConfig, photos, stockImages: initialStockImages, mediaPhotos, primaryIntent: initialIntent, industryCategory, activeAddons, plan, subscriptionStatus, bookingCtaLabel, vibe, layoutOverride: initialLayoutOverride, primaryColor: initialPrimaryColor, navbarDark: initialNavbarDark, includedAddonSlug, disabledAddons, enableDomainConnectProbe = false }: Props) {
  const editorTouchStartY = useRef(0)
  const [config, setConfig] = useState<Config>(initialConfig ?? {})
  const [editing, setEditing] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")
  const [announcementPagePickerOpen, setAnnouncementPagePickerOpen] = useState(false)
  const [announcementDestination, setAnnouncementDestination] = useState<"page" | "photo">(isHighlightPhotoHref(initialConfig?.announcement_cta_href) ? "photo" : "page")
  const [highlightBusy, setHighlightBusy] = useState(false)
  const [regenerating, setRegenerating] = useState<Section | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [editingService, setEditingService] = useState<number | null>(null)
  const [newService, setNewService] = useState(false)
  const [newServiceName, setNewServiceName] = useState("")
  const [newServiceDesc, setNewServiceDesc] = useState("")
  const [localPhotos, setLocalPhotos] = useState<Photo[]>(photos)
  const [photoPickerSlot, setPhotoPickerSlot] = useState<PhotoSlot | null>(null)
  // A photo can only live in one single-slot spot at a time - if it's
  // already somewhere else, check with the owner before quietly moving it,
  // so they're never surprised to find a photo missing from another page.
  const [reassignConfirm, setReassignConfirm] = useState<{ photoId: string; slot: PhotoSlot; fromLabel: string } | null>(null)
  const [stockImages, setStockImages] = useState<string[]>(initialStockImages)
  const [activeIntent, setActiveIntent] = useState(initialIntent)
  const [savingIntent, setSavingIntent] = useState(false)
  const [intentSaved, setIntentSaved] = useState(false)
  const [activeLayout, setActiveLayout] = useState<string | null>(initialLayoutOverride)
  const [savingLayout, setSavingLayout] = useState(false)
  const [activeColor, setActiveColor] = useState(initialPrimaryColor)
  const [customHex, setCustomHex] = useState(initialPrimaryColor)
  const [hexError, setHexError] = useState<string | null>(null)
  const [savingColor, setSavingColor] = useState(false)
  const [logoColors, setLogoColors] = useState<string[] | null>(null)
  const [detectingLogoColors, setDetectingLogoColors] = useState(false)
  const [logoColorError, setLogoColorError] = useState<string | null>(null)
  const [activeNavbarDark, setActiveNavbarDark] = useState(initialNavbarDark)
  const [savingNavbarDark, setSavingNavbarDark] = useState(false)
  // Persistent, scroll-proof receipt for the Design tab - the per-section
  // "Live" pills fade in 2.5s and are easy to miss once you've scrolled on
  // to the next section, so this counts every change made this visit and
  // stays pinned until dismissed or the owner leaves the tab.
  const [designChangeCount, setDesignChangeCount] = useState(0)

  // Shared save-failure toast. A save showing "Saved" when the write actually
  // failed is worse than no feedback at all - this makes failures visible
  // instead of silent, and callers roll their optimistic state back on error.
  const [saveError, setSaveError] = useState<string | null>(null)
  function flashSaveError(message = "Couldn't save. Check your connection and try again.") {
    setSaveError(message)
    setTimeout(() => setSaveError(null), 4000)
  }

  async function runSiteEditorAction<T>(
    action: string,
    task: () => Promise<T>,
    onFailure?: () => void,
    message = "Couldn't save. Check your connection and try again.",
  ) {
    try {
      return await task()
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          area: "site_editor",
          action,
          company_slug: company.slug,
          view,
          handled: "yes",
        },
        extra: { companyId: company.id },
      })
      onFailure?.()
      flashSaveError(message)
      return null
    }
  }

  // Same toast slot/timing as flashSaveError, but calmer styling - for cases
  // where the save genuinely succeeded and there's nothing wrong, just
  // something worth telling the owner (e.g. AI rewrite used a starter
  // template instead of a real personalized one). A red error toast would
  // be misleading here since nothing actually failed.
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [saveNoticeUrl, setSaveNoticeUrl] = useState<string | null>(null)
  function flashSaveNotice(message: string, liveUrl: string | null = null) {
    setSaveNotice(message)
    setSaveNoticeUrl(liveUrl)
    if (!liveUrl) {
      setTimeout(() => {
        setSaveNotice(null)
        setSaveNoticeUrl(null)
      }, 6500)
    }
  }

  // Shared confirm-before-delete. Remove buttons for real owner content
  // (services, categories, items) used to delete instantly on one tap with
  // no undo - a mis-tap next to Edit could wipe a whole category.
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; confirmLabel: string; onConfirm: () => void } | null>(null)

  // Edit My Site is a hub: pick a page/section, edit just that, come back.
  // Not one long scrolling page. See DESIGN_DECISIONS.md [2026-07-27].
  const [view, setView] = useState<View>("hub")
  const [pickedForGallery, setPickedForGallery] = useState<string[]>([])
  const [nameOnlyChosen, setNameOnlyChosen] = useState(false)
  // Back from a page returns to wherever the owner came from: the
  // "What do you want to update?" hub, "Edit page by page", or
  // "Business details".
  const [returnTo, setReturnTo] = useState<"hub" | "business">("hub")
  useEffect(() => {
    if (view === "hub" || view === "business") setReturnTo(view)
  }, [view])
  const goBack = () => setView(returnTo)
  // Sub-screens (Special or news, Main button) open from the hub or from
  // the Home page; Back returns to whichever one opened them.
  const [subBack, setSubBack] = useState<View>("hub")
  const openSub = (v: View) => { setSubBack(view); setView(v) }

  // The Design change-receipt bar only makes sense while looking at Design -
  // clear it the moment the owner navigates elsewhere, so it doesn't
  // reappear stale on a later visit.
  useEffect(() => {
    if (view !== "design") setDesignChangeCount(0)
  }, [view])

  const [businessInfo, setBusinessInfo] = useState({
    name: company.name ?? "",
    phone: company.phone ?? "",
    email: company.email ?? "",
    city: company.city ?? "",
    state: company.state ?? "",
    address: company.address ?? "",
    zip: company.zip ?? "",
  })
  const [savingBizField, setSavingBizField] = useState<string | null>(null)
  const [savedBizField, setSavedBizField] = useState<string | null>(null)
  const [addressVisible, setAddressVisible] = useState(company.address_visible ?? false)
  const [savingAddressVisible, setSavingAddressVisible] = useState(false)

  async function toggleAddressVisible(next: boolean) {
    const previous = addressVisible
    setAddressVisible(next)
    setSavingAddressVisible(true)
    const result = await runSiteEditorAction("toggle_address_visibility", () => updateAddressVisibility(next), () => setAddressVisible(previous))
    setSavingAddressVisible(false)
    if (!result) return
    if ("error" in result) {
      setAddressVisible(previous)
      flashSaveError("Couldn't update that. Try again.")
    }
  }
  const [logoUrl, setLogoUrl] = useState(company.logo_url ?? null)
  const [logoWhiteUrl, setLogoWhiteUrl] = useState(company.logo_white_url ?? null)
  const [siteIconUrl, setSiteIconUrl] = useState<string | null>((initialConfig?.site_icon_url as string | null | undefined) ?? null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingWhiteLogo, setUploadingWhiteLogo] = useState(false)
  const [savingSiteIcon, setSavingSiteIcon] = useState(false)
  const [removingLogo, setRemovingLogo] = useState(false)
  const [logoReview, setLogoReview] = useState<{ url: string; whiteUrl: string | null } | null>(null)
  const [savingLogoChoice, setSavingLogoChoice] = useState(false)

  useEffect(() => {
    if (view !== "businessInfo") return
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    })
  }, [view])

  async function handleLogoUpload(file: File) {
    setUploadingLogo(true)
    // No client-side resize/JPEG conversion here on purpose - that would
    // flatten a transparent PNG to opaque before it ever reaches the
    // server, which is exactly what breaks the white-logo generation.
    const fd = new FormData()
    fd.append("file", file)
    const result = await runSiteEditorAction("upload_logo", () => updateCompanyLogo(fd), undefined, "Couldn't process that logo. Try a different file.")
    if (result && "url" in result) {
      setLogoUrl(result.url)
      setLogoWhiteUrl(result.whiteUrl)
      setLogoReview({ url: result.url, whiteUrl: result.whiteUrl })
    } else if (result) {
      flashSaveError(result.error || "Couldn't upload that logo. Try again.")
    }
    setUploadingLogo(false)
  }

  async function saveLogoDarkChoice(useWhite: boolean) {
    if (!logoReview) return
    const nextWhiteUrl = useWhite ? logoReview.whiteUrl : null
    setSavingLogoChoice(true)
    const result = await runSiteEditorAction("save_logo_variant", () => updateCompanyLogoWhiteUrl(nextWhiteUrl), undefined, "Couldn't update that logo choice.")
    setSavingLogoChoice(false)
    if (!result) return
    if ("error" in result) {
      flashSaveError(result.error || "Couldn't update that logo choice.")
      return
    }
    setLogoWhiteUrl(nextWhiteUrl)
    setLogoReview(null)
  }

  async function handleWhiteLogoUpload(file: File) {
    if (!logoReview) return
    setUploadingWhiteLogo(true)
    const fd = new FormData()
    fd.append("file", file)
    const result = await runSiteEditorAction("upload_white_logo", () => uploadCompanyLogoWhiteFile(fd), undefined, "Couldn't process that logo. Try a different file.")
    if (result && "whiteUrl" in result) {
      setLogoWhiteUrl(result.whiteUrl)
      setLogoReview({ ...logoReview, whiteUrl: result.whiteUrl })
    } else if (result) {
      flashSaveError(result.error || "Couldn't upload that logo. Try again.")
    }
    setUploadingWhiteLogo(false)
  }

  async function handleUseLogoForSiteIcon() {
    if (!logoUrl && !logoWhiteUrl) return
    const previousIcon = siteIconUrl
    setSavingSiteIcon(true)
    setSiteIconUrl(null)
    const result = await runSiteEditorAction("site_icon_use_logo", useLogoForSiteIcon, () => setSiteIconUrl(previousIcon), "Couldn't update your site icon. Try again.")
    setSavingSiteIcon(false)
    if (!result) return
    if ("url" in result) {
      setSiteIconUrl(result.url)
      flashSaveNotice("Site icon updated.", publicSiteOrigin)
    } else {
      setSiteIconUrl(previousIcon)
      flashSaveError(result.error || "Couldn't update your site icon. Try again.")
    }
  }

  async function handleUseInitialsForSiteIcon() {
    const previousIcon = siteIconUrl
    setSavingSiteIcon(true)
    const result = await runSiteEditorAction("site_icon_use_initials", useInitialsForSiteIcon, () => setSiteIconUrl(previousIcon), "Couldn't update your site icon. Try again.")
    setSavingSiteIcon(false)
    if (!result) return
    if ("url" in result) {
      setSiteIconUrl(result.url)
      flashSaveNotice("Site icon updated.", publicSiteOrigin)
    } else {
      setSiteIconUrl(previousIcon)
      flashSaveError(result.error || "Couldn't update your site icon. Try again.")
    }
  }

  async function handleSiteIconUpload(file: File) {
    const previousIcon = siteIconUrl
    setSavingSiteIcon(true)
    const fd = new FormData()
    fd.append("file", file)
    const result = await runSiteEditorAction("site_icon_upload", () => uploadSiteIcon(fd), () => setSiteIconUrl(previousIcon), "Couldn't upload that icon. Try again.")
    setSavingSiteIcon(false)
    if (!result) return
    if ("url" in result) {
      setSiteIconUrl(result.url)
      flashSaveNotice("Site icon updated.", publicSiteOrigin)
    } else {
      setSiteIconUrl(previousIcon)
      flashSaveError(result.error || "Couldn't upload that icon. Try again.")
    }
  }

  function confirmRemoveLogo() {
    setConfirmAction({
      title: "Remove logo?",
      message: "This removes the uploaded color and white logo from your site. Found will use your business name as the logo instead.",
      confirmLabel: "Remove logo",
      onConfirm: () => {
        setConfirmAction(null)
        void handleRemoveLogo()
      },
    })
  }

  async function handleRemoveLogo() {
    const previousLogoUrl = logoUrl
    const previousLogoWhiteUrl = logoWhiteUrl
    setRemovingLogo(true)
    setLogoUrl(null)
    setLogoWhiteUrl(null)
    setLogoReview(null)
    const result = await runSiteEditorAction("remove_logo", removeCompanyLogo, () => {
      setLogoUrl(previousLogoUrl)
      setLogoWhiteUrl(previousLogoWhiteUrl)
    }, "Couldn't remove that logo. Try again.")
    setRemovingLogo(false)
    if (!result) return
    if ("error" in result) {
      setLogoUrl(previousLogoUrl)
      setLogoWhiteUrl(previousLogoWhiteUrl)
      flashSaveError(result.error || "Couldn't remove that logo. Try again.")
    } else {
      flashSaveNotice("Logo removed. Found will use your business name.", publicSiteOrigin)
    }
  }

  async function saveBusinessField(field: "name" | "phone" | "email" | "city" | "state" | "address" | "zip", value: string) {
    const previousValue = businessInfo[field]
    const trimmed = value.trim()
    // Only validate non-empty input - clearing a field is always allowed.
    // Format checks are deliberately basic (not fully RFC-compliant email
    // parsing, not strict phone-country rules) - this exists to catch
    // obvious typos before they reach the public site, not to be a bulletproof
    // validator.
    if (trimmed && field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      flashSaveError("That doesn't look like a valid email.")
      return false
    }
    if (trimmed && field === "phone" && !/^\d{10,11}$/.test(trimmed.replace(/\D/g, ""))) {
      flashSaveError("That doesn't look like a valid phone number.")
      return false
    }
    setBusinessInfo(prev => ({ ...prev, [field]: value }))
    setSavingBizField(field)
    const result = await runSiteEditorAction(`save_business_${field}`, () => updateCompanyField(field, value), () => {
      setBusinessInfo(prev => ({ ...prev, [field]: previousValue }))
    }, "Couldn't save that. Try again.")
    setSavingBizField(null)
    if (!result) return false
    if (!("error" in result)) {
      setSavedBizField(field)
      setTimeout(() => setSavedBizField(null), 2200)
      return true
    }
    setBusinessInfo(prev => ({ ...prev, [field]: previousValue }))
    flashSaveError("Couldn't save that. Try again.")
    return false
  }

  // Shared sellable item catalog. Food sees Menu; retail/shop sees Products.
  type MenuCatData = { category: string; items: { name: string; description: string; price: string | null; photo_url?: string | null }[] }
  const [menuCats] = useState<MenuCatData[]>((initialConfig?.menu_items as MenuCatData[]) ?? [])
  const [servicesSearch, setServicesSearch] = useState("")
  const [menuSaved, setMenuSaved] = useState(false)

  const [isPending, startTransition] = useTransition()
  const sheetOpen = Boolean(editing || photoPickerSlot || editingService !== null || newService || confirmAction)

  // Edit My Site never shows the FOUND bar (approved Dec 12). The page's own
  // bars sit at the very top, so the old header offset is zero.
  useHideAppHeader()
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty("--found-header-h", "0px")
    return () => { root.style.removeProperty("--found-header-h") }
  }, [])

  useEffect(() => {
    if (!sheetOpen) return

    const body = document.body
    const root = document.documentElement
    const previousBodyOverflow = body.style.overflow
    const previousBodyOverscroll = body.style.overscrollBehavior
    const previousBodyPosition = body.style.position
    const previousBodyTop = body.style.top
    const previousBodyLeft = body.style.left
    const previousBodyRight = body.style.right
    const previousBodyWidth = body.style.width
    const previousRootOverflow = root.style.overflow
    const previousRootOverscroll = root.style.overscrollBehavior
    const previousRootHeight = root.style.height
    const scrollY = window.scrollY

    const updateVisualHeight = () => {
      root.style.setProperty("--found-visual-height", `${window.visualViewport?.height ?? window.innerHeight}px`)
    }

    updateVisualHeight()
    body.style.overflow = "hidden"
    body.style.overscrollBehavior = "none"
    body.style.position = "fixed"
    body.style.top = `-${scrollY}px`
    body.style.left = "0"
    body.style.right = "0"
    body.style.width = "100%"
    root.style.overflow = "hidden"
    root.style.overscrollBehavior = "none"
    root.style.height = "100%"
    window.visualViewport?.addEventListener("resize", updateVisualHeight)
    window.visualViewport?.addEventListener("scroll", updateVisualHeight)

    return () => {
      body.style.overflow = previousBodyOverflow
      body.style.overscrollBehavior = previousBodyOverscroll
      body.style.position = previousBodyPosition
      body.style.top = previousBodyTop
      body.style.left = previousBodyLeft
      body.style.right = previousBodyRight
      body.style.width = previousBodyWidth
      root.style.overflow = previousRootOverflow
      root.style.overscrollBehavior = previousRootOverscroll
      root.style.height = previousRootHeight
      root.style.removeProperty("--found-visual-height")
      window.visualViewport?.removeEventListener("resize", updateVisualHeight)
      window.visualViewport?.removeEventListener("scroll", updateVisualHeight)
      window.scrollTo(0, scrollY)
    }
  }, [sheetOpen])

  function handleEditorTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    editorTouchStartY.current = event.touches[0]?.clientY ?? 0
  }

  function handleEditorTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    const scrollable = target.closest("[data-found-editor-scrollable='true']") as HTMLElement | null
    if (!scrollable) {
      event.preventDefault()
      return
    }

    const currentY = event.touches[0]?.clientY ?? editorTouchStartY.current
    const deltaY = currentY - editorTouchStartY.current
    const atTop = scrollable.scrollTop <= 0
    const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1
    if ((atTop && deltaY > 0) || (atBottom && deltaY < 0)) event.preventDefault()
  }
  const publicSiteOrigin = getPublicSiteOrigin(company.slug, (config?.custom_domain as string | null | undefined) ?? null)
  const publicSiteHost = publicSiteOrigin.replace(/^https?:\/\//, "")
  const siteIconChoice = siteIconUrl?.includes("/site-icons/") && siteIconUrl.includes("/initials-")
    ? "initials"
    : siteIconUrl
      ? "upload"
      : logoUrl || logoWhiteUrl
        ? "logo"
        : "initials"
  const currentSiteIconUrl = siteIconUrl || logoUrl || logoWhiteUrl || null
  const currentSiteIconInitials = siteIconInitials(businessInfo.name || company.name)
  const effectiveAddons = getEffectiveAddons(plan, activeAddons, includedAddonSlug, disabledAddons)
  // Every add-on the owner actually has, however they got it (bundled free
  // with Business, Pro's one free pick, or a real paid purchase), so the
  // Features view can offer a plain show/hide toggle for each - paid ones
  // get a billing note, free ones don't (see SiteFeatureVisibilityPanel).
  const featureRows = effectiveAddons
    .map(slug => {
      const def = ALL_ADDONS.find(a => a.slug === slug)
      if (!def) return null
      return { slug: def.slug, label: def.label, description: def.description, price: def.price, isPaid: activeAddons.includes(slug) }
    })
    .filter((f): f is NonNullable<typeof f> => !!f)
  const isFoodCatalog = industryCategory === "food" || industryCategory === "home_based_food"
  const isShopCatalog = effectiveAddons.includes("shopping_cart")
  const showCatalog = isFoodCatalog || isShopCatalog
  const catalogCopy = isFoodCatalog
    ? {
        pageLabel: "Menu Page",
        href: `${publicSiteOrigin}/menu`,
        liveLabel: "View live menu",
        savedLabel: "Saved",
        addCategoryLabel: "Add a menu category",
        categoryPlaceholder: "e.g. Tacos, Plates, Drinks...",
        addItemLabel: "Add menu item",
        sheetAddLabel: "Add Menu Item",
        sheetEditLabel: "Edit Menu Item",
        itemPlaceholder: "Menu item name *",
        descriptionPlaceholder: "Description (optional) - ingredients, allergens, what makes it special...",
        photoHelp: "Food photos help customers choose faster. If you skip one, the live menu card becomes text-only.",
        descHelp: "On the live menu, descriptions are shortened for quick scanning. Put the strongest detail first.",
        saveLabel: "Save to Menu",
      }
    : {
        pageLabel: "Products",
        href: `${publicSiteOrigin}/shop`,
        liveLabel: "View live shop",
        savedLabel: "Saved",
        addCategoryLabel: "Add a product category",
        categoryPlaceholder: "e.g. Shirts, Hats, Featured...",
        addItemLabel: "Add product",
        sheetAddLabel: "Add Product",
        sheetEditLabel: "Edit Product",
        itemPlaceholder: "Product name *",
        descriptionPlaceholder: "Description (optional) - size, material, pickup, shipping, or what makes it special...",
        photoHelp: "Product photos help customers decide faster. If you skip one, the shop card stays text-first.",
        descHelp: "Keep this short. Customers see the first lines before they open the product.",
        saveLabel: "Save Product",
      }

  function startEdit(field: string, value: string) {
    setEditing(field)
    setEditValue(value)
  }

  async function saveEdit(field: string) {
    const value = editValue.trim()
    if (!value) return
    const polishedValue = polishWebsiteField(field, value)
    const previousValue = config[field]
    setConfig(prev => ({ ...prev, [field]: polishedValue }))
    setEditing(null)
    setSaved(field)
    setTimeout(() => setSaved(null), 2500)
    const result = await runSiteEditorAction(`save_text_${field}`, () => updateSiteField(field, polishedValue), () => {
      setConfig(prev => ({ ...prev, [field]: previousValue }))
      setSaved(null)
    })
    if (!result) return
    if (result && "error" in result) {
      setConfig(prev => ({ ...prev, [field]: previousValue }))
      setSaved(null)
      flashSaveError()
    } else {
      const liveUpdate = getTextFieldLiveUpdate(field)
      if (liveUpdate) flashSaveNotice(liveUpdate.message, liveUpdate.url)
    }
  }

  function saveConfigField(field: string, value: unknown) {
    const previousValue = config[field]
    setConfig(prev => ({ ...prev, [field]: value }))
    setSaved(field)
    setTimeout(() => setSaved(null), 2500)
    startTransition(async () => {
      const result = await runSiteEditorAction(`save_config_${field}`, () => updateSiteField(field, value), () => {
        setConfig(prev => ({ ...prev, [field]: previousValue }))
        setSaved(null)
      })
      if (!result) return
      if (result && "error" in result) {
        setConfig(prev => ({ ...prev, [field]: previousValue }))
        setSaved(null)
        flashSaveError()
      }
    })
  }

  function saveAnnouncementButtonAction(target: { label: string; href: string }) {
    const updates = {
      announcement_cta_href: target.href,
    }
    const previousHref = config.announcement_cta_href
    setConfig(prev => ({ ...prev, ...updates }))
    setSaved("announcement_cta_href")
    setTimeout(() => setSaved(null), 2500)
    startTransition(async () => {
      const results = await runSiteEditorAction("save_featured_update_button", () => Promise.all([
        updateSiteField("announcement_cta_href", target.href),
      ]), () => {
        setConfig(prev => ({ ...prev, announcement_cta_href: previousHref }))
        setSaved(null)
      })
      if (!results) return
      if (results.some(result => result && "error" in result)) {
        setConfig(prev => ({ ...prev, announcement_cta_href: previousHref }))
        setSaved(null)
        flashSaveError()
      } else {
        flashSaveNotice("Special or news button was saved.", publicSiteOrigin)
      }
    })
  }

  function toggleFeaturedUpdate() {
    if (announcementEnabled) {
      saveConfigField("announcement_enabled", false)
      return
    }

    const updates: Record<string, unknown> = { announcement_enabled: true }
    if (isGenericFeaturedCopy(config.announcement_title)) updates.announcement_title = announcementDefault.title
    if (isGenericFeaturedCopy(config.announcement_body)) updates.announcement_body = announcementDefault.body
    if (isGenericFeaturedCopy(config.announcement_cta_label)) updates.announcement_cta_label = announcementDefault.label
    if (!String(config.announcement_cta_href ?? "").trim()) updates.announcement_cta_href = announcementDefault.href

    const previousValues: Record<string, unknown> = {}
    Object.keys(updates).forEach(field => { previousValues[field] = config[field] })

    setConfig(prev => ({ ...prev, ...updates }))
    setSaved("announcement_enabled")
    setTimeout(() => setSaved(null), 2500)
    startTransition(async () => {
      const results = await runSiteEditorAction("toggle_featured_update", () => Promise.all(Object.entries(updates).map(([field, value]) => updateSiteField(field, value))), () => {
        setConfig(prev => ({ ...prev, ...previousValues }))
        setSaved(null)
      })
      if (!results) return
      if (results.some(r => r && "error" in r)) {
        setConfig(prev => ({ ...prev, ...previousValues }))
        setSaved(null)
        flashSaveError()
      }
    })
  }
  async function handleRegenerate(section: Section) {
    setRegenerating(section)
    const result = await runSiteEditorAction(`regenerate_${section}`, () => regenerateSection(section), undefined, "Couldn't rewrite that section. Try again.")
    if (!result) {
      setRegenerating(null)
      return
    }
    if (result.success && result.updates) {
      setConfig(prev => ({ ...prev, ...result.updates }))
      if (result.usedFallback) flashSaveNotice("AI rewrite hit a hiccup - used a starter template instead. Feel free to try again.")
    } else {
      flashSaveError("error" in result ? result.error : "Couldn't rewrite that section. Try again.")
    }
    setRegenerating(null)
  }

  async function saveService(index: number, name: string, description: string) {
    const previousServices = (config.services as Array<{name:string;description:string}>) ?? []
    const services = [...previousServices]
    services[index] = { name, description }
    const polishedServices = polishServices(services, { businessName: company.name, industry: industryCategory, subIndustry: company.sub_industry })
    setConfig(prev => ({ ...prev, services: polishedServices }))
    setEditingService(null)
    startTransition(async () => {
      const result = await runSiteEditorAction("save_service", () => updateSiteField("services", polishedServices), () => {
        setConfig(prev => ({ ...prev, services: previousServices }))
      }, "Couldn't save that service. Try again.")
      if (!result) return
      if (result && "error" in result) {
        setConfig(prev => ({ ...prev, services: previousServices }))
        flashSaveError("Couldn't save that service. Try again.")
      } else {
        flashSaveNotice("Services were saved.", getPhotoSlotPublicUrl("services"))
      }
    })
  }

  async function removeService(index: number) {
    const previousServices = (config.services as Array<{name:string;description:string}>) ?? []
    const services = [...previousServices]
    services.splice(index, 1)
    setConfig(prev => ({ ...prev, services }))
    startTransition(async () => {
      const result = await runSiteEditorAction("remove_service", () => updateSiteField("services", services), () => {
        setConfig(prev => ({ ...prev, services: previousServices }))
      }, "Couldn't remove that service. Try again.")
      if (!result) return
      if (result && "error" in result) {
        setConfig(prev => ({ ...prev, services: previousServices }))
        flashSaveError("Couldn't remove that service. Try again.")
      } else {
        flashSaveNotice("Services were saved.", getPhotoSlotPublicUrl("services"))
      }
    })
  }

  async function addService(nameArg?: string, descArg?: string) {
    const newName = (nameArg ?? newServiceName).trim()
    const newDesc = (descArg ?? newServiceDesc).trim()
    if (!newName) return
    const previousServices = (config.services as Array<{name:string;description:string}>) ?? []
    const services = [...previousServices]
    services.push({ name: newName, description: newDesc })
    const polishedServices = polishServices(services, { businessName: company.name, industry: industryCategory, subIndustry: company.sub_industry })
    setConfig(prev => ({ ...prev, services: polishedServices }))
    setNewService(false)
    setNewServiceName("")
    setNewServiceDesc("")
    startTransition(async () => {
      const result = await runSiteEditorAction("add_service", () => updateSiteField("services", polishedServices), () => {
        setConfig(prev => ({ ...prev, services: previousServices }))
      }, "Couldn't add that service. Try again.")
      if (!result) return
      if (result && "error" in result) {
        setConfig(prev => ({ ...prev, services: previousServices }))
        flashSaveError("Couldn't add that service. Try again.")
      } else {
        flashSaveNotice("Services were saved.", getPhotoSlotPublicUrl("services"))
      }
    })
  }

  async function saveIntent(intent: string) {
    if (intent === activeIntent) return
    const previousIntent = activeIntent
    setActiveIntent(intent)
    setSavingIntent(true)
    const result = await runSiteEditorAction("save_primary_action", async () => {
      const intentResult = await updatePrimaryIntent(intent)
      const overrideResult = await updatePrimaryActionOverride(null)
      return [intentResult, overrideResult]
    }, () => setActiveIntent(previousIntent))
    setSavingIntent(false)
    if (!result) return
    if (result.some(r => r && "error" in r)) {
      setActiveIntent(previousIntent)
      flashSaveError()
      return
    }
    setIntentSaved(true)
    setTimeout(() => setIntentSaved(false), 2500)
  }

  async function saveLayout(key: string | null) {
    if (key === activeLayout) return
    const previousLayout = activeLayout
    setActiveLayout(key)
    setSavingLayout(true)
    const result = await runSiteEditorAction("save_layout", () => updateLayoutOverride(key), () => setActiveLayout(previousLayout))
    setSavingLayout(false)
    if (!result) return
    if (result && "error" in result) {
      setActiveLayout(previousLayout)
      flashSaveError()
      return
    }
    setDesignChangeCount(c => c + 1)
  }

  async function saveColor(hex: string) {
    const normalized = hex.trim()
    if (!/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setHexError("Enter a valid color like #2E7D32")
      return
    }
    setHexError(null)
    setCustomHex(normalized)
    if (normalized.toLowerCase() === activeColor.toLowerCase()) return
    const previousColor = activeColor
    setActiveColor(normalized)
    setSavingColor(true)
    const result = await runSiteEditorAction("save_color", () => updatePrimaryColor(normalized), () => setActiveColor(previousColor))
    setSavingColor(false)
    if (!result) return
    if (result && "error" in result) {
      setActiveColor(previousColor)
      setHexError(result.error)
      return
    }
    setDesignChangeCount(c => c + 1)
  }

  async function fetchLogoColors() {
    setDetectingLogoColors(true)
    setLogoColorError(null)
    const result = await runSiteEditorAction("detect_logo_colors", detectLogoColors, undefined, "Couldn't read that logo. Try again.")
    setDetectingLogoColors(false)
    if (!result) return
    if ("error" in result) {
      setLogoColorError(result.error)
      return
    }
    if (result.colors.length === 0) {
      setLogoColorError("Couldn't find a strong color in your logo - try one below.")
      return
    }
    setLogoColors(result.colors)
  }

  async function saveNavbarDarkChoice(dark: boolean) {
    if (dark === activeNavbarDark) return
    const previousNavbarDark = activeNavbarDark
    setActiveNavbarDark(dark)
    setSavingNavbarDark(true)
    const result = await runSiteEditorAction("save_navbar_style", () => updateNavbarDark(dark), () => setActiveNavbarDark(previousNavbarDark))
    setSavingNavbarDark(false)
    if (!result) return
    if (result && "error" in result) {
      setActiveNavbarDark(previousNavbarDark)
      flashSaveError()
      return
    }
    setDesignChangeCount(c => c + 1)
  }

  function handleAssignPhoto(photoId: string, section: PhotoSlot | null) {
    const photo = localPhotos.find(p => p.id === photoId)
    const previousPhotos = localPhotos
    const previousConfig = config
    if (section === "hero" && photo) {
      const current = Array.isArray(config.hero_images) ? (config.hero_images as string[]) : []
      if (isVideoMedia(photo.url, photo.mime_type)) {
        setConfig(prev => ({ ...prev, hero_video_url: photo.url, hero_image_url: null }))
      } else {
        const heroImages = [photo.url, ...current.filter(url => url !== photo.url)]
        setConfig(prev => ({ ...prev, hero_image_url: photo.url, hero_video_url: null, hero_images: heroImages }))
      }
    }
    if (section && section !== "gallery") setPhotoPickerSlot(null)
    startTransition(async () => {
      const result = await runSiteEditorAction("assign_photo", () => assignPhotoToSection(photoId, section), () => {
        setLocalPhotos(previousPhotos)
        setConfig(previousConfig)
      }, "Couldn't update that photo. Try again.")
      if (!result) return
      if (result && "error" in result) {
        setLocalPhotos(previousPhotos)
        setConfig(previousConfig)
        flashSaveError("Couldn't update that photo. Try again.")
      } else if (section) {
        if (isPhotoPlacementResult(result)) setLocalPhotos(prev => mergePhotoPlacement(prev, result.photo, result.clearedPhotoIds))
        flashSaveNotice(getPhotoSlotSaveNotice(section), getPhotoSlotPublicUrl(section))
      }
    })
  }

  // Gallery is independent of website_section on purpose - a photo can be
  // BOTH a primary slot (hero/about/etc.) AND in the gallery strip at the
  // same time. Team-approved: photos should be reusable across slots,
  // gallery specifically since it's the one slot meant to hold several.
  function handleToggleGallery(photoId: string, include: boolean) {
    const previousPhotos = localPhotos
    setLocalPhotos(prev => prev.map(p => p.id === photoId ? { ...p, in_gallery: include } : p))
    startTransition(async () => {
      const result = await runSiteEditorAction("toggle_gallery_photo", () => toggleGalleryPhoto(photoId, include), () => setLocalPhotos(previousPhotos), "Couldn't update that photo. Try again.")
      if (!result) return
      if (result && "error" in result) {
        setLocalPhotos(previousPhotos)
        flashSaveError("Couldn't update that photo. Try again.")
      } else {
        flashSaveNotice(include ? getPhotoSlotSaveNotice("gallery") : getPhotoSlotSaveNotice("gallery", "removed"), getPhotoSlotPublicUrl("gallery"))
      }
    })
  }

  // Adding several photos at once saves them together and shows ONE
  // confirmation, not one per photo.
  function handleAddManyToGallery(ids: string[]) {
    if (!ids.length) return
    const previousPhotos = localPhotos
    const idSet = new Set(ids)
    setLocalPhotos(prev => prev.map(p => idSet.has(p.id) ? { ...p, in_gallery: true } : p))
    startTransition(async () => {
      const results = await runSiteEditorAction("add_gallery_photos", () => Promise.all(ids.map(id => toggleGalleryPhoto(id, true))), () => setLocalPhotos(previousPhotos), "Couldn't add those photos. Try again.")
      if (!results) return
      const failed = new Set(ids.filter((_, i) => results[i] && "error" in (results[i] as object)))
      if (failed.size) {
        setLocalPhotos(prev => prev.map(p => failed.has(p.id) ? { ...p, in_gallery: false } : p))
        flashSaveError(failed.size === ids.length ? "Couldn't add those photos. Try again." : `${ids.length - failed.size} added. ${failed.size} didn't save, try those again.`)
      } else {
        flashSaveNotice(`${ids.length} photo${ids.length === 1 ? " is" : "s are"} now on your website.`, getPhotoSlotPublicUrl("gallery"))
      }
    })
  }

  function handleClearAllGallery() {
    const galleryIds = localPhotos.filter(p => p.in_gallery).map(p => p.id)
    const previousPhotos = localPhotos
    setLocalPhotos(prev => prev.map(p => p.in_gallery ? { ...p, in_gallery: false } : p))
    setPhotoPickerSlot(null)
    startTransition(async () => {
      const results = await runSiteEditorAction("clear_gallery", () => Promise.all(galleryIds.map(id => toggleGalleryPhoto(id, false))), () => setLocalPhotos(previousPhotos), "Couldn't remove those photos. Try again.")
      if (!results) return
      if (results.some(r => r && "error" in r)) {
        setLocalPhotos(previousPhotos)
        flashSaveError("Couldn't remove those photos. Try again.")
      } else if (galleryIds.length) {
        flashSaveNotice(getPhotoSlotSaveNotice("gallery", "removed"), getPhotoSlotPublicUrl("gallery"))
      }
    })
  }

  function handleClearPhotoSlot(slot: PhotoSlot) {
    const slotPhotoIds = localPhotos.filter(p => p.website_section === slot).map(p => p.id)
    const previousPhotos = localPhotos
    const previousConfig = config
    if (slot === "hero") {
      setLocalPhotos(prev => prev.map(p => p.website_section === "hero" ? { ...p, website_section: null } : p))
      setConfig(prev => ({ ...prev, hero_image_url: null, hero_video_url: null, hero_images: [] }))
      setPhotoPickerSlot(null)
      startTransition(async () => {
        const result = await runSiteEditorAction("clear_hero_photo", clearHeroPhoto, () => {
          setLocalPhotos(previousPhotos)
          setConfig(previousConfig)
        }, "Couldn't remove that photo. Try again.")
        if (!result) return
        if (result && "error" in result) {
          setLocalPhotos(previousPhotos)
          setConfig(previousConfig)
          flashSaveError("Couldn't remove that photo. Try again.")
        } else {
          flashSaveNotice(getPhotoSlotSaveNotice(slot, "removed"), getPhotoSlotPublicUrl(slot))
        }
      })
      return
    }
    setLocalPhotos(prev => prev.map(p => p.website_section === slot ? { ...p, website_section: null } : p))
    setPhotoPickerSlot(null)
    startTransition(async () => {
      const results = await runSiteEditorAction(`clear_${slot}_photo`, () => Promise.all(slotPhotoIds.map(id => assignPhotoToSection(id, null))), () => setLocalPhotos(previousPhotos), "Couldn't remove that photo. Try again.")
      if (!results) return
      if (results.some(r => r && "error" in r)) {
        setLocalPhotos(previousPhotos)
        flashSaveError("Couldn't remove that photo. Try again.")
      } else if (slotPhotoIds.length) {
        flashSaveNotice(getPhotoSlotSaveNotice(slot, "removed"), getPhotoSlotPublicUrl(slot))
      }
    })
  }

  const heroPhotos = localPhotos.filter(p => p.website_section === "hero")
  const aboutPhotos = localPhotos.filter(p => p.website_section === "about")
  const ctaPhotos = localPhotos.filter(p => p.website_section === "cta")
  const galleryPhotos = localPhotos.filter(p => p.in_gallery)
  const contactPhotos = localPhotos.filter(p => p.website_section === "contact")
  const announcementPhotos = localPhotos.filter(p => p.website_section === "announcement")
  const servicesPhotos = localPhotos.filter(p => p.website_section === "services")
  const catalogPhotos = localPhotos.filter(p => p.website_section === (isFoodCatalog ? "order" : "shop"))
  // What the About page's hero actually shows live - an owner override if
  // set, else the same auto-generated line the public page falls back to.
  // Previously this card showed about_text instead, which is really the
  // Story section further down the real page, not the hero.
  const aboutHeroSubtitleDefault = getAboutHeroSubtitle({ businessName: company.name, industry: industryCategory, subIndustry: company.sub_industry, city: company.city, state: company.state })
  // Services' real intro line - shares the homepage's "Supporting line"
  // field rather than having its own yet, so this shows what's really
  // there instead of a made-up placeholder.
  const servicesIntro = String(config.hero_subtitle || getIndustryDefaults(industryCategory, company.sub_industry).servicesIntro)
  const vocabServicesLabel = getVocab(company.sub_industry ?? null, industryCategory).servicesLabel
  // Photos already used as a primary slot (hero/about/etc.) still show up
  // as eligible for gallery - the two are independent now, so reusing a
  // great photo in both places is expected, not a conflict.
  const unassigned = localPhotos.filter(p => !p.website_section)
  // Photos inside a Job reach the website through that Job, so the Gallery
  // picker only offers loose photos.
  const galleryEligible = localPhotos.filter(p => !p.in_gallery && !p.album_id)
  // Found's example pictures fill the Gallery until the owner has 3 of their own.
  const OWN_GALLERY_GOAL = 3
  const showingExamples = stockImages.length > 0 && galleryPhotos.length < OWN_GALLERY_GOAL
  const pickerPhotos = localPhotos.filter(photo => !photoPickerSlot || canPlaceStockPhoto(photo.url, photoPickerSlot))
  const services = (config.services as Array<{name:string;description:string}>) ?? []
  const heroImage = heroPhotos[0]?.url ?? (config.hero_video_url as string) ?? (config.hero_image_url as string) ?? null
  const announcementEnabled = config.announcement_enabled === true
  const announcementStyleRaw = typeof config.announcement_style === "string" ? config.announcement_style : "default"
  const announcementStyle: AnnouncementStyle = (["default", "light", "dark", "accent", "image", "artwork"].includes(announcementStyleRaw) ? announcementStyleRaw : "default") as AnnouncementStyle
  const announcementImage = announcementPhotos[0]?.url ?? null
  const announcementTargets = [
    ...getAvailablePrimaryActions(industryCategory, effectiveAddons, company.phone, bookingCtaLabel)
      .map(action => ({
        label: action.label,
        href: getSiteCTAs(
          { industry_category: industryCategory, primary_intent: activeIntent, phone: company.phone, primary_action_override: action.key, booking_cta_label: bookingCtaLabel },
          effectiveAddons
        ).primary.href,
      })),
    { label: "Contact", href: "/contact" },
  ].filter((target, index, all) => all.findIndex(item => item.href === target.href) === index)
  const announcementNearbyCopy = [
    config.hero_title,
    config.hero_subtitle,
    config.about_preview,
    config.about_text,
    "From the shop",
    "A closer look at what they carry",
    "From the menu",
    "A taste of what is ready",
  ]
  const announcementDefault = getFeaturedUpdateDraft({
    name: company.name,
    industry_category: industryCategory,
    sub_industry: company.sub_industry ?? null,
    website_config: { ...(config as any), menu_items: menuCats, services } as any,
  }, announcementNearbyCopy, activeAddons) ?? { title: "A clear next step is ready.", body: "Visitors can see what matters now and move straight to the right action.", label: "Learn more", href: "/contact", eyebrow: "Featured update" }
  const announcementTitle = !isGenericFeaturedCopy(config.announcement_title) ? String(config.announcement_title).trim() : announcementDefault.title
  const announcementBody = !isGenericFeaturedCopy(config.announcement_body) ? String(config.announcement_body).trim() : announcementDefault.body
  const announcementLabel = !isGenericFeaturedCopy(config.announcement_cta_label) ? String(config.announcement_cta_label).trim() : announcementDefault.label
  const announcementHref = typeof config.announcement_cta_href === "string" && config.announcement_cta_href.trim() ? config.announcement_cta_href : announcementDefault.href
  const announcementIsLight = announcementStyle === "light"
  const announcementTextColor = announcementIsLight ? "#111111" : "white"
  const announcementMutedColor = announcementIsLight ? "rgba(0,0,0,0.62)" : "rgba(255,255,255,0.72)"
  const announcementSubtleColor = announcementIsLight ? "rgba(0,0,0,0.48)" : "rgba(255,255,255,0.48)"
  const announcementControlBorder = announcementIsLight ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.12)"
  const announcementUsesImage = announcementStyle === "image" && !isHighlightPhotoHref(config.announcement_cta_href)
  const announcementSelectedStyle = announcementStyle === "default" ? "dark" : announcementStyle
  const announcementContentHref = getSiteCTAs(
    { industry_category: industryCategory, primary_intent: activeIntent, phone: company.phone, primary_action_override: "content", booking_cta_label: bookingCtaLabel },
    effectiveAddons
  ).primary.href
  const mainButtonLabel = getSiteCTAs(
    { industry_category: industryCategory, primary_intent: activeIntent, phone: company.phone, primary_action_override: null, booking_cta_label: bookingCtaLabel },
    effectiveAddons
  ).primary.label
  const announcementPageTargets = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: vocabServicesLabel, href: announcementContentHref },
    { label: bookingCtaLabel || "Booking", href: "/book" },
    { label: "Gallery", href: "/gallery" },
    { label: "Contact", href: "/contact" },
  ].filter((target, index, all) => all.findIndex(item => item.href === target.href) === index)
  const announcementResolvedHref = resolveHighlightHref(announcementHref, {
    industry_category: industryCategory, phone: company.phone, booking_cta_label: bookingCtaLabel,
  }, effectiveAddons, announcementContentHref)
  const announcementLookOptions: { value: AnnouncementStyle; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "accent", label: "Accent" },
    { value: "image", label: "Photo" },
  ]
  const activeLayoutType = getLayout(industryCategory, vibe, activeLayout)
  const photoSections = getSitePhotoSections({
    config,
    industryCategory,
    subIndustry: company.sub_industry,
    businessName: company.name,
    layout: activeLayoutType,
    isFoodCatalog,
  })
  const ctaSection = photoSections.cta
  const photoSlots: { slot: PhotoSlot; label: string; helper: string; photos: Photo[] }[] = [
    { slot: "hero", label: photoSections.hero.title, helper: photoSections.hero.helper, photos: heroPhotos },
    { slot: "about", label: photoSections.about.title, helper: photoSections.about.helper, photos: aboutPhotos },
    { slot: "cta", label: photoSections.cta.title, helper: photoSections.cta.helper, photos: ctaPhotos },
    { slot: "gallery", label: photoSections.gallery.title, helper: photoSections.gallery.helper, photos: galleryPhotos },
    ...getIndependentHeaderSlots({ industry_category: industryCategory, primary_intent: activeIntent, phone: company.phone, booking_cta_label: bookingCtaLabel }, effectiveAddons,
      localPhotos.map(photo => photo.website_section).filter((slot): slot is string => Boolean(slot))).map(slot => ({
      slot, label: photoSections[slot].title, helper: photoSections[slot].helper, photos: localPhotos.filter(photo => photo.website_section === slot),
    })),
    { slot: "announcement", label: photoSections.announcement.title, helper: photoSections.announcement.helper, photos: announcementPhotos },
    { slot: "contact", label: photoSections.contact.title, helper: photoSections.contact.helper, photos: contactPhotos },
    { slot: "services", label: photoSections.services.title, helper: photoSections.services.helper, photos: servicesPhotos },
    { slot: isFoodCatalog ? "order" : "shop", label: isFoodCatalog ? photoSections.order.title : photoSections.shop.title, helper: isFoodCatalog ? photoSections.order.helper : photoSections.shop.helper, photos: catalogPhotos },
  ]
  function getTextFieldLiveUpdate(field: string) {
    const homeUrl = publicSiteOrigin
    const aboutUrl = `${publicSiteOrigin}/about`
    const contactUrl = `${publicSiteOrigin}/contact`
    switch (field) {
      case "hero_title":
        return { message: "Homepage headline was saved.", url: homeUrl }
      case "hero_subtitle":
        return { message: "Homepage supporting line was saved.", url: homeUrl }
      case "tagline":
        return { message: "Homepage tagline was saved.", url: homeUrl }
      case "cta_headline":
        return { message: "Bottom homepage text was saved.", url: homeUrl }
      case "about_text":
        return { message: "About story was saved.", url: aboutUrl }
      case "about_hero_subtitle":
        return { message: "About page intro was saved.", url: aboutUrl }
      case "contact_eyebrow":
        return { message: "Contact label was saved.", url: contactUrl }
      case "contact_title":
        return { message: "Contact headline was saved.", url: contactUrl }
      case "contact_subtitle":
        return { message: "Contact supporting line was saved.", url: contactUrl }
      case "contact_form_title":
        return { message: "Contact form headline was saved.", url: contactUrl }
      case "contact_form_subtitle":
        return { message: "Contact form supporting line was saved.", url: contactUrl }
      case "announcement_title":
        return { message: "Special or news headline was saved.", url: homeUrl }
      case "announcement_body":
        return { message: "Special or news message was saved.", url: homeUrl }
      case "announcement_cta_label":
        return { message: "Special or news button was saved.", url: homeUrl }
      case "announcement_cta_href":
        return { message: "Special or news link was saved.", url: homeUrl }
      default:
        return null
    }
  }

  function getPhotoSlotSaveNotice(slot: PhotoSlot, action: "saved" | "removed" = "saved") {
    const label = getPhotoSlotOwnerLabel(slot)
    return action === "removed" ? `${label} was removed.` : `${label} was saved.`
  }

  function getPhotoSlotOwnerLabel(slot: PhotoSlot) {
    switch (slot) {
      case "hero":
        return "Homepage photo"
      case "about":
        return "About page photo"
      case "cta":
        return "Bottom homepage photo"
      case "gallery":
        return "Gallery photos"
      case "announcement":
        return "Special or news photo"
      case "contact":
        return "Contact page photo"
      case "services":
        return "Services page photo"
      case "shop":
        return "Shop page photo"
      case "order":
        return "Online ordering photo"
      case "gallery_hero":
      case "book":
      case "estimate":
      case "menu":
        return photoSections[slot].title
    }
  }

  function getPhotoSlotPageLabel(slot: PhotoSlot) {
    switch (slot) {
      case "hero":
      case "cta":
      case "announcement":
        return "Home"
      case "about":
        return "About"
      case "contact":
        return "Contact"
      case "services":
        return "Services"
      case "gallery":
      case "gallery_hero":
        return "Gallery"
      case "book":
        return "Booking"
      case "estimate":
        return "Estimate"
      case "menu":
        return "Menu"
      case "shop":
        return "Shop"
      case "order":
        return "Online ordering"
    }
  }

  function getPhotoSlotPublicUrl(slot: PhotoSlot) {
    switch (slot) {
      case "about":
        return `${publicSiteOrigin}/about`
      case "contact":
        return `${publicSiteOrigin}/contact`
      case "services":
        return `${publicSiteOrigin}/services`
      case "gallery":
      case "gallery_hero":
        return `${publicSiteOrigin}/gallery`
      case "book":
      case "estimate":
      case "menu":
        return `${publicSiteOrigin}/${slot}`
      case "shop":
        return `${publicSiteOrigin}/shop`
      case "order":
        return `${publicSiteOrigin}/order`
      default:
        return publicSiteOrigin
    }
  }

  const catalogTileLabel = isFoodCatalog ? "Menu" : "Shop"
  const servicesPageLabel = industryCategory === "retail" || industryCategory === "makers_crafts" ? "Products & Services" : "Services"

  // Lateral quick-nav between the "Pages" sections, so owners can jump
  // Home -> About -> Contact etc. without detouring back through the hub.
  const pagesNavItems: { view: View; label: string }[] = [
    { view: "home", label: "Home" },
    { view: "about", label: "About" },
    { view: "contact", label: "Contact" },
    ...(showCatalog ? [{ view: "catalog" as View, label: catalogTileLabel }] : []),
    ...(!isFoodCatalog ? [{ view: "services" as View, label: servicesPageLabel }] : []),
    { view: "photos", label: "Gallery" },
  ]

  // The Special or news editor lives in the Home page view and in its own
  // "Post a special or news" screen from the hub, so it's built once here.
  const featuredUpdateBlock = (
    <>
      <div id="featured-update" style={{ padding: "0 20px" }}>
        {announcementEnabled && isLastResortFeaturedTitle(announcementTitle) && (
          <div style={{ marginBottom: 12, padding: "12px 14px", borderRadius: 14, backgroundColor: `${GREEN}14`, border: `1px solid ${GREEN}40`, fontSize: 14, lineHeight: 1.45, color: "rgba(255,255,255,0.82)" }}>
            Write your own headline to show this on your site. Until then, customers won&apos;t see it.
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start", marginBottom: 14 }}>
          <div>
            <div style={{ ...TYPE.caption, color: GREEN, marginBottom: 8 }}>Special or news</div>
            <h2 style={{ margin: 0, ...TYPE.title, color: "white" }}>Show what matters right now.</h2>
            <p style={{ margin: "6px 0 0", ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.45 }}>
              Put one sale, product drop, event, or booking push below the first screen customers see.
            </p>
          </div>
          <button disabled={highlightBusy || isPending} onClick={toggleFeaturedUpdate} style={{ padding: "10px 14px", borderRadius: 999, border: `1px solid ${announcementEnabled ? GREEN + "55" : "rgba(255,255,255,0.12)"}`, backgroundColor: announcementEnabled ? `${GREEN}18` : "rgba(255,255,255,0.06)", color: announcementEnabled ? GREEN : "rgba(255,255,255,0.72)", fontWeight: 900, cursor: "pointer", whiteSpace: "nowrap" }}>
            {announcementEnabled ? "On" : "Off"}
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column" as const, gap: 10, borderRadius: 26, overflow: "hidden", border: `1px solid ${announcementEnabled ? GREEN + "33" : "rgba(255,255,255,0.1)"}`, backgroundColor: "rgba(255,255,255,0.035)", paddingBottom: 14, opacity: announcementEnabled ? 1 : 0.62 }}>
          <div style={{ overflow: "hidden", background: announcementStyle === "light" ? "#f6f7f4" : announcementStyle === "accent" ? `linear-gradient(145deg, ${GREEN}26, rgba(255,255,255,0.05))` : "linear-gradient(145deg, rgba(50,208,116,0.11), rgba(255,255,255,0.045))", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            {announcementUsesImage ? (
              <div style={{ minHeight: 250, position: "relative", overflow: "hidden", backgroundColor: "rgba(255,255,255,0.06)" }}>
                {announcementImage ? (
                  isVideoMedia(announcementImage) ? <VideoPreviewTile src={announcementImage} poster={localPhotos.find(p => p.url === announcementImage)?.poster_url} photoId={localPhotos.find(p => p.url === announcementImage)?.id} /> : <img src={announcementImage} alt="" style={{ width: "100%", height: "100%", minHeight: 250, objectFit: "cover" }} />
                ) : (
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, #1a2a1a 0%, #0d1a0d 50%, #080A09 100%)" }}/>
                )}
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(8,10,9,0.12) 0%, rgba(8,10,9,0.78) 100%)" }}/>
                {!isHighlightPhotoHref(config.announcement_cta_href) && <PhotoEditBadge onClick={() => setPhotoPickerSlot("announcement")} />}
                <div style={{ position: "absolute", left: 18, right: 18, bottom: 18 }}>
                  <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.78)", marginBottom: 8 }}>Live preview</div>
                  <h3 style={{ margin: 0, fontSize: 28, lineHeight: 1.05, fontWeight: 900, color: "white", letterSpacing: 0 }}>{announcementTitle}</h3>
                  <p style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.45, color: "rgba(255,255,255,0.78)" }}>{announcementBody}</p>
                  <div style={{ marginTop: 14, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "10px 14px", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.18)", color: "white", fontSize: 13, fontWeight: 900 }}>
                    {announcementLabel}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ position: "relative", padding: 18 }}>
                {!isHighlightPhotoHref(config.announcement_cta_href) && <PhotoEditBadge onClick={() => setPhotoPickerSlot("announcement")} />}
                <div style={{ ...TYPE.caption, color: GREEN, marginBottom: 10 }}>Live preview</div>
                <h3 style={{ margin: 0, fontSize: 28, lineHeight: 1.05, fontWeight: 900, color: announcementTextColor, letterSpacing: 0 }}>{announcementTitle}</h3>
                <p style={{ margin: "12px 0 0", fontSize: 16, lineHeight: 1.5, color: announcementMutedColor }}>{announcementBody}</p>
                <div style={{ marginTop: 16, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "10px 14px", borderRadius: 999, backgroundColor: announcementStyle === "light" ? GREEN : "rgba(255,255,255,0.1)", border: `1px solid ${announcementStyle === "light" ? GREEN : announcementControlBorder}`, color: announcementStyle === "light" ? "#07130d" : announcementTextColor, fontSize: 13, fontWeight: 900 }}>
                  {announcementLabel}
                </div>
                {announcementImage && !isHighlightPhotoHref(config.announcement_cta_href) && (
                  <p style={{ margin: "12px 44px 0 0", fontSize: 12, lineHeight: 1.35, color: announcementSubtleColor, fontWeight: 700 }}>
                    Photo is saved for this update, but this look does not show photos. Choose Image below to use it.
                  </p>
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column" as const, gap: 10, padding: "4px 14px 0" }}>
            <button onClick={() => startEdit("announcement_title", announcementTitle)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", padding: 14, borderRadius: 18, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.045)", color: "white", textAlign: "left", cursor: "pointer" }}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 5 }}>Headline</span>
                <span style={{ display: "block", fontSize: 16, fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 320 }}>{announcementTitle}</span>
              </span>
              <span style={{ color: GREEN, fontSize: 13, fontWeight: 900, flexShrink: 0 }}>Edit</span>
            </button>
            <button onClick={() => startEdit("announcement_body", announcementBody)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", padding: 14, borderRadius: 18, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.045)", color: "white", textAlign: "left", cursor: "pointer" }}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 5 }}>Supporting line</span>
                <span style={{ display: "block", fontSize: 14, lineHeight: 1.35, color: "rgba(255,255,255,0.72)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 320 }}>{announcementBody}</span>
              </span>
              <span style={{ color: GREEN, fontSize: 13, fontWeight: 900, flexShrink: 0 }}>Edit</span>
            </button>
          </div>

          <div style={{ margin: "0 14px", padding: 14, borderRadius: 18, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.045)" }}>
            <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 5 }}>Button action</div>
            <div style={{ fontSize: 12, lineHeight: 1.35, color: "rgba(255,255,255,0.48)", marginBottom: 10 }}>Choose what happens when customers tap the button.</div>
            <div role="group" aria-label="Button destination" className="mb-3 flex gap-2">
              {(["page", "photo"] as const).map(mode => <button type="button" key={mode} aria-pressed={announcementDestination === mode}
                disabled={highlightBusy || isPending} onClick={() => setAnnouncementDestination(mode)}
                className={`min-h-11 rounded-lg border px-4 text-sm ${announcementDestination === mode ? "border-[#32D074] text-[#32D074]" : "border-white/15 text-white/70"}`}>
                {mode === "page" ? "Page" : "Photo"}
              </button>)}
            </div>
            {announcementDestination === "page" ? <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
              {announcementTargets.map(target => (
                <button key={target.href} onClick={() => saveAnnouncementButtonAction(target)} style={{ minWidth: 0, padding: "10px 12px", borderRadius: 999, border: `1px solid ${announcementResolvedHref === target.href ? GREEN + "66" : "rgba(255,255,255,0.12)"}`, backgroundColor: announcementResolvedHref === target.href ? `${GREEN}1f` : "rgba(255,255,255,0.04)", color: announcementResolvedHref === target.href ? GREEN : "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 900, cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {target.label}
                </button>
              ))}
              <button onClick={() => setAnnouncementPagePickerOpen(true)} style={{ minWidth: 0, padding: "10px 12px", borderRadius: 999, border: `1px solid ${announcementHref.startsWith("http") ? GREEN + "66" : "rgba(255,255,255,0.12)"}`, backgroundColor: announcementHref.startsWith("http") ? `${GREEN}1f` : "rgba(255,255,255,0.04)", color: announcementHref.startsWith("http") ? GREEN : "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 900, cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                Other page
              </button>
            </div>
            </> : <HomepageHighlightEditor
              companyName={company.name}
              photos={localPhotos.filter(photo => canPlaceStockPhoto(photo.url, "announcement"))}
              enabled={announcementEnabled && isHighlightPhotoHref(config.announcement_cta_href)}
              currentImage={isHighlightPhotoHref(config.announcement_cta_href) ? announcementImage : null}
              showTurnOff={false}
              publishPhoto={input => publishAnnouncementPhoto({ ...input, expectedHref: typeof config.announcement_cta_href === "string" ? config.announcement_cta_href : null })}
              onUploaded={photo => setLocalPhotos(previous => previous.some(item => item.id === photo.id) ? previous : [photo, ...previous])}
              onBusyChange={setHighlightBusy}
              onPublished={result => {
                setLocalPhotos(previous => mergePhotoPlacement(previous, result.photo, result.clearedPhotoIds))
                setConfig(previous => ({ ...previous, announcement_enabled: true, announcement_cta_href: ANNOUNCEMENT_PHOTO_HREF,
                  announcement_style: result.style ?? "default" }))
                flashSaveNotice("Announcement photo published.", publicSiteOrigin)
              }}
              onDisabled={() => {}}
            />}
            <button onClick={() => startEdit("announcement_cta_label", announcementLabel)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", marginTop: 12, padding: 14, borderRadius: 16, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.045)", color: "white", textAlign: "left", cursor: "pointer" }}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 5 }}>Button words</span>
                <span style={{ display: "block", fontSize: 16, fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 320 }}>{announcementLabel}</span>
                <span style={{ display: "block", marginTop: 4, fontSize: 12, color: "rgba(255,255,255,0.48)", fontWeight: 800 }}>Change what customers see on the button.</span>
              </span>
              <span style={{ color: GREEN, fontSize: 13, fontWeight: 900, flexShrink: 0 }}>Edit</span>
            </button>
          </div>

          <div style={{ margin: "0 14px", padding: 14, borderRadius: 18, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.045)" }}>
            <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 4 }}>Look</div>
            <div style={{ fontSize: 12, lineHeight: 1.35, color: "rgba(255,255,255,0.48)", marginBottom: 10 }}>Choose how it looks on your homepage.</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {announcementLookOptions.map(style => (
                <button key={style.value} disabled={highlightBusy || isPending || (style.value === "image" && (announcementDestination === "photo" || isHighlightPhotoHref(config.announcement_cta_href)))} onClick={() => saveConfigField("announcement_style", style.value)} style={{ padding: "9px 12px", borderRadius: 999, border: `1px solid ${announcementSelectedStyle === style.value ? GREEN + "66" : "rgba(255,255,255,0.12)"}`, backgroundColor: announcementSelectedStyle === style.value ? `${GREEN}1f` : "rgba(255,255,255,0.04)", color: announcementSelectedStyle === style.value ? GREEN : "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 900, cursor: "pointer" }}>
                  {style.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )

  // Hub: "What do you want to update?" Plain jobs instead of a map of pages.
  const logoNameOnly = Boolean((config as { logo_name_only?: boolean | null }).logo_name_only) || nameOnlyChosen
  const useNameInsteadOfLogo = async () => {
    setNameOnlyChosen(true)
    const result = await updateSiteField("logo_name_only", true)
    if (result && "error" in result && result.error) {
      setNameOnlyChosen(false)
      flashSaveError("Couldn't save that. Try again.")
    }
  }
  const finishItems: { label: string; onClick: () => void }[] = [
    ...(!heroImage ? [{ label: "Add a main photo", onClick: () => setPhotoPickerSlot("hero") }] : []),
    ...(!logoUrl && !logoNameOnly ? [{ label: "Add your logo", onClick: () => setView("businessInfo") }] : []),
    ...(galleryPhotos.length < OWN_GALLERY_GOAL ? [{ label: galleryPhotos.length === 0 ? "Add 3 of your photos" : `Add ${OWN_GALLERY_GOAL - galleryPhotos.length} more of your photos`, onClick: () => { setPickedForGallery([]); setView("galleryPicker") } }] : []),
    ...(!isFoodCatalog && services.length === 0 ? [{ label: "Add your services", onClick: () => setView("services") }] : []),
  ]
  const contactSummary = [businessInfo.phone ? formatPhoneDisplay(businessInfo.phone) : "", [businessInfo.city, businessInfo.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")
  const ownSpecial = !isStarterFeaturedTitle(config.announcement_title, announcementDefault.title) && String(config.announcement_title ?? "").trim()
  const specialSub = !announcementEnabled ? "Nothing posted right now"
    : ownSpecial ? `On your site: ${ownSpecial}`
    : isLastResortFeaturedTitle(announcementTitle) ? "Not on your site yet · write your special"
    : "Showing a starter message · write your own"
  // Hub (approved Dec 14 mockup): quick changes first, then every page as a
  // row, then the rarely-changed setup in Business details.
  const quickJobs: { icon: JobIcon; label: string; sub: string; onClick: () => void }[] = [
    { icon: "megaphone", label: "Post a special or news", sub: specialSub, onClick: () => openSub("special") },
    { icon: "photo", label: "Change my main photo", sub: heroImage ? "The first thing customers see" : "Add the first photo customers see", onClick: () => setPhotoPickerSlot("hero") },
  ]
  const catalogItemCount = menuCats.reduce((sum, category) => sum + (category.items?.length ?? 0), 0)
  const pageJobs: { icon: JobIcon; label: string; sub: string; onClick: () => void }[] = [
    { icon: "home", label: "Home", sub: String(config.hero_title || company.name), onClick: () => setView("home") },
    { icon: "info", label: "About", sub: "Your story and photo", onClick: () => setView("about") },
    ...(isFoodCatalog
      ? [{ icon: "menu" as JobIcon, label: catalogTileLabel, sub: catalogItemCount ? `${menuCats.length} ${menuCats.length === 1 ? "category" : "categories"} · ${catalogItemCount} ${catalogItemCount === 1 ? "item" : "items"}` : "Add your menu", onClick: () => setView("catalog") }]
      : [
          { icon: "wrench" as JobIcon, label: servicesPageLabel, sub: services.length ? `${services.length} on your site` : "Add what you offer", onClick: () => setView("services") },
          ...(showCatalog ? [{ icon: "tag" as JobIcon, label: catalogTileLabel, sub: catalogItemCount ? `${catalogItemCount} ${catalogItemCount === 1 ? "product" : "products"}` : "Add what you sell", onClick: () => setView("catalog") }] : []),
        ]),
    { icon: "grid", label: "Gallery", sub: [galleryPhotos.length ? `${galleryPhotos.length} of your photos` : "None of your photos yet", showingExamples ? "showing Found's examples" : ""].filter(Boolean).join(" · "), onClick: () => setView("photos") },
    { icon: "phone", label: "Contact", sub: contactSummary || "How customers reach you", onClick: () => setView("contact") },
  ]
  const settingsJobs: { icon: JobIcon; label: string; sub: string; onClick: () => void }[] = [
    { icon: "store", label: "Business details", sub: "Logo, phone, address & colors", onClick: () => setView("business") },
  ]
  const finishTotal = isFoodCatalog ? 3 : 4
  const finishDone = finishTotal - finishItems.length
  const siteIsLive = subscriptionStatus === "active" || subscriptionStatus === "trialing"
  // Header photos for pages that don't have their own editor screen yet.
  const otherPagePhotoSlots = photoSlots.filter(item => ["book", "estimate", "menu"].includes(item.slot))
  const businessJobs: { icon: JobIcon; label: string; sub: string; onClick: () => void }[] = [
    { icon: "phone", label: "Logo & contact", sub: contactSummary || "Logo, name, phone, email, address", onClick: () => setView("businessInfo") },
    { icon: "palette", label: "Colors & look", sub: "Colors and style", onClick: () => setView("design") },
    { icon: "globe", label: "Web address", sub: publicSiteHost, onClick: () => setView("domain") },
    ...(featureRows.length > 0 ? [{ icon: "grid" as JobIcon, label: "Tools on your site", sub: "Turn them on or off", onClick: () => setView("features") }] : []),
    ...otherPagePhotoSlots.map(item => ({ icon: "photo" as JobIcon, label: item.label, sub: item.photos.length ? "Change the photo" : "No photo yet · add one", onClick: () => setPhotoPickerSlot(item.slot) })),
  ]
  const renderJobList = (jobs: typeof quickJobs) => (
    <div style={{ borderRadius: 16, backgroundColor: "#161B18", overflow: "hidden" }}>
      {jobs.map((job, i) => (
        <div key={job.label}>
          <button onClick={job.onClick} style={{ width: "100%", minHeight: 62, padding: "10px 14px", border: "none", backgroundColor: "transparent", color: "white", display: "flex", alignItems: "center", gap: 14, textAlign: "left" as const, cursor: "pointer" }}>
            <span style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${GREEN}24`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><JobGlyph icon={job.icon} /></span>
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" as const, gap: 2 }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{job.label}</span>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{job.sub}</span>
            </span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}><path d="m9 6 6 6-6 6"/></svg>
          </button>
          {i < jobs.length - 1 && <div style={{ height: 1, marginLeft: 64, backgroundColor: "rgba(255,255,255,0.08)" }} />}
        </div>
      ))}
    </div>
  )

  return (
    // overflowX: clip (not hidden) guards against any descendant - the new
    // Pages pill row, a long unbroken value, etc. - stretching this page
    // horizontally past the viewport, without turning this into its own
    // vertical scroll container (which would break the sticky BackHeader,
    // whose offset is measured against the shared document scroll).
    <div style={{ backgroundColor: BLACK, minHeight: "100dvh", paddingBottom: "140px", overflowX: "clip" as const }}>
      {view === "hub" && (
        <>
          <TabPageHeader gutter={20} title="My website" />

          <div style={{ margin: "16px 20px 0", padding: 12, borderRadius: 16, backgroundColor: "#161B18", display: "flex", alignItems: "center", gap: 13 }}>
            <div style={{ width: 56, height: 56, borderRadius: 11, overflow: "hidden", flexShrink: 0, backgroundColor: "#1D2A24" }}>
              {heroImage && (isVideoMedia(heroImage)
                ? <video src={heroImage} muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={heroImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{company.name}</div>
              <div style={{ marginTop: 3, display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "rgba(255,255,255,0.6)", whiteSpace: "nowrap", overflow: "hidden" }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, backgroundColor: siteIsLive ? GREEN : "#F0B54A" }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{siteIsLive ? "Live" : "Not live yet"} · {publicSiteHost}</span>
              </div>
            </div>
            <a href={publicSiteOrigin} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "8px 12px", borderRadius: 999, backgroundColor: `${GREEN}22`, color: GREEN, fontSize: 13, fontWeight: 700, textDecoration: "none", flexShrink: 0 }}>
              View
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>
            </a>
          </div>

          {finishItems.length > 0 && (
            <div style={{ margin: "12px 20px 0", borderRadius: 16, backgroundColor: `${GREEN}14`, border: `1px solid ${GREEN}40`, padding: finishItems.length > 1 ? "12px 12px 8px" : "4px 12px", display: "flex", flexDirection: "column" as const, gap: 8 }}>
              {finishItems.length > 1 && (
                <>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "white" }}>Finish your site</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: GREEN }}>{finishDone} of {finishTotal} done</div>
                  </div>
                  <div style={{ height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden", marginBottom: 2 }}>
                    <div style={{ width: `${Math.round((finishDone / finishTotal) * 100)}%`, height: "100%", borderRadius: 3, backgroundColor: GREEN }} />
                  </div>
                </>
              )}
              {finishItems.length === 1 ? (
                <button onClick={finishItems[0].onClick} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: "white", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", textAlign: "left" as const }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M12 5v14M5 12h14"/></svg>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600 }}>{finishItems[0].label}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: GREEN, flexShrink: 0 }}>Last step to finish</span>
                </button>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {finishItems.map(item => (
                    <button key={item.label} onClick={item.onClick} style={{ minHeight: 40, padding: "6px 8px", borderRadius: 11, border: "none", backgroundColor: "#161B18", color: "white", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", textAlign: "center" as const }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M12 5v14M5 12h14"/></svg>
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
              {finishItems.some(item => item.label === "Add your logo") && (
                <button type="button" onClick={useNameInsteadOfLogo} style={{ alignSelf: "center", minHeight: 32, padding: "0 4px", border: "none", background: "none", color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
                  No logo? Use my business name instead
                </button>
              )}
            </div>
          )}

          <div style={{ padding: "18px 20px 0" }}>
            <PageSectionLabel>Quick changes</PageSectionLabel>
            {renderJobList(quickJobs)}
            <div style={{ marginTop: 24 }}><PageSectionLabel>Edit your pages</PageSectionLabel></div>
            {renderJobList(pageJobs)}
            <div style={{ marginTop: 24 }}><PageSectionLabel>Settings</PageSectionLabel></div>
            {renderJobList(settingsJobs)}
          </div>
        </>
      )}

      {view === "business" && (
        <>
          <BackHeader label="Business details" onBack={() => setView("hub")} />
          <div style={{ padding: "28px 20px 0" }}>
            <h2 style={{ margin: 0, fontSize: 26, lineHeight: 1.15, fontWeight: 800, color: "white" }}>Your business, set once.</h2>
            <p style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.5, color: "rgba(255,255,255,0.6)" }}>These rarely change. Update them here whenever you need to.</p>
          </div>
          <div style={{ padding: "28px 20px 0" }}>
            {renderJobList(businessJobs)}
          </div>
        </>
      )}

      {view === "special" && (
        <>
          <BackHeader label="Special or news" onBack={() => setView(subBack)} />
          <div style={{ paddingTop: 10 }}>{featuredUpdateBlock}</div>
        </>
      )}

      {view === "home" && (
      <>
      <BackHeader label="Home" onBack={goBack} pages={pagesNavItems} currentView={view} onNavigate={setView} />
      <PagePreview photoUrl={heroImage} title={String(config.hero_title || company.name)} sub={String(config.hero_subtitle || "")} href={publicSiteOrigin} onPhoto={() => setPhotoPickerSlot("hero")} />
      <div style={{ padding: "18px 20px 0" }}>
        <PageSectionLabel>What do you want to change on Home?</PageSectionLabel>
        {renderJobList([
          { icon: "pencil", label: "Headline", sub: String(config.hero_title || "Add a headline"), onClick: () => startEdit("hero_title", String(config.hero_title ?? "")) },
          { icon: "pencil", label: "Line under the headline", sub: String(config.hero_subtitle || "Add the short line customers read first"), onClick: () => startEdit("hero_subtitle", String(config.hero_subtitle ?? "")) },
          { icon: "photo", label: "Main photo", sub: heroImage ? "The first thing customers see" : "Add a photo", onClick: () => setPhotoPickerSlot("hero") },
          { icon: "tag", label: "Main button", sub: mainButtonLabel, onClick: () => openSub("mainButton") },
          { icon: "megaphone", label: "Special or news", sub: specialSub, onClick: () => openSub("special") },
          { icon: "spark", label: "Let AI rewrite the top", sub: regenerating === "hero" ? "Writing…" : "Headline and the line under it", onClick: () => { if (!regenerating) handleRegenerate("hero") } },
        ])}
        <div style={{ marginTop: 26 }}>
          <PageSectionLabel>Bottom of your homepage</PageSectionLabel>
          {renderJobList([
            { icon: "pencil", label: "Headline", sub: ctaSection.title, onClick: () => startEdit("cta_headline", String(config.cta_headline ?? "")) },
            { icon: "pencil", label: "Short hook", sub: String(config.tagline || "Add a short hook"), onClick: () => startEdit("tagline", String(config.tagline ?? "")) },
            { icon: "photo", label: "Bottom photo", sub: ctaPhotos[0] ? "Change the photo near the bottom" : "Add a photo", onClick: () => setPhotoPickerSlot("cta") },
          ])}
        </div>
      </div>
      </>
      )}

      {view === "mainButton" && (
      <>
      <BackHeader label="Main button" onBack={() => setView(subBack)} />
      {(() => {
        // Every industry_category gets a Main Website Button picker now - this used
        // to fall through to null (no picker at all, no explanation) for 17
        // of 22 industries, and separately had a real bug: it checked
        // industryCategory === 'pet' but the actual manifest value is
        // 'pet_services', so pet-services businesses were silently unmatched
        // too. Grouped into 4 buckets by what actually makes sense as a
        // primary action for that kind of business, covering every industry
        // in industryManifests.ts.
        const FOOD_LIKE = ['food', 'home_based_food']
        const APPOINTMENT_LIKE = ['wellness', 'beauty', 'fitness', 'healthcare', 'pet_services', 'childcare', 'education', 'music_performance']
        const SHOP_LIKE = ['retail', 'makers_crafts']
        const intentOptions: string[] = FOOD_LIKE.includes(industryCategory)
          ? ['reserve', 'menu', 'call', 'visit']
          : APPOINTMENT_LIKE.includes(industryCategory)
          ? ['book', 'call', 'contact']
          : SHOP_LIKE.includes(industryCategory)
          ? ['shop', 'reserve', 'visit', 'call']
          // 'quote' used to sit alongside 'reserve' here, but both resolve
          // through the same SCHEDULING_INTENTS bucket in getSiteCTAs(), so
          // they always produced the identical button label/link - a fake
          // fourth option, not a real choice (confirmed live on a real
          // client's account: two of the four picker rows read exactly the
          // same). Removed the duplicate; 'reserve' already covers this case.
          : ['reserve', 'contact', 'call']
        const describeCta = (intent: string, href: string) => {
          if (href === '/services' && SHOP_LIKE.includes(industryCategory)) return 'Takes customers to your products and services page'
          if (href === '/services') return 'Takes customers to your services page'
          if (href === '/shop') return 'Takes customers to your online shop'
          if (href === '/menu') return 'Takes customers straight to your menu'
          if (href === '/order') return 'Lets customers order online'
          if (href === '/book') return intent === 'reserve' ? 'Lets customers request a time' : 'Lets customers book or request an appointment'
          if (href === '/estimate') return 'Lets customers request a quote'
          if (href === '/contact') return 'Sends customers to your contact form'
          if (href.startsWith('tel:')) return 'Lets customers call from your site'
          if (intent === 'visit') return 'Shows your address and location details'
          return 'Controls where the main website button sends customers'
        }
        const ctaOptions = intentOptions.map(intent => {
          const cta = getSiteCTAs(
            { industry_category: industryCategory, primary_intent: intent, phone: company.phone, primary_action_override: null, booking_cta_label: bookingCtaLabel },
            effectiveAddons
          ).primary
          return { intent, label: cta.label, desc: describeCta(intent, cta.href) }
        })

        return (
          <>
            <div style={{ padding: "18px 20px 0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div>
                  <div style={{ ...TYPE.caption, color: GREEN, marginBottom: 8 }}>Main button</div>
                  <h2 style={{ margin: 0, ...TYPE.title, color: "white" }}>Choose what customers do next.</h2>
                  <p style={{ margin: "4px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                    This controls the main button customers see at the top of your site and on the mobile bar.
                  </p>
                </div>
                {intentSaved && (
                  <div style={{ fontSize: 11, color: GREEN, fontWeight: 700, backgroundColor: `${GREEN}15`, padding: "4px 12px", borderRadius: 100 }}>
                    Live
                  </div>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {ctaOptions.map(opt => {
                  const isActive = activeIntent === opt.intent
                  return (
                    <button
                      key={opt.intent}
                      onClick={() => saveIntent(opt.intent)}
                      disabled={savingIntent}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "14px 18px", borderRadius: 16, cursor: savingIntent ? "default" : "pointer",
                        backgroundColor: isActive ? `${GREEN}18` : "rgba(255,255,255,0.03)",
                        border: `1.5px solid ${isActive ? GREEN + "55" : "rgba(255,255,255,0.07)"}`,
                        textAlign: "left",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: isActive ? GREEN : "rgba(255,255,255,0.8)", marginBottom: 2 }}>
                          {opt.label}
                        </div>
                        <div style={{ fontSize: 12, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                          {opt.desc}
                        </div>
                      </div>
                      {isActive && (
                        <div style={{ width: 20, height: 20, borderRadius: "50%", backgroundColor: GREEN, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={BLACK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )
      })()}
      </>
      )}

      {view === "about" && (
      <>
      <BackHeader label="About" onBack={goBack} pages={pagesNavItems} currentView={view} onNavigate={setView} />
      <PagePreview photoUrl={aboutPhotos[0]?.url} posterUrl={aboutPhotos[0]?.poster_url} photoId={aboutPhotos[0]?.id} title={`About ${company.name}`} sub={String(config.about_hero_subtitle || aboutHeroSubtitleDefault)} href={`${publicSiteOrigin}/about`} onPhoto={() => setPhotoPickerSlot("about")} />
      <div style={{ padding: "18px 20px 0" }}>
        <PageSectionLabel>What do you want to change on About?</PageSectionLabel>
        {renderJobList([
          { icon: "pencil", label: "Our story", sub: String(config.about_text || "").trim() || "Tell customers who you are", onClick: () => startEdit("about_text", String(config.about_text ?? "")) },
          { icon: "megaphone", label: "Line under the page title", sub: String(config.about_hero_subtitle || aboutHeroSubtitleDefault), onClick: () => startEdit("about_hero_subtitle", String(config.about_hero_subtitle || aboutHeroSubtitleDefault)) },
          { icon: "photo", label: "About photo", sub: aboutPhotos[0] ? "Change the photo at the top" : "Add a photo", onClick: () => setPhotoPickerSlot("about") },
          { icon: "spark", label: "Let AI rewrite my story", sub: regenerating === "about" ? "Writing…" : "Uses what you've told us", onClick: () => { if (!regenerating) handleRegenerate("about") } },
        ])}
      </div>
      </>
      )}

      {view === "contact" && (
      <>
      <BackHeader label="Contact" onBack={goBack} pages={pagesNavItems} currentView={view} onNavigate={setView} />
      <PagePreview photoUrl={contactPhotos[0]?.url} posterUrl={contactPhotos[0]?.poster_url} photoId={contactPhotos[0]?.id} title={String(config.contact_title || "Contact Us")} sub={String(config.contact_subtitle || "We'd love to hear from you.")} href={`${publicSiteOrigin}/contact`} onPhoto={() => setPhotoPickerSlot("contact")} />
      <div style={{ padding: "18px 20px 0" }}>
        <PageSectionLabel>What do you want to change on Contact?</PageSectionLabel>
        {renderJobList([
          { icon: "phone", label: "Phone, email & address", sub: contactSummary || "How customers reach you", onClick: () => setView("businessInfo") },
          { icon: "pencil", label: "Page title", sub: String(config.contact_title || "Contact Us"), onClick: () => startEdit("contact_title", String(config.contact_title ?? "")) },
          { icon: "megaphone", label: "Welcome line", sub: String(config.contact_subtitle || "We'd love to hear from you."), onClick: () => startEdit("contact_subtitle", String(config.contact_subtitle ?? "")) },
          { icon: "photo", label: "Contact photo", sub: contactPhotos[0] ? "Change the photo at the top" : "Add a photo", onClick: () => setPhotoPickerSlot("contact") },
        ])}
        <div style={{ marginTop: 22 }}>
          <PageSectionLabel>Message form</PageSectionLabel>
          {renderJobList([
            { icon: "pencil", label: "Form title", sub: String(config.contact_form_title || "Send us a message"), onClick: () => startEdit("contact_form_title", String(config.contact_form_title ?? "")) },
            { icon: "pencil", label: "Words above the form title", sub: String(config.contact_eyebrow || "Get in touch"), onClick: () => startEdit("contact_eyebrow", String(config.contact_eyebrow ?? "")) },
            { icon: "pencil", label: "Note under the form title", sub: String(config.contact_form_subtitle || "We will reply soon"), onClick: () => startEdit("contact_form_subtitle", String(config.contact_form_subtitle ?? "")) },
          ])}
        </div>
      </div>
      </>
      )}

      {view === "catalog" && showCatalog && (
      <>
      <BackHeader label={catalogTileLabel} onBack={goBack} pages={pagesNavItems} currentView={view} onNavigate={setView} />
      <PagePreview photoUrl={catalogPhotos[0]?.url} posterUrl={catalogPhotos[0]?.poster_url} photoId={catalogPhotos[0]?.id} title={catalogCopy.pageLabel} sub={isFoodCatalog ? "Easy to scan, price, and order from a phone" : "Names, photos, prices, and stock"} href={catalogCopy.href} onPhoto={() => setPhotoPickerSlot(isFoodCatalog ? "order" : "shop")} />
      <div style={{ padding: "18px 20px 0" }}>
        {menuSaved && <div style={{ display: "inline-block", fontSize: 11, color: GREEN, fontWeight: 700, backgroundColor: `${GREEN}15`, padding: "4px 12px", borderRadius: 100, marginBottom: 10 }}>{catalogCopy.savedLabel}</div>}

        <CatalogManager
          mode={isFoodCatalog ? "menu" : "products"}
          companyName={company.name}
          slug={company.slug}
          initialCategories={menuCats}
          customDomain={(config.custom_domain as string | null | undefined) ?? null}
          embedded
        />
      </div>
      </>
      )}

      {view === "services" && !isFoodCatalog && (
      <>
      <BackHeader label={servicesPageLabel} onBack={goBack} pages={pagesNavItems} currentView={view} onNavigate={setView} />
      <PagePreview photoUrl={servicesPhotos[0]?.url} posterUrl={servicesPhotos[0]?.poster_url} photoId={servicesPhotos[0]?.id} title={vocabServicesLabel} sub={servicesIntro} href={`${publicSiteOrigin}/services`} onPhoto={() => setPhotoPickerSlot("services")} />
      <div style={{ padding: "18px 20px 0" }}>
        <div>
        <PageSectionLabel>{services.length ? `Your ${servicesPageLabel.toLowerCase()} · ${services.length}` : `Your ${servicesPageLabel.toLowerCase()}`}</PageSectionLabel>

        <button onClick={() => { setEditingService(null); setNewService(true) }} style={{ width: "100%", minHeight: 50, borderRadius: 14, border: "none", backgroundColor: GREEN, color: BLACK, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={BLACK} strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          Add a service
        </button>

        {services.length > 6 && (
          <div style={{ marginTop: 14, position: "relative" }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              value={servicesSearch}
              onChange={e => setServicesSearch(e.target.value)}
              placeholder="Search services"
              style={{ width: "100%", padding: "12px 14px 12px 38px", borderRadius: 14, backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "white", fontSize: 16, outline: "none", boxSizing: "border-box" as const, fontFamily: "inherit" }}
            />
          </div>
        )}

        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
          {services.length > 0 ? renderJobList(
            services
              .map((svc, i) => ({ svc, i }))
              .filter(({ svc }) => !servicesSearch.trim() || svc.name.toLowerCase().includes(servicesSearch.trim().toLowerCase()))
              .map(({ svc, i }) => ({ icon: "wrench" as JobIcon, label: svc.name || "Untitled service", sub: svc.description || "Add a short description", onClick: () => { setNewService(false); setEditingService(i) } }))
          ) : (
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.6)" }}>No services yet. Add what you offer and it shows on your site.</p>
          )}

          <AIBar label="AI rewrites all service descriptions" isLoading={regenerating === "services"} color={GREEN} onTap={() => handleRegenerate("services")} />
        </div>
        </div>
        <div style={{ marginTop: 26 }}>
          <PageSectionLabel>This page</PageSectionLabel>
          {renderJobList([
            { icon: "pencil", label: "Intro line", sub: "Shared with your homepage's supporting line", onClick: () => startEdit("hero_subtitle", String(config.hero_subtitle ?? "")) },
            { icon: "photo", label: `${servicesPageLabel} photo`, sub: servicesPhotos[0] ? "Change the photo at the top" : "Add a photo", onClick: () => setPhotoPickerSlot("services") },
          ])}
        </div>
      </div>
      </>
      )}

      {(editingService !== null || newService) && (() => {
        const current = editingService !== null ? services[editingService] : null
        const closeEditor = () => { setEditingService(null); setNewService(false) }
        return (
          <ServiceEditorPage
            key={editingService ?? "new"}
            title={current ? "Edit service" : "New service"}
            initialName={current?.name ?? ""}
            initialDesc={current?.description ?? ""}
            onCancel={closeEditor}
            onSave={(n, d) => {
              if (editingService !== null) saveService(editingService, n, d)
              else addService(n, d)
              closeEditor()
            }}
            onRemove={editingService !== null ? () => {
              const index = editingService
              setConfirmAction({
                title: `Remove ${current?.name || "this service"}?`,
                message: "This can't be undone.",
                confirmLabel: "Remove",
                onConfirm: () => { removeService(index); closeEditor() },
              })
            } : undefined}
          />
        )
      })()}

      {view === "photos" && (
      <>
      <BackHeader label="Gallery" onBack={goBack} pages={pagesNavItems} currentView={view} onNavigate={setView} />
      {(() => {
        const heroSlot = photoSlots.find(item => item.slot === "gallery_hero")
        const cover = heroSlot?.photos[0] ?? galleryPhotos[0]
        return <PagePreview photoUrl={cover?.url} posterUrl={cover?.poster_url} photoId={cover?.id} title="Gallery" sub={galleryPhotos.length ? `${galleryPhotos.length} photo${galleryPhotos.length === 1 ? "" : "s"} on your site` : "No photos yet"} href={`${publicSiteOrigin}/gallery`} onPhoto={() => setPhotoPickerSlot("gallery_hero")} />
      })()}
      <div id="site-photos" style={{ padding: "16px 20px 0" }}>
        {galleryEligible.length > 0 && (
          <p style={{ margin: "0 0 12px", ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.45 }}>
            You have <strong style={{ color: "white" }}>{galleryEligible.length} photo{galleryEligible.length === 1 ? "" : "s"}</strong> you took that {galleryEligible.length === 1 ? "isn't" : "aren't"} on your website yet.
          </p>
        )}
        <button onClick={() => { setPickedForGallery([]); setView("galleryPicker") }} style={{ width: "100%", minHeight: 50, borderRadius: 14, border: "none", backgroundColor: GREEN, color: BLACK, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={BLACK} strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          {galleryEligible.length > 0 ? "Choose photos" : "Add photos"}
        </button>

        <div style={{ marginTop: 24 }}><PageSectionLabel>{`Your photos on the website · ${galleryPhotos.length}`}</PageSectionLabel></div>
        {galleryPhotos.length === 0 ? (
          <p style={{ margin: 0, ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.5 }}>
            {photos.length === 0 ? "Take photos with the FoundCo camera, then add them here." : "None yet. Tap Choose photos to show your own work."}
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4 }}>
            {galleryPhotos.map(p => (
              <div key={p.id} style={{ position: "relative", borderRadius: 10, overflow: "hidden", aspectRatio: "1" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={(isVideoMedia(p.url) ? p.poster_url : p.url) || p.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <button onClick={() => handleToggleGallery(p.id, false)} aria-label="Take off gallery" style={{ position: "absolute", top: 6, right: 6, width: 30, height: 30, borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.62)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {showingExamples && (
          <>
            <div style={{ marginTop: 24 }}><PageSectionLabel>{`Example pictures from Found · ${stockImages.length}`}</PageSectionLabel></div>
            <p style={{ margin: "-2px 0 10px", ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.5 }}>
              Found put these here so your Gallery isn&apos;t empty. They&apos;re not your photos. Once 3 of your own photos are on your Gallery, these go away by themselves.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4 }}>
              {stockImages.map((url, i) => (
                <div key={i} style={{ position: "relative", borderRadius: 10, overflow: "hidden", aspectRatio: "1" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} />
                  <span style={{ position: "absolute", left: 6, bottom: 6, padding: "2px 7px", borderRadius: 6, backgroundColor: "rgba(0,0,0,0.6)", color: "white", fontSize: 10, fontWeight: 700, letterSpacing: "0.04em" }}>EXAMPLE</span>
                  <button
                    onClick={() => {
                      const previous = stockImages
                      setStockImages(prev => prev.filter(u => u !== url))
                      startTransition(async () => {
                        const result = await runSiteEditorAction("remove_stock_image", () => removeStockImage(url), () => {
                          setStockImages(previous)
                        }, "Couldn't remove that photo. Try again.")
                        if (!result) return
                        if (result && "error" in result) {
                          setStockImages(previous)
                          flashSaveError("Couldn't remove that photo. Try again.")
                        }
                      })
                    }}
                    aria-label="Remove this example picture"
                    style={{ position: "absolute", top: 6, right: 6, width: 30, height: 30, borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.62)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div style={{ marginTop: 24 }}><PageSectionLabel>Page</PageSectionLabel></div>
        {renderJobList(photoSlots.filter(item => item.slot === "gallery_hero").map(item => ({
          icon: "photo" as JobIcon,
          label: "Gallery header photo",
          sub: item.photos.length ? "The photo at the top of this page" : "No photo yet · add one",
          onClick: () => setPhotoPickerSlot(item.slot),
        })))}
      </div>
      </>
      )}

      {view === "galleryPicker" && (() => {
        const favIds = galleryEligible.filter(p => p.for_social).map(p => p.id)
        const allPicked = galleryEligible.length > 0 && pickedForGallery.length === galleryEligible.length
        const favsPicked = favIds.length > 0 && favIds.length === pickedForGallery.length && favIds.every(id => pickedForGallery.includes(id))
        const anyPicked = pickedForGallery.length > 0
        const now = Date.now()
        const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0)
        const groupOf = (p: Photo) => {
          const t = p.created_at ? new Date(p.created_at).getTime() : 0
          if (t >= dayStart.getTime()) return "Today"
          if (t >= now - 7 * 86400000) return "This week"
          if (t >= now - 31 * 86400000) return "This month"
          return "Earlier"
        }
        const groups: { label: string; photos: Photo[] }[] = []
        for (const p of galleryEligible) {
          const label = groupOf(p)
          const g = groups.find(x => x.label === label)
          if (g) g.photos.push(p); else groups.push({ label, photos: [p] })
        }
        const chip = (active: boolean) => ({ minHeight: 36, padding: "0 14px", borderRadius: 999, border: `1px solid ${active ? GREEN : "rgba(255,255,255,0.16)"}`, backgroundColor: active ? `${GREEN}22` : "rgba(255,255,255,0.05)", color: active ? GREEN : "white", fontSize: 14, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", whiteSpace: "nowrap" as const, transition: "all 160ms ease" })
        const toggle = (id: string) => {
          tickSelection()
          setPickedForGallery(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
        }
        return (
      <>
      <BackHeader label="Choose photos" onBack={() => setView("photos")} />
      <style>{`@keyframes foundCheckPop{0%{transform:scale(0.4);opacity:0}60%{transform:scale(1.18);opacity:1}100%{transform:scale(1)}}`}</style>
      <div style={{ padding: "16px 20px 0" }}>
        {galleryEligible.length === 0 ? (
          <p style={{ margin: "8px 0 0", ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, lineHeight: 1.5 }}>
            {photos.length === 0 ? "No photos yet. Take some with the FoundCo camera and they'll show up here." : galleryPhotos.length ? "All your photos are already on your website." : "Your photos are all inside Jobs. Photos in a Job show on your website through that Job."}
          </p>
        ) : (
          <>
            <p style={{ margin: "0 0 12px", ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.5 }}>{galleryPhotos.length < OWN_GALLERY_GOAL ? `Tap the photos of your work you want customers to see. Pick at least ${OWN_GALLERY_GOAL - galleryPhotos.length} and the example pictures Found put on your Gallery go away.` : "Tap as many as you like. Newest photos are first."}</p>
            <div style={{ display: "flex", gap: 8, marginBottom: 6, overflowX: "auto" as const, paddingBottom: 4 }}>
              <button type="button" onClick={() => { tapLight(); setPickedForGallery(allPicked ? [] : galleryEligible.map(p => p.id)) }} style={chip(allPicked)}>
                {allPicked ? "Clear" : `Select all · ${galleryEligible.length}`}
              </button>
              {favIds.length > 0 && (
                <button type="button" onClick={() => { tapLight(); setPickedForGallery(favsPicked ? [] : favIds) }} style={chip(favsPicked)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill={favsPicked ? GREEN : "white"} aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>
                  My favorites · {favIds.length}
                </button>
              )}
              {anyPicked && !allPicked && (
                <button type="button" onClick={() => { tapLight(); setPickedForGallery([]) }} style={chip(false)}>Clear</button>
              )}
            </div>
            {groups.map(g => (
              <div key={g.label}>
                <div style={{ margin: "14px 0 8px", fontSize: 13, fontWeight: 700, letterSpacing: "0.02em", color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{g.label}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4 }}>
                  {g.photos.map(p => {
                    const selected = pickedForGallery.includes(p.id)
                    const order = pickedForGallery.indexOf(p.id) + 1
                    return (
                      <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={selected} style={{ position: "relative", padding: 0, border: "none", borderRadius: 10, overflow: "hidden", aspectRatio: "1", cursor: "pointer", backgroundColor: "#161B18", transform: selected ? "scale(0.94)" : "scale(1)", transition: "transform 180ms cubic-bezier(.2,.8,.2,1), opacity 180ms ease", opacity: anyPicked && !selected ? 0.55 : 1 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={(isVideoMedia(p.url) ? p.poster_url : p.thumb_url || p.url) || p.url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        {selected && <span style={{ position: "absolute", inset: 0, border: `3px solid ${GREEN}`, borderRadius: 10 }} />}
                        {p.for_social && (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="white" aria-label="Favorite" style={{ position: "absolute", left: 7, bottom: 7, filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }}><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>
                        )}
                        {isVideoMedia(p.url) && (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="white" aria-label="Video" style={{ position: "absolute", right: 7, bottom: 7, filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }}><path d="M8 5v14l11-7z"/></svg>
                        )}
                        <span style={{ position: "absolute", top: 6, right: 6, width: 26, height: 26, borderRadius: "50%", border: `2px solid ${selected ? GREEN : "white"}`, backgroundColor: selected ? GREEN : "rgba(0,0,0,0.25)", display: "flex", alignItems: "center", justifyContent: "center", color: BLACK, fontSize: 13, fontWeight: 800 }}>
                          {selected && <span key={order} style={{ animation: "foundCheckPop 260ms ease-out" }}>{order}</span>}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            <button
              disabled={!anyPicked}
              onClick={() => { tapLight(); handleAddManyToGallery(pickedForGallery); setPickedForGallery([]); setView("photos") }}
              style={{ position: "sticky", bottom: "calc(var(--found-dock-h, 84px) + 12px)", width: "100%", minHeight: 52, marginTop: 18, borderRadius: 14, border: "none", backgroundColor: anyPicked ? GREEN : "#22302A", color: anyPicked ? BLACK : "rgba(255,255,255,0.45)", fontSize: 16, fontWeight: 700, cursor: anyPicked ? "pointer" : "default", boxShadow: anyPicked ? `0 10px 28px ${GREEN}40` : "none", transition: "all 200ms ease" }}
            >
              {anyPicked ? `Put ${pickedForGallery.length} photo${pickedForGallery.length === 1 ? "" : "s"} on my website` : "Tap photos to choose"}
            </button>
          </>
        )}
      </div>
      </>
        )
      })()}

      {view === "businessInfo" && (
      <>
      <BackHeader label="Logo & contact" onBack={goBack} />
      <div style={{ padding: "10px 20px 0" }}>
        <SectionIntro title="Used everywhere on your site." body="Your logo, name, phone, email, and address show up in the footer, contact page, and nav - not just one place." />
        <div style={{ marginTop: 18, display: "flex", flexDirection: "column" as const, gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <label style={{ cursor: uploadingLogo ? "default" : "pointer", flexShrink: 0 }}>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden disabled={uploadingLogo}
                onChange={e => e.target.files?.[0] && handleLogoUpload(e.target.files[0])} />
              <div style={{ width: 56, height: 56, borderRadius: 12, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.045)", border: `1.5px dashed ${GREEN}44`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {uploadingLogo ? (
                  <Spinner color={GREEN} />
                ) : logoUrl || logoWhiteUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={(logoUrl || logoWhiteUrl)!} alt="Your logo" style={{ width: "100%", height: "100%", objectFit: "contain", padding: 6 }} />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={`${GREEN}66`} strokeWidth="1.5" strokeLinecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
                )}
              </div>
            </label>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...TYPE.subhead, fontWeight: 700, color: "white" }}>Logo</div>
              <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>
                {uploadingLogo ? "Uploading..." : logoUrl || logoWhiteUrl ? "Tap to replace" : "Tap to upload"}
              </div>
              {logoUrl && !logoWhiteUrl && !uploadingLogo && (
                <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>
                  Works everywhere. For best results on dark backgrounds, use a logo with a transparent background.
                </div>
              )}
            </div>
            {(logoUrl || logoWhiteUrl) && (
              <button
                type="button"
                onClick={confirmRemoveLogo}
                aria-label="Remove logo"
                title="Remove logo"
                disabled={uploadingLogo || removingLogo}
                style={{
                  width: 34, height: 34, borderRadius: "50%", border: "1px solid rgba(255,107,107,0.26)",
                  backgroundColor: "rgba(255,107,107,0.08)", color: "#ff8a80",
                  fontSize: 18, lineHeight: 1, fontWeight: 700, cursor: uploadingLogo || removingLogo ? "default" : "pointer",
                  flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                {removingLogo ? <Spinner color="#ff8a80" /> : "x"}
              </button>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" as const, gap: 14, padding: "16px", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 58, height: 58, borderRadius: 14, overflow: "hidden", backgroundColor: "white", border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {savingSiteIcon ? (
                  <Spinner color={GREEN} />
                ) : currentSiteIconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={currentSiteIconUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", padding: 7 }} />
                ) : (
                  <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: activeColor || GREEN, color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: currentSiteIconInitials.length === 1 ? 27 : 21, fontWeight: 900 }}>
                    {currentSiteIconInitials}
                  </div>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.subhead, fontWeight: 700, color: "white" }}>Site Icon</div>
                <p style={{ margin: "3px 0 0", ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.45 }}>
                  Used in browser tabs and when customers share your site.
                </p>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                type="button"
                onClick={handleUseLogoForSiteIcon}
                disabled={savingSiteIcon || (!logoUrl && !logoWhiteUrl)}
                style={{ padding: "12px 10px", borderRadius: 12, border: `1px solid ${siteIconChoice === "logo" ? GREEN + "66" : "rgba(255,255,255,0.1)"}`, backgroundColor: siteIconChoice === "logo" ? `${GREEN}18` : "rgba(255,255,255,0.045)", color: siteIconChoice === "logo" ? GREEN : "rgba(255,255,255,0.74)", fontSize: 13, fontWeight: 800, cursor: savingSiteIcon || (!logoUrl && !logoWhiteUrl) ? "default" : "pointer", opacity: !logoUrl && !logoWhiteUrl ? 0.45 : 1 }}
              >
                Use logo
              </button>
              <button
                type="button"
                onClick={handleUseInitialsForSiteIcon}
                disabled={savingSiteIcon}
                style={{ padding: "12px 10px", borderRadius: 12, border: `1px solid ${siteIconChoice === "initials" ? GREEN + "66" : "rgba(255,255,255,0.1)"}`, backgroundColor: siteIconChoice === "initials" ? `${GREEN}18` : "rgba(255,255,255,0.045)", color: siteIconChoice === "initials" ? GREEN : "rgba(255,255,255,0.74)", fontSize: 13, fontWeight: 800, cursor: savingSiteIcon ? "default" : "pointer" }}
              >
                Use initials
              </button>
            </div>
            <label style={{ display: "block", cursor: savingSiteIcon ? "default" : "pointer" }}>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden disabled={savingSiteIcon}
                onChange={e => e.target.files?.[0] && handleSiteIconUpload(e.target.files[0])} />
              <div style={{ width: "100%", padding: "13px 0", borderRadius: 12, border: `1px dashed ${siteIconChoice === "upload" ? GREEN + "66" : "rgba(255,255,255,0.16)"}`, backgroundColor: siteIconChoice === "upload" ? `${GREEN}14` : "rgba(255,255,255,0.025)", color: siteIconChoice === "upload" ? GREEN : "rgba(255,255,255,0.62)", fontSize: 13.5, fontWeight: 800, textAlign: "center" as const }}>
                {savingSiteIcon ? "Updating..." : siteIconChoice === "upload" ? "Replace icon" : "Upload icon"}
              </div>
            </label>
          </div>
          <BizInfoField label="Business name" value={businessInfo.name} placeholder="Your business name" saving={savingBizField === "name"} justSaved={savedBizField === "name"} onSave={v => saveBusinessField("name", v)} />
          <BizInfoField label="Phone" value={businessInfo.phone} placeholder="(520) 555-0100" type="tel" saving={savingBizField === "phone"} justSaved={savedBizField === "phone"} onSave={v => saveBusinessField("phone", v)} />
          <BizInfoField label="Email" value={businessInfo.email} placeholder="you@yourbusiness.com" type="email" saving={savingBizField === "email"} justSaved={savedBizField === "email"} onSave={v => saveBusinessField("email", v)} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <BizInfoField label="City" value={businessInfo.city} placeholder="Tucson" saving={savingBizField === "city"} justSaved={savedBizField === "city"} onSave={v => saveBusinessField("city", v)} />
            <BizInfoField label="State" value={businessInfo.state} placeholder="AZ" saving={savingBizField === "state"} justSaved={savedBizField === "state"} onSave={v => saveBusinessField("state", v)} />
          </div>

          <div style={{ marginTop: 4, padding: "14px 16px", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start", marginBottom: addressVisible ? 14 : 0 }}>
              <div>
                <div style={{ ...TYPE.subhead, fontWeight: 700, color: "white" }}>Show my address</div>
                <p style={{ margin: "4px 0 0", ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.45 }}>
                  Customers can see your full street address on your Contact page and in Google search results. Off by default.
                </p>
              </div>
              <button onClick={() => toggleAddressVisible(!addressVisible)} disabled={savingAddressVisible} style={{ padding: "10px 14px", borderRadius: 999, border: `1px solid ${addressVisible ? GREEN + "55" : "rgba(255,255,255,0.12)"}`, backgroundColor: addressVisible ? `${GREEN}18` : "rgba(255,255,255,0.06)", color: addressVisible ? GREEN : "rgba(255,255,255,0.72)", fontWeight: 900, cursor: "pointer", whiteSpace: "nowrap" }}>
                {addressVisible ? "On" : "Off"}
              </button>
            </div>
            {addressVisible && (
              <div style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                <BizInfoField label="Street address" value={businessInfo.address} placeholder="428 N. Fremont Ave" saving={savingBizField === "address"} justSaved={savedBizField === "address"} onSave={v => saveBusinessField("address", v)} />
                <BizInfoField label="ZIP code" value={businessInfo.zip} placeholder="85719" saving={savingBizField === "zip"} justSaved={savedBizField === "zip"} onSave={v => saveBusinessField("zip", v)} />
              </div>
            )}
          </div>
        </div>
      </div>
      </>
      )}

      {logoReview && (
        <>
          <div onClick={() => !savingLogoChoice && setLogoReview(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.72)", zIndex: 60, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}/>
          <div style={{
            position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 70,
            maxHeight: "calc(100vh - 110px)", overflowY: "auto", overscrollBehavior: "contain",
            backgroundColor: "#111613", borderTop: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "26px 26px 0 0", padding: "18px 20px calc(env(safe-area-inset-bottom, 0px) + 26px)",
            boxShadow: "0 -24px 70px rgba(0,0,0,0.45)",
          }}>
            <div style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.16)", margin: "0 auto 20px" }}/>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18 }}>
              <div>
                <div style={{ ...TYPE.caption, color: `${GREEN}cc`, marginBottom: 6 }}>Logo</div>
                <h3 style={{ margin: 0, ...TYPE.title, color: "white" }}>Choose how your logo switches.</h3>
                <p style={{ margin: "8px 0 0", ...TYPE.footnote, color: "rgba(255,255,255,0.52)", lineHeight: 1.45 }}>
                  Found can use your color logo on light sections and your white logo on dark sections, like a cinematic hero that turns into a white nav as visitors scroll.
                </p>
              </div>
              <button onClick={() => setLogoReview(null)} disabled={savingLogoChoice} aria-label="Close logo preview" style={{ width: 38, height: 38, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.7)", fontSize: 20, fontWeight: 500, cursor: savingLogoChoice ? "default" : "pointer", flexShrink: 0 }}>x</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
              <div style={{ borderRadius: 16, padding: 14, backgroundColor: "#ffffff", border: "1px solid rgba(255,255,255,0.1)" }}>
                <div style={{ height: 70, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <img src={logoReview.url} alt="Logo on light" style={{ maxWidth: "100%", maxHeight: 52, objectFit: "contain" }} />
                </div>
                <div style={{ marginTop: 10, fontSize: 12, fontWeight: 900, color: "#111111" }}>Light sections</div>
              </div>
              <div style={{ borderRadius: 16, padding: 14, backgroundColor: "#111111", border: "1px solid rgba(255,255,255,0.12)" }}>
                <div style={{ height: 70, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <img src={logoReview.whiteUrl || logoReview.url} alt="Logo on dark" style={{ maxWidth: "100%", maxHeight: 52, objectFit: "contain" }} />
                </div>
                <div style={{ marginTop: 10, fontSize: 12, fontWeight: 900, color: "#ffffff" }}>Dark sections</div>
              </div>
            </div>

            {logoReview.whiteUrl ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button onClick={() => saveLogoDarkChoice(false)} disabled={savingLogoChoice || uploadingWhiteLogo} style={{ padding: "13px 12px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.78)", fontSize: 13, fontWeight: 900, cursor: savingLogoChoice || uploadingWhiteLogo ? "default" : "pointer" }}>Use color only</button>
                  <button onClick={() => saveLogoDarkChoice(true)} disabled={savingLogoChoice || uploadingWhiteLogo} style={{ padding: "13px 12px", borderRadius: 14, border: "none", backgroundColor: GREEN, color: BLACK, fontSize: 13, fontWeight: 900, cursor: savingLogoChoice || uploadingWhiteLogo ? "default" : "pointer" }}>{savingLogoChoice ? "Saving..." : "Use both"}</button>
                </div>
                <label style={{ marginTop: 10, display: "block", width: "100%", padding: "12px", borderRadius: 14, border: "1px dashed rgba(255,255,255,0.16)", backgroundColor: "rgba(255,255,255,0.035)", color: "rgba(255,255,255,0.68)", fontSize: 13, fontWeight: 900, textAlign: "center", cursor: uploadingWhiteLogo ? "default" : "pointer", boxSizing: "border-box" }}>
                  {uploadingWhiteLogo ? "Uploading..." : "Replace white logo"}
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden disabled={uploadingWhiteLogo || savingLogoChoice}
                    onChange={e => e.target.files?.[0] && handleWhiteLogoUpload(e.target.files[0])} />
                </label>
              </>
            ) : (
              <>
                <div style={{ marginBottom: 10, padding: "12px 14px", borderRadius: 14, backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.58)", ...TYPE.footnote, lineHeight: 1.45 }}>
                  We could not safely make this one all white automatically. If your logo gets lost on dark backgrounds, upload a white version and Found will use both.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button onClick={() => setLogoReview(null)} disabled={uploadingWhiteLogo} style={{ padding: "13px 12px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.78)", fontSize: 13, fontWeight: 900, cursor: uploadingWhiteLogo ? "default" : "pointer" }}>Use color only</button>
                  <label style={{ display: "block", padding: "13px 12px", borderRadius: 14, border: "none", backgroundColor: GREEN, color: BLACK, fontSize: 13, fontWeight: 900, textAlign: "center", cursor: uploadingWhiteLogo ? "default" : "pointer", boxSizing: "border-box" }}>
                    {uploadingWhiteLogo ? "Uploading..." : "Upload white"}
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden disabled={uploadingWhiteLogo}
                      onChange={e => e.target.files?.[0] && handleWhiteLogoUpload(e.target.files[0])} />
                  </label>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {photoPickerSlot && (() => {
        const activeSlot = photoSlots.find(slot => slot.slot === photoPickerSlot)
        if (!activeSlot) return null
        return (
          <>
            <div onClick={() => setPhotoPickerSlot(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.72)", zIndex: 60, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}/>
            <div style={{
              position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 70,
              top: "calc(env(safe-area-inset-top, 0px) + 14px)", overflowY: "auto", overscrollBehavior: "contain",
              backgroundColor: "#111613", borderTop: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "26px 26px 0 0", padding: "18px 20px calc(env(safe-area-inset-bottom, 0px) + 26px)",
              boxShadow: "0 -24px 70px rgba(0,0,0,0.45)",
            }}>
              <div style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.16)", margin: "0 auto 20px" }}/>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ ...TYPE.caption, color: `${GREEN}cc`, marginBottom: 6 }}>{getPhotoSlotOwnerLabel(activeSlot.slot)}</div>
                  <h3 style={{ margin: 0, ...TYPE.title, color: "white" }}>{activeSlot.helper}</h3>
                  <a
                    href={getPhotoSlotPublicUrl(activeSlot.slot)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginTop: 12, display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 12px", borderRadius: 999, border: `1px solid ${GREEN}44`, backgroundColor: `${GREEN}10`, color: GREEN, textDecoration: "none", ...TYPE.footnote, fontWeight: 800 }}
                  >
                    View on live site
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M9 6l6 6-6 6"/></svg>
                  </a>
                </div>
                <button onClick={() => setPhotoPickerSlot(null)} style={{ width: 38, height: 38, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.7)", fontSize: 20, fontWeight: 500, cursor: "pointer", flexShrink: 0 }}>x</button>
              </div>

              <StockPhotoLibraryPicker destination={activeSlot.slot} onAdded={photo => setLocalPhotos(previous => {
                const existing = previous.find(item => item.id === photo.id)
                return existing ? previous.map(item => item.id === photo.id ? { ...item, ...photo } : item) : [photo, ...previous]
              })} />
              {pickerPhotos.length > 0 ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  {pickerPhotos.map(photo => {
                    const isGallerySlot = activeSlot.slot === "gallery"
                    const selected = isGallerySlot ? Boolean(photo.in_gallery) : localPhotos.some(assigned => assigned.url === photo.url && assigned.website_section === activeSlot.slot)
                    const onSelect = () => {
                      if (isGallerySlot) { handleToggleGallery(photo.id, !photo.in_gallery); return }
                      const occupant = localPhotos.find(assigned => assigned.website_section === activeSlot.slot && assigned.url !== photo.url)
                      if (occupant) {
                        setReassignConfirm({ photoId: photo.id, slot: activeSlot.slot, fromLabel: getPhotoSlotPageLabel(activeSlot.slot) })
                        return
                      }
                      handleAssignPhoto(photo.id, activeSlot.slot)
                    }
                    return (
                      <button key={photo.id} onClick={onSelect} style={{ padding: 0, border: selected ? `2px solid ${GREEN}` : "1px solid rgba(255,255,255,0.1)", borderRadius: 18, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.05)", cursor: "pointer", textAlign: "left", boxShadow: selected ? `0 0 0 4px ${GREEN}22` : "none" }}>
                        <div style={{ position: "relative", aspectRatio: "4 / 3", backgroundColor: "rgba(255,255,255,0.04)" }}>
                          {isVideoMedia(photo.url, photo.mime_type) ? (
                            <VideoPreviewTile src={photo.url} poster={photo.poster_url} photoId={photo.id} />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={photo.thumb_url || photo.url} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                          )}
                          {isVideoMedia(photo.url, photo.mime_type) && (
                            <div style={{ position: "absolute", left: 10, top: 10, padding: "5px 8px", borderRadius: 999, backgroundColor: "rgba(0,0,0,0.72)", color: "white", fontSize: 10, fontWeight: 900, letterSpacing: "0.08em" }}>VIDEO</div>
                          )}
                          {selected && (
                            <div style={{ position: "absolute", right: 10, top: 10, padding: "6px 9px", borderRadius: 999, backgroundColor: GREEN, color: BLACK, fontSize: 11, fontWeight: 900 }}>
                              Selected
                            </div>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div style={{ padding: 20, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <p style={{ margin: "0 0 6px", ...TYPE.headline, color: "white" }}>No website photos yet.</p>
                  <p style={{ margin: 0, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Take or upload photos in Photos, then pick one here.</p>
                </div>
              )}

              {activeSlot.photos.length > 0 && (
                <button onClick={() => activeSlot.slot === "gallery" ? handleClearAllGallery() : handleClearPhotoSlot(activeSlot.slot)} style={{ width: "100%", marginTop: 14, padding: "14px 0", borderRadius: 16, border: "1px solid rgba(255,80,80,0.24)", backgroundColor: "rgba(255,80,80,0.12)", color: "rgba(255,120,120,0.9)", fontSize: 14, fontWeight: 800, cursor: "pointer" }}>
                  Remove {getPhotoSlotOwnerLabel(activeSlot.slot)}
                </button>
              )}
            </div>
          </>
        )
      })()}
      {reassignConfirm && (() => {
        return (
          <>
            <div onClick={() => setReassignConfirm(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.72)", zIndex: 80, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}/>
            <div style={{ position: "fixed", left: 20, right: 20, top: "50%", transform: "translateY(-50%)", zIndex: 90, borderRadius: 24, backgroundColor: "#161616", border: "1px solid rgba(255,255,255,0.1)", padding: "26px 22px", boxShadow: "0 24px 70px rgba(0,0,0,0.5)" }}>
              <div style={{ width: 42, height: 4, borderRadius: 999, backgroundColor: GREEN, marginBottom: 18 }} />
              <p style={{ margin: "0 0 8px", fontSize: 19, fontWeight: 800, color: "white", lineHeight: 1.3 }}>
                Quick heads up
              </p>
              <p style={{ margin: "0 0 22px", fontSize: 15, lineHeight: 1.5, color: "rgba(255,255,255,0.72)" }}>
                Replace the selected photo on <strong style={{ color: "white" }}>{reassignConfirm.fromLabel}</strong>?
              </p>
              <div style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                <button
                  onClick={() => { handleAssignPhoto(reassignConfirm.photoId, reassignConfirm.slot); setReassignConfirm(null) }}
                  style={{ padding: "15px 0", borderRadius: 14, border: "none", backgroundColor: GREEN, color: BLACK, fontSize: 15, fontWeight: 900, cursor: "pointer" }}
                >
                  Use it here
                </button>
                <button
                  onClick={() => setReassignConfirm(null)}
                  style={{ padding: "15px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "transparent", color: "rgba(255,255,255,0.75)", fontSize: 15, fontWeight: 800, cursor: "pointer" }}
                >
                  Keep current photo
                </button>
              </div>
            </div>
          </>
        )
      })()}
      {announcementPagePickerOpen && (
        <>
          <div onClick={() => setAnnouncementPagePickerOpen(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.72)", zIndex: 80, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}/>
          <div style={{ position: "fixed", left: 20, right: 20, top: "50%", transform: "translateY(-50%)", zIndex: 90, borderRadius: 24, backgroundColor: "#161616", border: "1px solid rgba(255,255,255,0.1)", padding: "22px", boxShadow: "0 24px 70px rgba(0,0,0,0.5)" }}>
            <div style={{ ...TYPE.caption, color: GREEN, marginBottom: 8 }}>Other page</div>
            <h3 style={{ margin: "0 0 6px", fontSize: 22, lineHeight: 1.15, fontWeight: 900, color: "white" }}>Choose a page.</h3>
            <p style={{ margin: "0 0 18px", fontSize: 14, lineHeight: 1.45, color: "rgba(255,255,255,0.62)" }}>
              Pick where this button should send customers.
            </p>
            <div style={{ display: "flex", flexDirection: "column" as const, gap: 9 }}>
              {announcementPageTargets.map(target => (
                <button
                  key={target.href}
                  onClick={() => { saveAnnouncementButtonAction(target); setAnnouncementPagePickerOpen(false) }}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 16px", borderRadius: 16, border: `1px solid ${announcementResolvedHref === target.href ? GREEN + "66" : "rgba(255,255,255,0.12)"}`, backgroundColor: announcementResolvedHref === target.href ? `${GREEN}1f` : "rgba(255,255,255,0.045)", color: announcementResolvedHref === target.href ? GREEN : "white", fontSize: 15, fontWeight: 900, cursor: "pointer", textAlign: "left" }}
                >
                  <span>{target.label}</span>
                  {announcementResolvedHref === target.href && <span style={{ fontSize: 12, color: GREEN }}>Selected</span>}
                </button>
              ))}
            </div>
            <button onClick={() => setAnnouncementPagePickerOpen(false)} style={{ width: "100%", marginTop: 14, padding: "14px 0", borderRadius: 16, border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "transparent", color: "rgba(255,255,255,0.75)", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>
              Cancel
            </button>
          </div>
        </>
      )}
      {editing && (
        <div onTouchStart={handleEditorTouchStart} onTouchMove={handleEditorTouchMove} style={{ position: "fixed", inset: 0, zIndex: 90, backgroundColor: "#111613", display: "flex", flexDirection: "column", overflow: "hidden", overscrollBehavior: "none", touchAction: "none" }}>
          <div style={{ flexShrink: 0, padding: "calc(env(safe-area-inset-top, 0px) + 12px) 18px 12px", borderBottom: "1px solid rgba(255,255,255,0.08)", backgroundColor: "rgba(17,22,19,0.98)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "72px 1fr 72px", alignItems: "center", gap: 8 }}>
              <button onClick={() => setEditing(null)} style={{ justifySelf: "start", padding: "10px 0", border: "none", background: "transparent", color: "rgba(255,255,255,0.72)", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>Close</button>
              <div style={{ textAlign: "center", fontSize: 12, fontWeight: 900, color: "rgba(255,255,255,0.58)", letterSpacing: "0.09em", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {{
                  hero_title: "Headline",
                  hero_subtitle: "Supporting Line",
                  about_text: "Your Story",
                  about_hero_subtitle: "About Hero Subtitle",
                  tagline: "Tagline",
                  cta_headline: "Button Text",
                  contact_eyebrow: "Contact Label",
                  contact_title: "Contact Headline",
                  contact_subtitle: "Contact Supporting Line",
                  contact_form_title: "Form Headline",
                  contact_form_subtitle: "Form Supporting Line",
                  announcement_title: "Special or news headline",
                  announcement_body: "Special or news message",
                  announcement_cta_label: "Special or news button words",
                  announcement_cta_href: "Special or news link",
                }[editing] ?? editing}
              </div>
              <button onClick={() => saveEdit(editing)} style={{ justifySelf: "end", padding: "10px 0", border: "none", background: "transparent", color: GREEN, fontSize: 15, fontWeight: 900, cursor: "pointer" }}>Save</button>
            </div>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflow: "hidden", overscrollBehavior: "none", padding: "22px 20px calc(env(safe-area-inset-bottom, 0px) + 22px)", display: "flex", flexDirection: "column" }}>
            {[
              "about_text",
              "hero_subtitle",
              "about_hero_subtitle",
              "contact_subtitle",
              "contact_form_subtitle",
            ].includes(editing) ? (
              <textarea
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                data-found-editor-scrollable="true"
                autoFocus rows={6}
                style={{ width: "100%", height: editing === "about_text" ? "min(42dvh, 320px)" : 190, maxHeight: "42dvh", overflowY: "auto", padding: "16px 18px", borderRadius: 18, backgroundColor: "rgba(255,255,255,0.07)", border: `1.5px solid ${GREEN}44`, color: "white", fontSize: 17, outline: "none", resize: "none", lineHeight: 1.55, boxSizing: "border-box", fontFamily: "inherit", overscrollBehavior: "contain", touchAction: "pan-y" }}
              />
            ) : (
              <input
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                data-found-editor-scrollable="true"
                autoFocus
                style={{ width: "100%", padding: "16px 18px", borderRadius: 18, backgroundColor: "rgba(255,255,255,0.07)", border: `1.5px solid ${GREEN}44`, color: "white", fontSize: 17, outline: "none", boxSizing: "border-box" }}
              />
            )}
            <p style={{ margin: "14px 2px 0", ...TYPE.footnote, color: "rgba(255,255,255,0.42)", lineHeight: 1.45 }}>
              Save publishes this copy to the live site.
            </p>
          </div>
        </div>
      )}

      {view === "domain" && (
      <>
      <BackHeader label="Web address" onBack={goBack} />
      <div id="launch-trust" style={{ padding: "10px 20px 0" }}>
        <div style={{ marginBottom: 16 }}>
          <SectionIntro title="Connect a business domain." body="Keep the foundco.app URL while testing, or connect a domain so customers see the business name in the address bar." />
        </div>
        <DomainConnector
          initialDomain={(initialConfig?.custom_domain as string | null) ?? null}
          plan={plan}
          subscriptionStatus={subscriptionStatus}
          companySlug={company.slug}
          contactName={company.contact_name ?? null}
          enableDomainConnectProbe={enableDomainConnectProbe}
        />
      </div>
      </>
      )}

      {view === "features" && (
      <>
      <BackHeader label="Tools on your site" onBack={goBack} />
      <div style={{ padding: "10px 20px 0" }}>
        <SectionIntro title="Choose what customers can do on your site." body="This is about what shows, not what you're paying for - see Billing to change your plan or cancel a paid add-on." />
      </div>
      <SiteFeatureVisibilityPanel
        companyId={company.id}
        features={featureRows}
        disabledAddons={disabledAddons}
      />
      </>
      )}

      {view === "design" && (
      <>
      <BackHeader label="Look" onBack={goBack} />
      <div style={{ padding: "10px 20px 0" }}>
        <SectionIntro title="Change how your whole site looks." body="Color, style, and theme apply everywhere - every page, not just Home." />
      </div>

      {/* COLOR */}
      <div style={{ padding: "18px 20px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, ...TYPE.title, color: "white" }}>Color</h2>
            <p style={{ margin: "4px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
              Your main color - buttons, accents, and highlights across your whole site.
            </p>
          </div>
        </div>

        {(company.logo_url || company.logo_white_url) && (
          <div style={{ marginBottom: 14 }}>
            {!logoColors ? (
              <button
                onClick={fetchLogoColors}
                disabled={detectingLogoColors}
                style={{
                  width: "100%", padding: "14px 18px", borderRadius: 16, cursor: detectingLogoColors ? "default" : "pointer",
                  backgroundColor: "rgba(255,255,255,0.03)", border: `1.5px dashed rgba(255,255,255,0.15)`,
                  color: "rgba(255,255,255,0.75)", fontSize: 14, fontWeight: 700, textAlign: "left",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}
              >
                <span>{detectingLogoColors ? "Reading your logo..." : "Match my logo"}</span>
                {company.logo_url && <img src={company.logo_url} alt="" style={{ height: 20, width: 20, objectFit: "contain", borderRadius: 4, flexShrink: 0 }} />}
              </button>
            ) : (
              <div>
                <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 8 }}>From your logo</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {logoColors.map(hex => {
                    const active = activeColor.toLowerCase() === hex.toLowerCase()
                    return (
                      <button key={hex} onClick={() => saveColor(hex)} disabled={savingColor}
                        style={{
                          display: "flex", alignItems: "center", gap: 8, padding: "8px 14px 8px 8px", borderRadius: 100,
                          backgroundColor: active ? `${GREEN}18` : "rgba(255,255,255,0.03)",
                          border: `1.5px solid ${active ? GREEN + "55" : "rgba(255,255,255,0.1)"}`,
                          cursor: savingColor ? "default" : "pointer",
                        }}>
                        <span style={{ width: 22, height: 22, borderRadius: "50%", backgroundColor: hex, flexShrink: 0, border: "1px solid rgba(255,255,255,0.15)" }} />
                        <span style={{ fontSize: 13, fontWeight: 700, color: active ? GREEN : "rgba(255,255,255,0.8)", fontFamily: "monospace" }}>{hex.toUpperCase()}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            {logoColorError && (
              <p style={{ margin: "8px 2px 0", fontSize: 12, color: "#ff8a80" }}>{logoColorError}</p>
            )}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {palettes.map(p => {
            const active = activeColor.toLowerCase() === p.hex.toLowerCase()
            return (
              <button key={p.hex} onClick={() => saveColor(p.hex)} disabled={savingColor}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 14, textAlign: "left",
                  minWidth: 0, width: "100%", boxSizing: "border-box" as const,
                  backgroundColor: active ? `${GREEN}18` : "rgba(255,255,255,0.03)",
                  border: `1.5px solid ${active ? GREEN + "55" : "rgba(255,255,255,0.07)"}`,
                  cursor: savingColor ? "default" : "pointer",
                }}>
                <span style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: p.hex, flexShrink: 0, border: "1px solid rgba(255,255,255,0.15)" }} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: active ? GREEN : "white" }}>{p.name}</span>
                  <span style={{ display: "block", fontSize: 11, lineHeight: 1.3, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{p.feel}</span>
                </span>
              </button>
            )
          })}
        </div>

        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 14, backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <span style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: /^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : "#333", flexShrink: 0, border: "1px solid rgba(255,255,255,0.15)" }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 11, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginBottom: 2 }}>Your own color</span>
            <input
              value={customHex}
              onChange={e => setCustomHex(e.target.value)}
              onBlur={() => saveColor(customHex)}
              onKeyDown={e => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              placeholder="#2E7D32"
              style={{ width: "100%", background: "none", border: "none", outline: "none", color: "white", fontSize: 14, fontWeight: 700, fontFamily: "monospace" }}
            />
          </span>
        </div>
        {hexError && (
          <p style={{ margin: "8px 2px 0", fontSize: 12, color: "#ff8a80" }}>{hexError}</p>
        )}
      </div>

      {/* STYLE */}
      {(() => {
        const LAYOUT_OPTIONS: { key: LayoutType; label: string; desc: string }[] = [
          { key: "impact",    label: "Impact",    desc: "Bold and high-contrast. Big type, fast first impression." },
          { key: "editorial", label: "Editorial",  desc: "Clean, magazine-style. Calm and polished." },
          { key: "portrait",  label: "Portrait",   desc: "Photo-forward and warm." },
          { key: "cinematic", label: "Cinematic",  desc: "Wide, dramatic photos that fill the screen." },
          { key: "wellness_luxe", label: "Wellness Luxe", desc: "Bright, polished, and serene. Best for spa, salon, and wellness brands." },
          { key: "wellness_cinematic", label: "Wellness Cinematic", desc: "Dramatic, premium, and booking-focused for beauty and appointment brands." },
        ]
        const autoLayout = getLayout(industryCategory, vibe)
        const activeLayoutKey = (activeLayout ?? autoLayout) as LayoutType
        const wellnessLayoutKeys = new Set<LayoutType>(["wellness_luxe", "wellness_cinematic"])
        const wellnessEligibleCategories = new Set(["wellness", "beauty", "healthcare", "fitness"])
        const showWellnessLayouts = wellnessEligibleCategories.has(industryCategory) || wellnessLayoutKeys.has(activeLayoutKey)
        const visibleLayoutOptions = LAYOUT_OPTIONS.filter(opt => showWellnessLayouts || !wellnessLayoutKeys.has(opt.key))
        const swatch = /^#[0-9a-fA-F]{6}$/.test(activeColor) ? activeColor : "#2E7D32"

        function LayoutMockup({ layout }: { layout: LayoutType }) {
          if (layout === "editorial") {
            return (
              <div style={{ display: "flex", height: 56, borderRadius: 8, overflow: "hidden" }}>
                <div style={{ flex: 1, backgroundColor: swatch }} />
                <div style={{ flex: 1, backgroundColor: "#1a1a1a", padding: 8, display: "flex", flexDirection: "column", justifyContent: "center", gap: 5 }}>
                  <div style={{ height: 4, width: "80%", backgroundColor: "rgba(255,255,255,0.8)", borderRadius: 2 }} />
                  <div style={{ height: 4, width: "55%", backgroundColor: "rgba(255,255,255,0.35)", borderRadius: 2 }} />
                </div>
              </div>
            )
          }
          if (layout === "portrait") {
            return (
              <div style={{ position: "relative", height: 56, borderRadius: 18, overflow: "hidden", background: `linear-gradient(160deg, ${swatch} 0%, #1a1a1a 100%)` }}>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 10, display: "flex", justifyContent: "center" }}>
                  <div style={{ height: 5, width: 46, backgroundColor: "#fff", borderRadius: 3 }} />
                </div>
              </div>
            )
          }
          if (layout === "wellness_luxe") {
            return (
              <div style={{ position: "relative", height: 56, borderRadius: 18, overflow: "hidden", backgroundColor: "#FBFCF8", border: "1px solid rgba(255,255,255,0.12)" }}>
                <div style={{ position: "absolute", left: 8, top: 8, bottom: 8, width: 34, borderRadius: 14, backgroundColor: swatch, opacity: 0.55 }} />
                <div style={{ position: "absolute", right: 8, top: 12, width: 42, height: 32, borderRadius: 16, backgroundColor: "#111715" }} />
                <div style={{ position: "absolute", left: 52, top: 18, height: 5, width: 58, backgroundColor: "#111715", borderRadius: 3 }} />
                <div style={{ position: "absolute", left: 52, top: 29, height: 4, width: 36, backgroundColor: "rgba(17,23,21,0.35)", borderRadius: 3 }} />
              </div>
            )
          }
          if (layout === "wellness_cinematic") {
            return (
              <div style={{ position: "relative", height: 56, borderRadius: 10, overflow: "hidden", backgroundColor: "#111715", border: "1px solid rgba(255,255,255,0.12)" }}>
                <div style={{ position: "absolute", inset: 0, backgroundColor: swatch, opacity: 0.38 }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(0,0,0,0.85), rgba(0,0,0,0.34))" }} />
                <div style={{ position: "absolute", left: 12, bottom: 13, height: 5, width: 72, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 3 }} />
                <div style={{ position: "absolute", left: 12, bottom: 24, height: 4, width: 42, backgroundColor: "rgba(255,255,255,0.48)", borderRadius: 3 }} />
                <div style={{ position: "absolute", right: 12, bottom: 12, height: 14, width: 38, borderRadius: 999, backgroundColor: swatch }} />
              </div>
            )
          }
          if (layout === "cinematic") {
            return (
              <div style={{ position: "relative", height: 56, borderRadius: 4, overflow: "hidden", backgroundColor: "#000" }}>
                <div style={{ position: "absolute", top: 12, left: 0, right: 0, bottom: 12, backgroundColor: swatch, opacity: 0.85 }} />
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, backgroundColor: "rgba(255,255,255,0.15)" }} />
                <div style={{ position: "absolute", left: 0, right: 0, top: "50%", transform: "translateY(-50%)", display: "flex", justifyContent: "center" }}>
                  <div style={{ height: 5, width: 54, backgroundColor: "#fff", borderRadius: 3 }} />
                </div>
              </div>
            )
          }
          return (
            <div style={{ position: "relative", height: 56, borderRadius: 8, overflow: "hidden", backgroundColor: swatch }}>
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.75) 100%)" }} />
              <div style={{ position: "absolute", left: 8, right: 8, bottom: 8 }}>
                <div style={{ height: 6, width: "65%", backgroundColor: "#fff", borderRadius: 2, marginBottom: 4 }} />
                <div style={{ height: 4, width: "40%", backgroundColor: "rgba(255,255,255,0.5)", borderRadius: 2 }} />
              </div>
            </div>
          )
        }

        return (
          <div style={{ padding: "26px 20px 0" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, ...TYPE.title, color: "white" }}>Style</h2>
                <p style={{ margin: "4px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                  Found picked the best layout from your onboarding answers. You can change it without losing your content or photos.
                </p>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {visibleLayoutOptions.map(opt => {
                const isActive = activeLayoutKey === opt.key
                const isFoundPick = autoLayout === opt.key
                return (
                  <button key={opt.key} onClick={() => saveLayout(isFoundPick ? null : opt.key)} disabled={savingLayout}
                    style={{
                      padding: 10, borderRadius: 16, textAlign: "left", cursor: savingLayout ? "default" : "pointer",
                      minWidth: 0, width: "100%", boxSizing: "border-box" as const,
                      backgroundColor: isActive ? `${GREEN}18` : "rgba(255,255,255,0.03)",
                      border: `1.5px solid ${isActive ? GREEN + "55" : "rgba(255,255,255,0.07)"}`,
                    }}>
                    <div style={{ marginBottom: 8 }}>
                      <LayoutMockup layout={opt.key} />
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: isActive ? GREEN : "rgba(255,255,255,0.85)" }}>{opt.label}</div>
                    {isFoundPick && (
                      <div style={{ fontSize: 10, fontWeight: 900, color: GREEN, letterSpacing: 1, textTransform: "uppercase", marginTop: 3 }}>
                        Found picked this
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginTop: 2, lineHeight: 1.35 }}>{opt.desc}</div>
                  </button>
                )
              })}
            </div>
            {activeLayout && activeLayout !== autoLayout && (
              <button onClick={() => saveLayout(null)} disabled={savingLayout}
                style={{
                  marginTop: 10, padding: 0, border: "none", background: "transparent", color: GREEN,
                  fontSize: 12, fontWeight: 800, cursor: savingLayout ? "default" : "pointer",
                }}>
                Reset to Found's pick
              </button>
            )}
          </div>
        )
      })()}

      {/* THEME */}
      <div style={{ padding: "26px 20px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, ...TYPE.title, color: "white" }}>Top bar</h2>
            <p style={{ margin: "4px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
              The bar across the top of your site. Light suits dark logos, dark suits light logos.
            </p>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {([
            { dark: false, label: "Light", desc: "White top bar" },
            { dark: true,  label: "Dark",  desc: "Dark top bar, great for light logos" },
          ] as const).map(o => {
            const active = activeNavbarDark === o.dark
            return (
              <button key={String(o.dark)} onClick={() => saveNavbarDarkChoice(o.dark)} disabled={savingNavbarDark}
                style={{
                  padding: 10, borderRadius: 16, textAlign: "left", cursor: savingNavbarDark ? "default" : "pointer",
                  minWidth: 0, width: "100%", boxSizing: "border-box" as const,
                  backgroundColor: active ? `${GREEN}18` : "rgba(255,255,255,0.03)",
                  border: `1.5px solid ${active ? GREEN + "55" : "rgba(255,255,255,0.07)"}`,
                }}>
                <div style={{
                  height: 24, borderRadius: 6, marginBottom: 8, display: "flex", alignItems: "center", padding: "0 8px", gap: 6,
                  backgroundColor: o.dark ? "#111111" : "#ffffff",
                  border: o.dark ? "none" : "1px solid #e0e0e0",
                }}>
                  <div style={{ height: 6, width: 34, borderRadius: 3, backgroundColor: o.dark ? "rgba(255,255,255,0.6)" : "#cccccc" }} />
                  <div style={{ flex: 1 }} />
                  <div style={{ height: 14, width: 30, borderRadius: 3, backgroundColor: /^#[0-9a-fA-F]{6}$/.test(activeColor) ? activeColor : "#2E7D32" }} />
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: active ? GREEN : "rgba(255,255,255,0.85)" }}>{o.label}</div>
                <div style={{ fontSize: 11, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginTop: 2 }}>{o.desc}</div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Persistent change receipt - survives scrolling past all three
          sections, unlike the old per-section pills that faded in 2.5s and
          were easy to miss right when you scrolled on to the next section. */}
      {designChangeCount > 0 && (
        <div style={{
          position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 75,
          padding: "14px 20px max(env(safe-area-inset-bottom, 0px), 20px)",
          backgroundColor: "rgba(15,18,16,0.94)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        }}>
          <button onClick={() => setDesignChangeCount(0)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", ...TYPE.body, cursor: "pointer", padding: 0, flexShrink: 0 }}>
            Dismiss
          </button>
          <span style={{ minWidth: 0, textAlign: "center" }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 800, color: "white" }}>Your site's updated</span>
            <span style={{ display: "block", ...TYPE.footnote, color: "rgba(255,255,255,0.5)" }}>
              {designChangeCount} change{designChangeCount === 1 ? "" : "s"} made - take a look
            </span>
          </span>
          <a
            href={publicSiteOrigin}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "12px 20px", borderRadius: 100, border: "none",
              backgroundColor: GREEN, color: BLACK,
              ...TYPE.footnote, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap", flexShrink: 0,
            }}
          >
            View site
          </a>
        </div>
      )}
      </>
      )}

      {/* Shared confirm-before-delete sheet. Renders above everything else,
          including the full-screen edit sheet, since a Remove button inside
          the item editor also routes through this. */}
      {confirmAction && (
        <>
          <div onClick={() => setConfirmAction(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.7)", zIndex: 96, backdropFilter: "blur(4px)" }} />
          <div style={{ position: "fixed", left: 20, right: 20, bottom: "calc(28px + env(safe-area-inset-bottom))", zIndex: 97, backgroundColor: "#111613", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 24, padding: "22px 20px", boxShadow: "0 -20px 60px rgba(0,0,0,0.5)" }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: "white", marginBottom: 6 }}>{confirmAction.title}</div>
            <p style={{ margin: "0 0 18px", fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.6)" }}>{confirmAction.message}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setConfirmAction(null)} style={{ flex: 1, padding: "13px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "transparent", color: "rgba(255,255,255,0.7)", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Cancel</button>
              <button
                onClick={() => { const action = confirmAction; setConfirmAction(null); action?.onConfirm() }}
                style={{ flex: 1, padding: "13px 0", borderRadius: 14, border: "none", backgroundColor: "#FF453A", color: "white", fontWeight: 800, fontSize: 14, cursor: "pointer" }}
              >
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Shared save-failure toast - a save that silently fails is worse
          than no feedback, since the owner walks away thinking it's live. */}
      {saveError && (
        <div style={{ position: "fixed", left: 16, right: 16, bottom: "calc(90px + env(safe-area-inset-bottom))", zIndex: 80, backgroundColor: "#2A1213", border: "1px solid rgba(255,69,58,0.35)", borderRadius: 16, padding: "13px 16px", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF9B95" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#FF9B95", flex: 1 }}>{saveError}</span>
        </div>
      )}

      {saveNotice && saveNoticeUrl && (
        <>
          <div onClick={() => { setSaveNotice(null); setSaveNoticeUrl(null) }} style={{ position: "fixed", inset: 0, zIndex: 78, backgroundColor: "rgba(0,0,0,0.64)", backdropFilter: "blur(5px)", WebkitBackdropFilter: "blur(5px)" }} />
          <div style={{ position: "fixed", left: 20, right: 20, top: "50%", transform: "translateY(-50%)", zIndex: 80, backgroundColor: "#122018", border: `1px solid ${GREEN}66`, borderRadius: 26, padding: "28px 22px 22px", display: "flex", flexDirection: "column", gap: 16, boxShadow: "0 24px 80px rgba(0,0,0,0.55)" }}>
            <div style={{ width: 54, height: 54, borderRadius: "50%", backgroundColor: GREEN, color: BLACK, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 2 }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
            </div>
            <div>
              <h3 style={{ margin: "0 0 8px", color: "white", fontSize: 25, lineHeight: 1.1, fontWeight: 900 }}>Your website was updated</h3>
              <p style={{ margin: 0, color: "rgba(255,255,255,0.72)", fontSize: 16, lineHeight: 1.45, fontWeight: 700 }}>{saveNotice}</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column" as const, gap: 10, marginTop: 2 }}>
              <a href={saveNoticeUrl} target="_blank" rel="noopener noreferrer" onClick={() => { setSaveNotice(null); setSaveNoticeUrl(null) }} style={{ padding: "15px 0", borderRadius: 16, backgroundColor: GREEN, color: BLACK, textAlign: "center", textDecoration: "none", fontSize: 15, fontWeight: 900 }}>
                View live page
              </a>
              <button onClick={() => { setSaveNotice(null); setSaveNoticeUrl(null) }} style={{ padding: "15px 0", borderRadius: 16, border: "1px solid rgba(255,255,255,0.16)", backgroundColor: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.82)", fontSize: 15, fontWeight: 900, cursor: "pointer" }}>
                Keep editing
              </button>
            </div>
          </div>
        </>
      )}

      {saveNotice && !saveNoticeUrl && (
        <div style={{ position: "fixed", left: 16, right: 16, bottom: "calc(90px + env(safe-area-inset-bottom))", zIndex: 80, backgroundColor: "#111613", border: `1px solid ${GREEN}44`, borderRadius: 16, padding: "13px 16px", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.85)", flex: 1 }}>{saveNotice}</span>
        </div>
      )}

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

// Hub tile - quiet card, no icon badge. Typography carries the hierarchy.
// See DESIGN_DECISIONS.md [2026-07-27].
// Filled circular chevron badge - the "click me" affordance every tappable
// card in the hub uses, big and high-contrast instead of a faint stray mark.
function TapChevronBadge() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M9 6l6 6-6 6"/></svg>
  )
}

// The one gesture for changing a page's photo everywhere it appears - sits
// directly on the live preview image, same idea as a social profile/cover
// photo edit button, so owners are editing the actual thing they're
// looking at instead of hunting for a separate row in a list.
// Edge-to-edge page preview used at the top of every page screen (same
// treatment as the "Your site" preview): the page's photo, its title and a
// line, a camera button, and a link to the live page. No wrapper card.
function PagePreview({ photoUrl, posterUrl, photoId, title, sub, href, onPhoto }: {
  photoUrl?: string | null; posterUrl?: string | null; photoId?: string; title: string; sub?: string; href: string; onPhoto: () => void
}) {
  return (
    <div style={{ position: "relative", height: "clamp(150px, 24dvh, 220px)", overflow: "hidden", backgroundColor: "#1D2A24" }}>
      {photoUrl ? (
        isVideoMedia(photoUrl) ? <VideoPreviewTile src={photoUrl} poster={posterUrl} photoId={photoId} /> : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        )
      ) : (
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, #1a2a1a 0%, #0d1a0d 60%, #080A09 100%)" }} />
      )}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(8,10,9,0) 25%, rgba(8,10,9,0.72) 72%, ${BLACK} 100%)`, pointerEvents: "none" }} />
      <PhotoEditBadge onClick={onPhoto} />
      <div style={{ position: "absolute", left: 20, right: 20, bottom: 12, display: "flex", alignItems: "flex-end", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 22, lineHeight: 1.15, fontWeight: 800, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
          {sub && <div style={{ marginTop: 3, fontSize: 13, color: "rgba(255,255,255,0.78)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "7px 12px", borderRadius: 999, backgroundColor: "rgba(0,0,0,0.45)", color: GREEN, fontSize: 13, fontWeight: 700, flexShrink: 0, textDecoration: "none" }}>
          View page
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>
        </a>
      </div>
    </div>
  )
}

function PageSectionLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginBottom: 10 }}>{children}</div>
}

function PhotoEditBadge({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Change photo"
      style={{
        position: "absolute", top: 12, right: 12, width: 40, height: 40, borderRadius: "50%",
        backgroundColor: "rgba(8,10,9,0.68)", border: "1px solid rgba(255,255,255,0.28)",
        display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)", padding: 0,
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
        <circle cx="12" cy="13" r="4"/>
      </svg>
    </button>
  )
}

type JobIcon = "photo" | "megaphone" | "phone" | "wrench" | "tag" | "pencil" | "grid" | "palette" | "store" | "globe" | "home" | "info" | "menu" | "spark"

function JobGlyph({ icon }: { icon: JobIcon }) {
  const p = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: GREEN, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true }
  switch (icon) {
    case "photo": return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/></svg>
    case "megaphone": return <svg {...p}><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></svg>
    case "phone": return <svg {...p}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>
    case "wrench": return <svg {...p}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.8-.7-.7-2.8z"/></svg>
    case "tag": return <svg {...p}><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>
    case "pencil": return <svg {...p}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
    case "grid": return <svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
    case "store": return <svg {...p}><path d="M4 9 5.5 4h13L20 9"/><path d="M4 9h16v2a3 3 0 0 1-6 0 3 3 0 0 1-4 0 3 3 0 0 1-6 0z"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/></svg>
    case "globe": return <svg {...p}><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/></svg>
    case "home": return <svg {...p}><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>
    case "info": return <svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>
    case "menu": return <svg {...p}><path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 0-3 2-3 6s1 4 3 4v8"/></svg>
    case "spark": return <svg {...p}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>
    case "palette": return <svg {...p}><circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/><path d="M12 21a3 3 0 0 1 0-6h2"/></svg>
  }
}


// Renders straight onto document.body, escaping any ancestor's stacking
// context. Without this, a fixed-position full-screen panel nested inside
// a `position: sticky` ancestor (like BackHeader below) can never visually
// out-rank a sibling z-indexed element elsewhere in the tree (the app's own
// persistent dashboard header) no matter how high its own z-index is set -
// z-index only competes within the nearest ancestor stacking context.
// Same pattern already used in LeadContactSheet/ActivateOverlay/etc.
function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(children, document.body)
}

// Shared back-to-hub header for every drilled-in page/section. Sticks under the
// main dashboard header (via --found-header-h, measured in SiteEditor) so the
// owner always has a way back without scrolling to the top of a long section.
// When `pages` is given, tapping the section label drops down a full-width
// panel (portaled to body - see Portal above) instead of a hub detour.
function BackHeader({ label, onBack, pages, currentView, onNavigate }: {
  label: string
  onBack: () => void
  pages?: { view: View; label: string }[]
  currentView?: View
  onNavigate?: (view: View) => void
}) {
  const [open, setOpen] = useState(false)
  const current = pages?.find(p => p.view === currentView)
  const canSwitch = Boolean(pages && pages.length > 0 && onNavigate)
  // One header for every Edit My Site screen (approved Dec 14): back arrow,
  // page name centered, and "Pages" on the right to jump between pages.
  return (
    <>
      <TabPageHeader
        gutter={20}
        title={current?.label ?? label}
        leading={
          <button type="button" onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: GREEN, cursor: "pointer", padding: 0 }}>
            <BackArrow />
          </button>
        }
        actions={canSwitch ? (
          <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} style={{ minHeight: 44, display: "flex", alignItems: "center", gap: 5, padding: "0 4px 0 8px", border: "none", background: "none", color: GREEN, fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
            Pages
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 0.18s ease" }}><polyline points="6 9 12 15 18 9"/></svg>
          </button>
        ) : undefined}
      />
      {canSwitch && pages && onNavigate && (
        <PagesPanel open={open} onClose={() => setOpen(false)} top="var(--found-topbar-h, 56px)" pages={pages} currentView={currentView} onNavigate={v => { setOpen(false); onNavigate(v) }} />
      )}
    </>
  )
}

// The approved page switcher (July 28): a full-width numbered list that
// drops down from under the bar it belongs to. Used by each page's header
// and by the "Pages" button on the "Your site" screen.
function PagesPanel({ open, onClose, top, pages, currentView, onNavigate }: {
  open: boolean
  onClose: () => void
  top: string
  pages: { view: View; label: string }[]
  currentView?: View
  onNavigate: (view: View) => void
}) {
  return (
    <Portal>
      <div
        onClick={onClose}
        style={{
          // Starts at the same offset as the panel, not inset:0 - the
          // scrim must not dim the FOUND header or this row above it,
          // that's the whole point of keeping them visible.
          position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 65,
          top: top,
          backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(3px)", WebkitBackdropFilter: "blur(3px)",
          opacity: open ? 1 : 0, visibility: open ? "visible" : "hidden",
          transition: "opacity 190ms ease",
        }}
      />
      <div style={{
        position: "fixed", left: 0, right: 0, zIndex: 70,
        top: top,
        height: "60vh",
        backgroundColor: "#111111",
        borderBottom: `3px solid ${GREEN}`,
        boxShadow: "0 24px 50px rgba(0,0,0,0.5)",
        transform: open ? "translateY(0)" : "translateY(-100%)",
        transition: "transform 190ms cubic-bezier(0.4, 0, 0.2, 1)",
        visibility: open ? "visible" : "hidden",
        overflowY: "auto",
        padding: "14px 24px 20px",
      }}>
        {/* Small, deliberate "you're editing, not browsing" anchor - the
            list itself is modeled on the public site's own nav, so this
            quiet label plus the per-row edit icon below are there so the
            admin/editing context reads even if the eye locks onto the
            big list before registering the surrounding dashboard chrome. */}
        <div style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginBottom: 10 }}>Editing - jump to a page</div>
        {pages.map((p, i) => {
          const active = p.view === currentView
          return (
            <button
              key={p.view}
              type="button"
              disabled={active}
              onClick={() => { onNavigate(p.view); onClose() }}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, width: "100%",
                padding: "17px 0", border: "none", borderBottom: "1px solid rgba(255,255,255,0.1)",
                backgroundColor: "transparent", textAlign: "left", cursor: active ? "default" : "pointer",
              }}
            >
              <span style={{ display: "flex", alignItems: "baseline", gap: 16, minWidth: 0 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: GREEN, letterSpacing: "0.1em", flexShrink: 0 }}>{String(i + 1).padStart(2, "0")}</span>
                <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.02em", color: active ? GREEN : "white" }}>{p.label}</span>
              </span>
              {active ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              )}
            </button>
          )
        })}
      </div>
    </Portal>
  )
}

// Business Info field - saves itself on blur, no Save button. Matches the
// "easy as taking a picture" bar: type, look away, it's already saved.
function BizInfoField({ label, value, placeholder, type, saving, justSaved, onSave }: {
  label: string; value: string; placeholder: string; type?: string
  saving: boolean; justSaved: boolean; onSave: (value: string) => Promise<boolean>
}) {
  const [local, setLocal] = useState(value)
  useEffect(() => { setLocal(value) }, [value])
  return (
    <div style={{ borderRadius: 16, padding: "14px 15px", backgroundColor: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{label}</span>
        {(saving || justSaved) && (
          <span style={{ ...TYPE.footnote, color: justSaved ? GREEN : `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{saving ? "Saving..." : "Saved"}</span>
        )}
      </div>
      <input
        type={type ?? "text"}
        value={local}
        onChange={e => setLocal(e.target.value)}
        onBlur={async () => {
          if (local.trim() === value.trim()) return
          // Snap the visible text back if the save was rejected (bad format
          // or a network failure) - otherwise the input keeps showing text
          // that was never actually saved, with no indication it didn't take.
          const ok = await onSave(local)
          if (!ok) setLocal(value)
        }}
        placeholder={placeholder}
        style={{ width: "100%", background: "none", border: "none", outline: "none", color: "white", fontSize: 17, fontWeight: 500, fontFamily: "inherit", padding: 0 }}
      />
    </div>
  )
}

function SectionIntro({ eyebrow, title, body }: { eyebrow?: string; title: string; body: string }) {
  return (
    <div>
      {eyebrow && <div style={{ ...TYPE.caption, color: GREEN, marginBottom: 8 }}>{eyebrow}</div>}
      <h2 style={{ margin: 0, ...TYPE.title, color: "white" }}>{title}</h2>
      <p style={{ margin: "6px 0 0", ...TYPE.footnote, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.45 }}>{body}</p>
    </div>
  )
}

// Groups several EditRows (with bordered={false}) into one continuous
// surface with hairline dividers between rows, instead of a separate
// bordered bubble per field - same fix the Estimate builder shipped for
// its own "feels like a database" complaint (five boxes -> one surface).
function EditRowGroup({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.03)", overflow: "hidden" }}>
      {children}
    </div>
  )
}

// Shared editable row: plain-noun label (not a "Change ___" command) with the
// current value below and an explicit green "Edit" pill - the same pattern
// Homepage's headline/supporting-line rows already use. Pass bordered={false}
// to render as a flush row inside an EditRowGroup instead of its own bubble.
function EditRow({ label, value, placeholder, big, onClick, isSaved, bordered = true, divider = false }: {
  label: string; value: string; placeholder: string; big?: boolean; onClick: () => void; isSaved?: boolean
  bordered?: boolean; divider?: boolean
}) {
  return (
    <button onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: 14, width: "100%", boxSizing: "border-box" as const,
      padding: bordered ? 14 : "16px 16px",
      borderRadius: bordered ? 18 : 0,
      border: bordered ? "1px solid rgba(255,255,255,0.08)" : "none",
      borderBottom: divider ? "1px solid rgba(255,255,255,0.06)" : "none",
      backgroundColor: bordered ? "rgba(255,255,255,0.035)" : "transparent",
      textAlign: "left", cursor: "pointer", position: "relative",
    }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", ...TYPE.caption, color: "rgba(255,255,255,0.48)", marginBottom: 5 }}>{label}</span>
        <span style={{
          display: "block",
          fontSize: big ? 22 : 15,
          fontWeight: big ? 300 : 700,
          letterSpacing: big ? "-0.02em" : undefined,
          lineHeight: big ? 1.15 : 1.35,
          color: value ? "white" : "rgba(255,255,255,0.32)",
          fontStyle: value ? "normal" : "italic",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
          {value || placeholder}
        </span>
      </span>
      <span style={{ color: GREEN, fontSize: 13, fontWeight: 900, flexShrink: 0 }}>Edit</span>
      {isSaved && <div style={{ position: "absolute", top: 8, right: 8, width: 8, height: 8, borderRadius: "50%", backgroundColor: GREEN, boxShadow: `0 0 6px ${GREEN}` }}/>}
    </button>
  )
}
// Page Tab

// Tap To Edit pill

// AI Bar
function AIBar({ label, isLoading, color, onTap }: { label: string; isLoading: boolean; color: string; onTap: () => void }) {
  return (
    <button onClick={onTap} disabled={isLoading} style={{
      width: "100%", marginTop: 10, padding: "13px 18px",
      borderRadius: 16, border: `1px solid ${color}22`,
      background: `linear-gradient(90deg, ${color}0f, transparent)`,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      cursor: isLoading ? "default" : "pointer",
    }}>
      <span style={{ fontSize: 13, color: isLoading ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.55)", fontWeight: 500 }}>
        {label}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 100, backgroundColor: isLoading ? "rgba(255,255,255,0.05)" : `${color}18`, border: `1px solid ${color}33` }}>
        {isLoading ? <Spinner color={color}/> : <span style={{ fontSize: 13 }}>AI</span>}
        <span style={{ fontSize: 12, fontWeight: 700, color: isLoading ? "rgba(255,255,255,0.25)" : color }}>
          {isLoading ? "Writing..." : "Rewrite"}
        </span>
      </div>
    </button>
  )
}

// Spinner
function Spinner({ color }: { color: string }) {
  return (
    <div style={{ width: 12, height: 12, borderRadius: "50%", border: `2px solid ${color}33`, borderTopColor: color, animation: "spin 0.7s linear infinite" }}/>
  )
}

// Service Card
function ServiceEditorPage({ title, initialName, initialDesc, onCancel, onSave, onRemove }: {
  title: string; initialName: string; initialDesc: string
  onCancel: () => void; onSave: (name: string, desc: string) => void; onRemove?: () => void
}) {
  const [name, setName] = useState(initialName)
  const [desc, setDesc] = useState(initialDesc)
  const canSave = name.trim().length > 0
  return (
    <Portal>
      <div style={{ position: "fixed", inset: 0, zIndex: 90, backgroundColor: BLACK, display: "flex", flexDirection: "column", paddingTop: "env(safe-area-inset-top)" }}>
        <div style={{ display: "flex", alignItems: "center", minHeight: 56, padding: "0 8px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <button onClick={onCancel} aria-label="Back" style={{ width: 44, height: 44, border: "none", background: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <div style={{ flex: 1, textAlign: "center", fontSize: 17, fontWeight: 700, color: "white" }}>{title}</div>
          <div style={{ width: 44 }} />
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 20px calc(24px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: 16 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ ...TYPE.caption, color: "rgba(255,255,255,0.55)" }}>Service name</span>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Home theater setup"
              style={{ width: "100%", padding: "14px 16px", borderRadius: 14, backgroundColor: "#161B18", border: "1px solid rgba(255,255,255,0.1)", color: "white", fontSize: 17, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ ...TYPE.caption, color: "rgba(255,255,255,0.55)" }}>What&apos;s included</span>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={6} placeholder="A short line customers read on your site"
              style={{ width: "100%", padding: "14px 16px", borderRadius: 14, backgroundColor: "#161B18", border: "1px solid rgba(255,255,255,0.1)", color: "white", fontSize: 16, lineHeight: 1.5, outline: "none", resize: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
          </label>
          <button onClick={() => canSave && onSave(name.trim(), desc.trim())} disabled={!canSave} style={{ minHeight: 52, borderRadius: 14, border: "none", backgroundColor: canSave ? GREEN : "rgba(255,255,255,0.08)", color: canSave ? BLACK : "rgba(255,255,255,0.3)", fontSize: 16, fontWeight: 700, cursor: canSave ? "pointer" : "default" }}>
            Save
          </button>
          {onRemove && (
            <button onClick={onRemove} style={{ minHeight: 48, borderRadius: 14, border: "none", background: "none", color: "#FF6B6B", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
              Remove this service
            </button>
          )}
        </div>
      </div>
    </Portal>
  )
}

