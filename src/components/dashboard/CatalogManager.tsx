"use client"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"

import React, { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { useFoundConfirm } from "@/components/dashboard/FoundConfirm"
import Link from "next/link"
import { updateMenuItems, uploadMenuItemPhoto } from "@/app/dashboard/(app)/site/actions"
import { TYPE, TEXT_OPACITY, GREEN, BLACK } from "@/lib/dashboard/typography"
import type { CatalogSettings } from "@/types/company"
import { getPublicSiteOrigin } from "@/lib/siteUrl"
import { formatCatalogPrice, normalizeCatalogPriceInput } from "@/lib/catalogPricing"

type CatalogDetail = { label: string; value: string }
type CatalogOption = { label: string; choices: string[] }
type CatalogVariant = { id: string; options: Record<string, string>; stock: number | null }
type FulfillmentMode = "pickup" | "shipping" | "both" | "unavailable"
type CatalogItem = {
  name: string
  description: string
  price: string | null
  photo_url?: string | null
  images?: string[] | null
  details?: CatalogDetail[] | null
  options?: CatalogOption[] | null
  variants?: CatalogVariant[] | null
  inventory_tracking?: boolean | null
  fulfillment?: "inherit" | FulfillmentMode | null
  availability?: "active" | "hidden" | "sold_out" | null
  sizes?: string | null
  materials?: string | null
  shipping_note?: string | null
}
type CatalogCategory = { category: string; items: CatalogItem[]; catalog_settings?: CatalogSettings | null }
type CatalogMode = "menu" | "products"
type ItemDraft = {
  name: string
  price: string
  description: string
  photo_url: string
  images: string[]
  sizes: string
  materials: string
  shipping_note: string
  details: CatalogDetail[]
  options: CatalogOption[]
  variants: CatalogVariant[]
  inventory_tracking: boolean
  availability: "active" | "hidden" | "sold_out"
}

type Props = {
  mode: CatalogMode
  companyName: string
  slug: string
  initialCategories: CatalogCategory[]
  customDomain?: string | null
  embedded?: boolean
}

const COPY = {
  menu: {
    title: "Menu",
    eyebrow: "What guests can order",
    body: "Keep the food people can buy from your site simple, current, and easy to choose.",
    previewPath: "/menu",
    previewLabel: "View live menu",
    categoryNoun: "menu category",
    itemNoun: "menu item",
    addCategory: "Add a menu category",
    addItem: "Add menu item",
    emptyTitle: "Start with one category.",
    emptyBody: "Add Tacos, Plates, Drinks, or whatever makes the menu easy to scan.",
    categoryPlaceholder: "e.g. Tacos, Plates, Drinks",
    itemPlaceholder: "Menu item name",
    descPlaceholder: "Ingredients, allergens, prep notes, or what makes it special",
    save: "Save to Menu",
    photoLabel: "Dish photos",
    photoHelp: "Food photos help customers choose faster. If you skip one, the live menu card becomes text-only.",
    descHelp: "On the live menu, descriptions are shortened for quick scanning. Put the strongest detail first.",
  },
  products: {
    title: "Products",
    eyebrow: "Shop setup",
    body: "Build the products customers can see, understand, and buy from your site.",
    previewPath: "/shop",
    previewLabel: "View live shop",
    categoryNoun: "product category",
    itemNoun: "product",
    addCategory: "Add a product category",
    addItem: "Add product",
    emptyTitle: "Start with one product category.",
    emptyBody: "Add Shirts, Hats, Featured, or another simple group customers understand immediately.",
    categoryPlaceholder: "e.g. Shirts, Hats, Featured",
    itemPlaceholder: "Product name",
    descPlaceholder: "Short description customers will see first",
    save: "Save Product",
    photoLabel: "Product photos",
    photoHelp: "Product photos help customers decide faster. If you skip one, the shop card stays text-first.",
    descHelp: "Keep this short. Customers see the first lines before they open the product.",
  },
} as const

const EMPTY_DRAFT: ItemDraft = { name: "", price: "", description: "", photo_url: "", images: [], sizes: "", materials: "", shipping_note: "", details: [], options: [], variants: [], inventory_tracking: false, availability: "active" }
const DEFAULT_SETTINGS: Required<CatalogSettings> = { fulfillment: "both", payment_behavior: "online_required" }
const SIZE_PRESET = ["XS", "S", "M", "L", "XL", "XXL"]
const COMMON_SIZE_PRESET = ["Small", "Medium", "Large", "XL"]
const COLOR_PRESET = ["Black", "White", "Gray", "Blue", "Green", "Red"]

function uniqueImages(item: CatalogItem | ItemDraft) {
  return Array.from(new Set([item.photo_url || "", ...(item.images ?? [])].map(image => image.trim()).filter(Boolean))).slice(0, 6)
}

function titleCase(value: string) {
  return value.trim().replace(/\s+/g, " ").replace(/\b\w/g, char => char.toUpperCase())
}

function normalizeOptions(options: CatalogOption[] | null | undefined) {
  const map = new Map<string, { label: string; choices: string[] }>()
  for (const option of options ?? []) {
    const label = titleCase(option.label || "")
    if (!label) continue
    const key = label.toLowerCase()
    const current = map.get(key) ?? { label, choices: [] }
    for (const choice of option.choices ?? []) {
      const clean = String(choice || "").trim().replace(/\s+/g, " ")
      if (clean && !current.choices.some(existing => existing.toLowerCase() === clean.toLowerCase())) current.choices.push(clean)
    }
    current.choices = current.choices.slice(0, 24)
    map.set(key, current)
  }
  return Array.from(map.values()).filter(option => option.choices.length).slice(0, 4)
}

function variantId(options: Record<string, string>) {
  return Object.entries(options).map(([label, value]) => `${label}:${value}`).join("|")
}

function buildVariantMatrix(options: CatalogOption[]) {
  const normalized = normalizeOptions(options)
  if (!normalized.length) return []
  let rows: Record<string, string>[] = [{}]
  for (const option of normalized) {
    const next: Record<string, string>[] = []
    for (const row of rows) {
      for (const choice of option.choices) next.push({ ...row, [option.label]: choice })
    }
    rows = next.slice(0, 500)
  }
  return rows.map(optionsRecord => ({ id: variantId(optionsRecord), options: optionsRecord, stock: null as number | null }))
}

function normalizeVariants(options: CatalogOption[], variants: CatalogVariant[] | null | undefined, trackInventory: boolean) {
  const matrix = buildVariantMatrix(options)
  const existing = new Map<string, CatalogVariant>()
  for (const variant of variants ?? []) {
    if (variant?.id) existing.set(variant.id, variant)
    if (variant?.options) existing.set(variantId(variant.options), variant)
  }
  return matrix.map(variant => {
    const previous = existing.get(variant.id)
    const rawStock = previous?.stock
    const stock = trackInventory ? (rawStock === null || rawStock === undefined ? null : Math.max(0, Math.floor(Number(rawStock)))) : null
    return { ...variant, stock: Number.isFinite(stock as number) ? stock : null }
  })
}

function normalizeSettings(settings: CatalogSettings | null | undefined): Required<CatalogSettings> {
  const fulfillment = settings?.fulfillment === "pickup" || settings?.fulfillment === "shipping" || settings?.fulfillment === "both" || settings?.fulfillment === "unavailable" ? settings.fulfillment : DEFAULT_SETTINGS.fulfillment
  const paymentBehavior = settings?.payment_behavior === "pay_later" ? "pay_later" : DEFAULT_SETTINGS.payment_behavior
  return { fulfillment, payment_behavior: paymentBehavior }
}
function normalizeCategories(categories: CatalogCategory[], settings?: CatalogSettings) {
  const normalizedSettings = settings ? normalizeSettings(settings) : null
  return categories.map((category, categoryIndex) => ({
    category: category.category,
    catalog_settings: categoryIndex === 0 ? (normalizedSettings ?? normalizeSettings(category.catalog_settings)) : null,
    items: category.items.map((item) => {
      const images = uniqueImages(item)
      const options = normalizeOptions(item.options)
      const inventoryTracking = Boolean(item.inventory_tracking)
      const variants = normalizeVariants(options, item.variants, inventoryTracking)
      return {
        name: item.name,
        description: item.description,
        price: item.price,
        photo_url: images[0] ?? null,
        images: images.length ? images : null,
        details: item.details?.filter(detail => detail.label.trim() && detail.value.trim()) ?? null,
        options: options.length ? options : null,
        variants: variants.length ? variants : null,
        inventory_tracking: inventoryTracking,
        fulfillment: item.fulfillment ?? "inherit",
        availability: item.availability ?? "active",
        sizes: item.sizes?.trim() || null,
        materials: item.materials?.trim() || null,
        shipping_note: item.shipping_note?.trim() || null,
      }
    }),
  }))
}
function priceLabel(price: string | null | undefined) {
  return formatCatalogPrice(price)
}

function inputStyle(extra: React.CSSProperties = {}): React.CSSProperties {
  return { width: "100%", boxSizing: "border-box", padding: "14px 15px", borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.11)", color: "white", ...TYPE.body, outline: "none", ...extra }
}

export default function CatalogManager({ mode, companyName, slug, initialCategories, customDomain, embedded = false }: Props) {
  const copy = COPY[mode]
  const isProducts = mode === "products"
  const initialSettings = normalizeSettings(initialCategories.find(category => category.catalog_settings)?.catalog_settings ?? initialCategories[0]?.catalog_settings)
  const [catalogSettings, setCatalogSettings] = useState<Required<CatalogSettings>>(initialSettings)
  const [categories, setCategories] = useState<CatalogCategory[]>(normalizeCategories(initialCategories, initialSettings))
  const [addingCategory, setAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null)
  const [categoryDraftName, setCategoryDraftName] = useState("")
  const [editingItem, setEditingItem] = useState<{ catIndex: number; itemIndex: number | null } | null>(null)
  const [itemDraft, setItemDraft] = useState<ItemDraft>(EMPTY_DRAFT)
  const [showDetails, setShowDetails] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [openCat, setOpenCat] = useState<number | null>(null)
  const [catSearch, setCatSearch] = useState("")
  const [showFulfillment, setShowFulfillment] = useState(false)
  const { confirm: foundConfirm, confirmElement } = useFoundConfirm()

  const sheetOpen = Boolean(editingItem)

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

  const itemCount = categories.reduce((sum, category) => sum + category.items.length, 0)
  const searchTerm = search.trim().toLowerCase()
  const searchResults = searchTerm
    ? categories.flatMap((category, catIndex) => category.items.map((item, itemIndex) => ({ item, catIndex, itemIndex })))
      .filter(({ item, catIndex }) => item.name.toLowerCase().includes(searchTerm) || item.description.toLowerCase().includes(searchTerm) || categories[catIndex].category.toLowerCase().includes(searchTerm))
    : []
  const publicHref = `${getPublicSiteOrigin(slug, customDomain)}${copy.previewPath}`
  const fulfillmentLabel = catalogSettings.fulfillment === "both" ? (isProducts ? "Pickup and shipping" : "Pickup and delivery") : catalogSettings.fulfillment === "shipping" ? (isProducts ? "Shipping only" : "Delivery only") : catalogSettings.fulfillment === "pickup" ? "Pickup only" : "Checkout paused"

  async function persist(next: CatalogCategory[], settings = catalogSettings) {
    const previous = categories
    setCategories(normalizeCategories(next, settings))
    setSaving(true)
    setError(null)
    const result = await updateMenuItems(normalizeCategories(next, settings))
    setSaving(false)
    if ("error" in result) {
      setCategories(previous)
      setError(result.error || "Could not save. Try again.")
      return false
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
    return true
  }


  async function saveSettings(nextSettings: Required<CatalogSettings>) {
    setCatalogSettings(nextSettings)
    await persist(categories, nextSettings)
  }
  async function addCategory() {
    const name = newCategoryName.trim()
    if (!name || saving) return
    const ok = await persist([...categories, { category: name, items: [] }])
    if (ok) {
      setNewCategoryName("")
      setAddingCategory(false)
    }
  }

  async function removeCategory(index: number) {
    if (saving) return
    const next = [...categories]
    next.splice(index, 1)
    await persist(next)
  }

  async function saveCategoryName(index: number) {
    const name = categoryDraftName.trim()
    if (!name || saving) {
      setEditingCategoryIndex(null)
      return
    }
    const next = categories.map((category, categoryIndex) => categoryIndex === index ? { ...category, category: name } : category)
    const ok = await persist(next)
    if (ok) setEditingCategoryIndex(null)
  }

  function openItem(catIndex: number, itemIndex: number | null) {
    const item = itemIndex !== null ? categories[catIndex]?.items[itemIndex] : null
    const images = item ? uniqueImages(item) : []
    setError(null)
    const options = normalizeOptions(item?.options)
    const trackInventory = Boolean(item?.inventory_tracking)
    setShowDetails(Boolean(options.length || item?.sizes || item?.materials || item?.shipping_note || item?.details?.length || trackInventory))
    setItemDraft({
      name: item?.name ?? "",
      price: item?.price ?? "",
      description: item?.description ?? "",
      photo_url: images[0] ?? "",
      images,
      sizes: item?.sizes ?? "",
      materials: item?.materials ?? "",
      shipping_note: item?.shipping_note ?? "",
      details: item?.details ?? [],
      options,
      variants: normalizeVariants(options, item?.variants, trackInventory),
      inventory_tracking: trackInventory,
      availability: item?.availability ?? "active",
    })
    setEditingItem({ catIndex, itemIndex })
  }

  async function saveItem() {
    if (!editingItem || saving) return
    const name = itemDraft.name.trim()
    if (!name) return
    const images = uniqueImages(itemDraft)
    const details = itemDraft.details.filter(detail => detail.label.trim() && detail.value.trim())
    const options = normalizeOptions(itemDraft.options)
    const variants = normalizeVariants(options, itemDraft.variants, itemDraft.inventory_tracking)
    const nextItem: CatalogItem = {
      name,
      price: itemDraft.price.trim() ? normalizeCatalogPriceInput(itemDraft.price) ?? itemDraft.price.trim() : null,
      description: itemDraft.description.trim(),
      photo_url: images[0] ?? null,
      images: images.length ? images : null,
      details: details.length ? details : null,
      options: options.length ? options : null,
      variants: variants.length ? variants : null,
      inventory_tracking: itemDraft.inventory_tracking,
      fulfillment: "inherit",
      availability: itemDraft.availability,
      sizes: itemDraft.sizes.trim() || null,
      materials: itemDraft.materials.trim() || null,
      shipping_note: itemDraft.shipping_note.trim() || null,
    }
    const next = categories.map((category, categoryIndex) => {
      if (categoryIndex !== editingItem.catIndex) return category
      const items = [...category.items]
      if (editingItem.itemIndex === null) items.push(nextItem)
      else items[editingItem.itemIndex] = nextItem
      return { ...category, items }
    })
    const ok = await persist(next)
    if (ok) setEditingItem(null)
  }

  async function toggleSoldOut(catIndex: number, itemIndex: number) {
    if (saving) return
    const next = categories.map((category, categoryIndex) => categoryIndex !== catIndex ? category : {
      ...category,
      items: category.items.map((item, index) => index !== itemIndex ? item : { ...item, availability: item.availability === "sold_out" ? "active" as const : "sold_out" as const }),
    })
    await persist(next)
  }

  function renderItemRow(item: CatalogItem, catIndex: number, itemIndex: number, divider: boolean, categoryLabel?: string) {
    const image = uniqueImages(item)[0]
    const soldOut = item.availability === "sold_out"
    const hidden = item.availability === "hidden"
    const initials = item.name.split(/\s+/).filter(Boolean).map(word => word[0]).join("").slice(0, 2).toUpperCase()
    const sub = soldOut ? "Sold out" : hidden ? "Hidden from your site" : categoryLabel ?? (item.description || "Tap to edit")
    return (
      <div key={`${catIndex}-${itemIndex}-${item.name}`} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 14px", borderTop: divider ? DIVIDER : "none" }}>
        <button onClick={() => openItem(catIndex, itemIndex)} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, padding: 0, border: "none", background: "none", color: "white", textAlign: "left", cursor: "pointer" }}>
          {image
            ? <img src={image} alt="" style={{ width: 48, height: 48, borderRadius: 10, objectFit: "cover", flexShrink: 0, opacity: soldOut ? 0.45 : 1 }} />
            : <span style={{ width: 48, height: 48, borderRadius: 10, flexShrink: 0, backgroundColor: "rgba(255,255,255,0.07)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.55)", fontSize: 15, fontWeight: 700 }}>{initials}</span>}
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: soldOut ? 0.5 : 1 }}>{item.name}</span>
            <span style={{ display: "block", marginTop: 2, fontSize: 13, color: soldOut ? "#F0B54A" : "rgba(255,255,255,0.55)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>
          </span>
          <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: item.price ? "white" : "rgba(255,255,255,0.4)", opacity: soldOut ? 0.5 : 1 }}>{item.price ? priceLabel(item.price) : "No price"}</span>
        </button>
        <button role="switch" aria-checked={!soldOut} aria-label={soldOut ? `${item.name} is sold out. Turn back on` : `Mark ${item.name} sold out`} onClick={() => void toggleSoldOut(catIndex, itemIndex)} disabled={saving} style={{ position: "relative", width: 46, height: 28, flexShrink: 0, borderRadius: 14, border: "none", padding: 0, cursor: "pointer", backgroundColor: soldOut ? "rgba(255,255,255,0.18)" : GREEN, transition: "background-color 0.2s" }}>
          <span style={{ position: "absolute", top: 2, left: soldOut ? 2 : 20, width: 24, height: 24, borderRadius: "50%", backgroundColor: "white", boxShadow: "0 1px 3px rgba(0,0,0,0.35)", transition: "left 0.2s" }} />
        </button>
      </div>
    )
  }

  async function removeItem(catIndex: number, itemIndex: number) {
    if (saving) return
    const next = categories.map((category, categoryIndex) => {
      if (categoryIndex !== catIndex) return category
      const items = [...category.items]
      items.splice(itemIndex, 1)
      return { ...category, items }
    })
    const ok = await persist(next)
    if (ok) setEditingItem(null)
  }

  async function handlePhotoUpload(file: File) {
    setUploading(true)
    const formData = new FormData()
    formData.append("file", file)
    const result = await uploadMenuItemPhoto(formData)
    setUploading(false)
    if ("url" in result) {
      setItemDraft((prev) => {
        const images = Array.from(new Set([...(prev.images ?? []), result.url])).slice(0, 6)
        return { ...prev, photo_url: prev.photo_url || result.url, images }
      })
    } else setError(result.error || "Photo could not upload.")
  }

  function setDraftOptions(options: CatalogOption[]) {
    setItemDraft((prev) => {
      const normalized = normalizeOptions(options)
      return { ...prev, options: normalized, variants: normalizeVariants(normalized, prev.variants, prev.inventory_tracking) }
    })
    setShowDetails(true)
  }

  function addPresetOption(label: string, choices: string[]) {
    setDraftOptions([...itemDraft.options.filter(option => option.label.toLowerCase() !== label.toLowerCase()), { label, choices }])
  }

  function toggleChoice(label: string, choice: string) {
    const existing = normalizeOptions(itemDraft.options)
    const current = existing.find(option => option.label.toLowerCase() === label.toLowerCase()) ?? { label, choices: [] }
    const choices = current.choices.some(value => value.toLowerCase() === choice.toLowerCase())
      ? current.choices.filter(value => value.toLowerCase() !== choice.toLowerCase())
      : [...current.choices, choice]
    setDraftOptions([...existing.filter(option => option.label.toLowerCase() !== label.toLowerCase()), { label, choices }])
  }

  function removeDraftOption(label: string) {
    setDraftOptions(itemDraft.options.filter(option => option.label.toLowerCase() !== label.toLowerCase()))
  }

  function updateVariantStock(id: string, value: string) {
    setItemDraft((prev) => ({
      ...prev,
      variants: normalizeVariants(prev.options, prev.variants, prev.inventory_tracking).map(variant => variant.id === id ? { ...variant, stock: value.trim() === "" ? null : Math.max(0, Math.floor(Number(value) || 0)) } : variant),
    }))
  }
  function removeDraftImage(image: string) {
    setItemDraft((prev) => {
      const images = prev.images.filter(url => url !== image)
      return { ...prev, images, photo_url: prev.photo_url === image ? images[0] ?? "" : prev.photo_url }
    })
  }

  return (
    <main style={{ minHeight: embedded ? undefined : "100dvh", backgroundColor: embedded ? "transparent" : BLACK, padding: embedded ? "18px 0 0" : "0 20px 140px" }}>
      {!embedded && <TabPageHeader bleed={20} gutter={20} title={copy.title} />}
      <div style={{ maxWidth: embedded ? undefined : 820, margin: embedded ? undefined : "0 auto" }}>
        {!embedded && (
          <>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, margin: "16px 0 28px" }}>
              <div>
                <p style={{ margin: 0, ...TYPE.body, lineHeight: 1.5, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{copy.body}</p>
              </div>
              {saved && <div style={{ flexShrink: 0, borderRadius: 100, padding: "7px 12px", backgroundColor: `${GREEN}16`, color: GREEN, ...TYPE.footnote, fontWeight: 800 }}>Saved</div>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 26 }}>
              <a href={publicHref} target="_blank" rel="noreferrer" style={{ textDecoration: "none", borderRadius: 16, padding: "14px 15px", backgroundColor: "rgba(255,255,255,0.055)", border: "1px solid rgba(255,255,255,0.08)", color: "white", ...TYPE.subhead, fontWeight: 750 }}>{copy.previewLabel}</a>
              <Link href="/site" style={{ textDecoration: "none", borderRadius: 16, padding: "14px 15px", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.subhead, fontWeight: 650 }}>Edit site</Link>
            </div>
          </>
        )}

        {embedded && saved && <div style={{ marginBottom: 12, borderRadius: 100, padding: "9px 12px", backgroundColor: `${GREEN}16`, color: GREEN, ...TYPE.footnote, fontWeight: 900, textAlign: "center" }}>Saved</div>}

        {error && <p style={{ margin: "0 0 12px", borderRadius: 14, padding: "12px 13px", backgroundColor: "rgba(255,69,58,0.13)", border: "1px solid rgba(255,69,58,0.28)", color: "#FF453A", ...TYPE.footnote, fontWeight: 760 }}>{error}</p>}

        {categories.length === 0 && !addingCategory ? (
          <div style={{ borderRadius: 16, backgroundColor: ROW_BG, padding: "40px 22px", textAlign: "center" }}>
            <p style={{ margin: "0 0 8px", ...TYPE.title, color: "white" }}>{copy.emptyTitle}</p>
            <p style={{ margin: "0 auto 20px", maxWidth: 430, ...TYPE.body, lineHeight: 1.5, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{copy.emptyBody}</p>
            <button onClick={() => setAddingCategory(true)} style={greenButton}>{copy.addCategory}</button>
          </div>
        ) : (
          <>
            {itemCount > 0 && (
              <SearchField value={search} onChange={setSearch} placeholder={`Search all ${itemCount} ${itemCount === 1 ? copy.itemNoun : `${copy.itemNoun}s`}`} />
            )}

            {searchTerm ? (
              <>
                <SectionLabel>{searchResults.length} {searchResults.length === 1 ? "result" : "results"}</SectionLabel>
                <div style={groupStyle}>
                  {searchResults.length === 0
                    ? <p style={{ margin: 0, padding: "22px 16px", textAlign: "center", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.subhead }}>Nothing matches “{search.trim()}”.</p>
                    : searchResults.map(({ item, catIndex, itemIndex }, i) => renderItemRow(item, catIndex, itemIndex, i > 0, categories[catIndex]?.category))}
                </div>
              </>
            ) : (
              <>
                {categories.length > 0 && <button onClick={() => openItem(0, null)} style={{ ...greenButton, width: "100%", marginTop: itemCount > 0 ? 14 : 0 }}>+ {copy.addItem}</button>}

                <SectionLabel>Categories</SectionLabel>
                <div style={groupStyle}>
                  {categories.map((category, catIndex) => {
                    const soldOut = category.items.filter(item => item.availability === "sold_out").length
                    return <ListRow key={`${category.category}-${catIndex}`} divider={catIndex > 0} icon="list" title={category.category} sub={`${category.items.length} ${category.items.length === 1 ? "item" : "items"}${soldOut ? ` · ${soldOut} sold out` : ""}`} onClick={() => { setCatSearch(""); setOpenCat(catIndex) }} />
                  })}
                  {addingCategory ? (
                    <div style={{ padding: 14, borderTop: categories.length ? DIVIDER : undefined }}>
                      <input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void addCategory()} autoFocus placeholder={copy.categoryPlaceholder} style={inputStyle({ marginBottom: 10 })} />
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 9 }}>
                        <button onClick={() => { setAddingCategory(false); setNewCategoryName("") }} disabled={saving} style={{ borderRadius: 13, padding: "13px 0", border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "transparent", color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.subhead, fontWeight: 700 }}>Cancel</button>
                        <button onClick={() => void addCategory()} disabled={!newCategoryName.trim() || saving} style={{ borderRadius: 13, padding: "13px 0", border: "none", backgroundColor: newCategoryName.trim() && !saving ? GREEN : "rgba(255,255,255,0.08)", color: newCategoryName.trim() && !saving ? BLACK : `rgba(255,255,255,${TEXT_OPACITY.disabled})`, ...TYPE.subhead, fontWeight: 800 }}>{saving ? "Saving..." : "Add category"}</button>
                      </div>
                    </div>
                  ) : (
                    <ListRow divider={categories.length > 0} icon="plus" title="Add a category" onClick={() => setAddingCategory(true)} />
                  )}
                </div>

                <SectionLabel>{isProducts ? "Checkout" : "Ordering"}</SectionLabel>
                <div style={groupStyle}>
                  <ListRow icon="truck" title={isProducts ? "How customers get purchases" : "How guests get orders"} sub={fulfillmentLabel} onClick={() => setShowFulfillment(true)} />
                </div>
              </>
            )}
          </>
        )}
      </div>

      {openCat !== null && categories[openCat] && (() => {
        const category = categories[openCat]
        const term = catSearch.trim().toLowerCase()
        const rows = category.items.map((item, itemIndex) => ({ item, itemIndex })).filter(({ item }) => !term || item.name.toLowerCase().includes(term) || item.description.toLowerCase().includes(term))
        return (
          <FullPage title={editingCategoryIndex === openCat ? "Rename" : category.category} onBack={() => { setOpenCat(null); setEditingCategoryIndex(null) }}>
            {category.items.length > 8 && <SearchField value={catSearch} onChange={setCatSearch} placeholder={`Search ${category.category}`} />}
            <button onClick={() => openItem(openCat, null)} style={{ ...greenButton, width: "100%", marginTop: category.items.length > 8 ? 14 : 0 }}>+ Add to {category.category}</button>
            <SectionLabel>{category.items.length} {category.items.length === 1 ? "item" : "items"}</SectionLabel>
            {category.items.length > 0 && <p style={{ margin: "-4px 4px 10px", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Switch off anything you&apos;ve run out of.</p>}
            <div style={groupStyle}>
              {rows.length === 0
                ? <p style={{ margin: 0, padding: "22px 16px", textAlign: "center", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.subhead }}>{category.items.length ? "Nothing matches." : `No ${copy.itemNoun}s yet.`}</p>
                : rows.map(({ item, itemIndex }, i) => renderItemRow(item, openCat, itemIndex, i > 0))}
            </div>
            <div style={{ ...groupStyle, marginTop: 22 }}>
              {editingCategoryIndex === openCat ? (
                <div style={{ padding: 14 }}>
                  <input value={categoryDraftName} onChange={(event) => setCategoryDraftName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void saveCategoryName(openCat)} autoFocus style={inputStyle({ marginBottom: 10 })} />
                  <button onClick={() => void saveCategoryName(openCat)} disabled={saving} style={{ ...greenButton, width: "100%" }}>{saving ? "Saving..." : "Save name"}</button>
                </div>
              ) : (
                <ListRow icon="pencil" title="Rename this category" sub={category.category} onClick={() => { setCategoryDraftName(category.category); setEditingCategoryIndex(openCat) }} />
              )}
            </div>
            <button onClick={async () => { const index = openCat; if (await foundConfirm({ title: `Remove ${category.category}?`, message: `Its ${category.items.length} ${category.items.length === 1 ? "item comes" : "items come"} off your site too.`, confirmLabel: "Remove category", cancelLabel: "Keep it", destructive: true })) { setOpenCat(null); void removeCategory(index) } }} disabled={saving} style={{ width: "100%", marginTop: 14, padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,70,70,0.24)", backgroundColor: "transparent", color: "#ff6b62", ...TYPE.subhead, fontWeight: 700 }}>Remove this category</button>
          </FullPage>
        )
      })()}

      {showFulfillment && (
        <FullPage title={isProducts ? "How customers get purchases" : "How guests get orders"} onBack={() => setShowFulfillment(false)}>
          <p style={{ margin: "0 4px 12px", ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>Choose what you can handle today. You can change it anytime.</p>
          <div style={groupStyle}>
            {(["both", "pickup", "shipping", "unavailable"] as FulfillmentMode[]).map((modeValue, i) => {
              const active = catalogSettings.fulfillment === modeValue
              const title = modeValue === "both" ? (isProducts ? "Pickup and shipping" : "Pickup and delivery") : modeValue === "shipping" ? (isProducts ? "Shipping only" : "Delivery only") : modeValue === "pickup" ? "Pickup only" : "Paused"
              const sub = modeValue === "both" ? "Customers choose at checkout" : modeValue === "shipping" ? (isProducts ? "Every order ships" : "Every order is delivered") : modeValue === "pickup" ? "No address asked" : "Not taking orders right now"
              return (
                <button key={modeValue} onClick={() => void saveSettings({ ...catalogSettings, fulfillment: modeValue })} disabled={saving} style={{ width: "100%", minHeight: 60, padding: "10px 16px", border: "none", borderTop: i > 0 ? DIVIDER : "none", background: "none", color: "white", display: "flex", alignItems: "center", gap: 12, textAlign: "left", cursor: "pointer" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 16, fontWeight: 600 }}>{title}</span>
                    <span style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)" }}>{sub}</span>
                  </span>
                  {active && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>}
                </button>
              )
            })}
          </div>
        </FullPage>
      )}

      {editingItem && (
        <>
          <FullPage title={editingItem.itemIndex === null ? `New ${copy.itemNoun}` : `Edit ${copy.itemNoun}`} onBack={() => setEditingItem(null)} zIndex={95}>
            {editingItem.itemIndex === null && categories.length > 1 && (
              <div style={{ marginBottom: 14 }}>
                <p style={{ margin: "0 0 8px", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, fontWeight: 700 }}>Category</p>
                <select value={editingItem.catIndex} onChange={(event) => setEditingItem({ catIndex: Number(event.target.value), itemIndex: null })} style={inputStyle({ appearance: "none" })}>
                  {categories.map((category, index) => <option key={index} value={index}>{category.category}</option>)}
                </select>
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <p style={{ margin: "0 0 10px", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, fontWeight: 800 }}>{copy.photoLabel}</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 9 }}>
                {itemDraft.images.map((image) => (
                  <button key={image} onClick={() => removeDraftImage(image)} style={{ padding: 0, border: itemDraft.photo_url === image ? `2px solid ${GREEN}` : "1px solid rgba(255,255,255,0.1)", borderRadius: 16, overflow: "hidden", background: "rgba(255,255,255,0.06)", aspectRatio: "1 / 1" }} aria-label="Remove photo">
                    <img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </button>
                ))}
                {itemDraft.images.length < 6 && (
                  <label style={{ aspectRatio: "1 / 1", borderRadius: 16, border: `1.5px dashed ${GREEN}44`, backgroundColor: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", color: GREEN, ...TYPE.footnote, fontWeight: 850, cursor: "pointer", textAlign: "center" }}>
                    <input type="file" accept="image/*" hidden onChange={(event) => event.target.files?.[0] && void handlePhotoUpload(event.target.files[0])} />
                    {uploading ? "Uploading" : "Add photo"}
                  </label>
                )}
              </div>
              <p style={{ margin: "8px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.45 }}>
                {itemDraft.images.length > 0 ? "Tap a photo to remove it. First photo leads the public card." : copy.photoHelp}
              </p>
            </div>

            <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
              <input value={itemDraft.name} onChange={(event) => setItemDraft((prev) => ({ ...prev, name: event.target.value }))} placeholder={copy.itemPlaceholder} style={inputStyle({ border: `1.5px solid ${GREEN}33` })} />
              <input value={itemDraft.price} onChange={(event) => setItemDraft((prev) => ({ ...prev, price: event.target.value }))} placeholder="Price, e.g. $12.99" inputMode="decimal" style={inputStyle()} />
              <textarea value={itemDraft.description} onChange={(event) => setItemDraft((prev) => ({ ...prev, description: event.target.value }))} placeholder={copy.descPlaceholder} rows={3} style={inputStyle({ lineHeight: 1.45, resize: "none" })} />
              <p style={{ margin: "-2px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, lineHeight: 1.45 }}>{copy.descHelp}</p>
            </div>

            {isProducts && (
              <div style={{ marginBottom: 14 }}>
                <button onClick={() => setShowDetails((value) => !value)} style={{ width: "100%", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.045)", color: "white", padding: "13px 14px", textAlign: "left", ...TYPE.subhead, fontWeight: 820 }}>
                  {showDetails ? "Hide product details" : "Add size, material, and delivery details"}
                </button>
                {showDetails && (
                  <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                    <div style={{ borderRadius: 20, border: "1px solid rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.035)", padding: 14 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
                        <div>
                          <p style={{ margin: 0, ...TYPE.subhead, color: "white", fontWeight: 900 }}>Customer choices</p>
                          <p style={{ margin: "4px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Tap presets. Customers must choose before adding to cart.</p>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                        <button type="button" onClick={() => addPresetOption("Size", SIZE_PRESET)} style={presetButtonStyle()}>Sizes</button>
                        <button type="button" onClick={() => addPresetOption("Size", COMMON_SIZE_PRESET)} style={presetButtonStyle()}>Simple sizes</button>
                        <button type="button" onClick={() => addPresetOption("Color", COLOR_PRESET)} style={presetButtonStyle()}>Colors</button>
                      </div>
                      {normalizeOptions(itemDraft.options).map((option) => (
                        <div key={option.label} style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 12, marginTop: 12 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 9 }}>
                            <p style={{ margin: 0, ...TYPE.footnote, color: "white", fontWeight: 900 }}>{option.label}</p>
                            <button type="button" onClick={() => removeDraftOption(option.label)} style={{ border: "none", background: "none", color: "rgba(255,105,105,0.9)", ...TYPE.footnote, fontWeight: 850 }}>Remove</button>
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                            {(option.label.toLowerCase() === "size" ? Array.from(new Set([...option.choices, ...SIZE_PRESET])) : option.label.toLowerCase() === "color" ? Array.from(new Set([...option.choices, ...COLOR_PRESET])) : option.choices).map((choice) => {
                              const active = option.choices.some(value => value.toLowerCase() === choice.toLowerCase())
                              return <button key={choice} type="button" onClick={() => toggleChoice(option.label, choice)} style={{ borderRadius: 999, padding: "9px 12px", border: active ? `1px solid ${GREEN}` : "1px solid rgba(255,255,255,0.1)", backgroundColor: active ? `${GREEN}1E` : "rgba(255,255,255,0.045)", color: active ? GREEN : `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.footnote, fontWeight: 850 }}>{choice}</button>
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {normalizeOptions(itemDraft.options).length > 0 && (
                      <div style={{ borderRadius: 20, border: "1px solid rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.035)", padding: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
                          <div>
                            <p style={{ margin: 0, ...TYPE.subhead, color: "white", fontWeight: 900 }}>Inventory by choice</p>
                            <p style={{ margin: "4px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Leave blank for unlimited. Enter 0 to show sold out.</p>
                          </div>
                          <button type="button" onClick={() => setItemDraft((prev) => ({ ...prev, inventory_tracking: !prev.inventory_tracking, variants: normalizeVariants(prev.options, prev.variants, !prev.inventory_tracking) }))} style={{ border: "none", borderRadius: 999, padding: "10px 12px", backgroundColor: itemDraft.inventory_tracking ? GREEN : "rgba(255,255,255,0.08)", color: itemDraft.inventory_tracking ? BLACK : `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.footnote, fontWeight: 900 }}>{itemDraft.inventory_tracking ? "Tracking" : "Track stock"}</button>
                        </div>
                        {itemDraft.inventory_tracking && <div style={{ display: "grid", gap: 8 }}>{normalizeVariants(itemDraft.options, itemDraft.variants, true).map((variant) => <div key={variant.id} style={{ display: "grid", gridTemplateColumns: "1fr 104px", gap: 8, alignItems: "center" }}><p style={{ margin: 0, ...TYPE.footnote, color: "white", fontWeight: 850 }}>{Object.values(variant.options).join(" / ")}</p><input value={variant.stock ?? ""} onChange={(event) => updateVariantStock(variant.id, event.target.value)} inputMode="numeric" placeholder="Stock" style={inputStyle({ padding: "11px 12px", textAlign: "center" })} /></div>)}</div>}
                      </div>
                    )}                    <input value={itemDraft.sizes} onChange={(event) => setItemDraft((prev) => ({ ...prev, sizes: event.target.value }))} placeholder="Sizes shown as product info, e.g. Small to XL" style={inputStyle()} />
                    <input value={itemDraft.materials} onChange={(event) => setItemDraft((prev) => ({ ...prev, materials: event.target.value }))} placeholder="Material, finish, or what it is made from" style={inputStyle()} />
                    <input value={itemDraft.shipping_note} onChange={(event) => setItemDraft((prev) => ({ ...prev, shipping_note: event.target.value }))} placeholder="Pickup or shipping note" style={inputStyle()} />
                    <div style={{ display: "grid", gap: 8 }}>
                      {[0, 1, 2].map((index) => {
                        const detail = itemDraft.details[index] ?? { label: "", value: "" }
                        return (
                          <div key={index} style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr", gap: 8 }}>
                            <input value={detail.label} onChange={(event) => setItemDraft((prev) => {
                              const details = [...prev.details]
                              details[index] = { ...(details[index] ?? { label: "", value: "" }), label: event.target.value }
                              return { ...prev, details }
                            })} placeholder="Detail" style={inputStyle()} />
                            <input value={detail.value} onChange={(event) => setItemDraft((prev) => {
                              const details = [...prev.details]
                              details[index] = { ...(details[index] ?? { label: "", value: "" }), value: event.target.value }
                              return { ...prev, details }
                            })} placeholder="What customers should know" style={inputStyle()} />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: editingItem.itemIndex === null ? "1fr 2fr" : "1fr 1fr 2fr", gap: 9 }}>
              {editingItem.itemIndex !== null && <button onClick={() => void removeItem(editingItem.catIndex, editingItem.itemIndex!)} disabled={saving} style={{ borderRadius: 14, padding: "14px 0", border: "1px solid rgba(255,70,70,0.24)", backgroundColor: "rgba(255,70,70,0.11)", color: "rgba(255,105,105,0.88)", ...TYPE.subhead, fontWeight: 800 }}>Remove</button>}
              <button onClick={() => setEditingItem(null)} disabled={saving} style={{ borderRadius: 14, padding: "14px 0", border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "transparent", color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.subhead, fontWeight: 750 }}>Cancel</button>
              <button onClick={() => void saveItem()} disabled={!itemDraft.name.trim() || saving} style={{ borderRadius: 14, padding: "14px 0", border: "none", backgroundColor: itemDraft.name.trim() && !saving ? GREEN : "rgba(255,255,255,0.08)", color: itemDraft.name.trim() && !saving ? BLACK : `rgba(255,255,255,${TEXT_OPACITY.disabled})`, ...TYPE.subhead, fontWeight: 900 }}>{saving ? "Saving..." : copy.save}</button>
            </div>
          </FullPage>
        </>
      )}
      {confirmElement}
    </main>
  )
}

const ROW_BG = "#161B18"
const DIVIDER = "1px solid rgba(255,255,255,0.08)"
const groupStyle: React.CSSProperties = { borderRadius: 16, backgroundColor: ROW_BG, overflow: "hidden" }
const greenButton: React.CSSProperties = { display: "block", border: "none", borderRadius: 14, padding: "15px 18px", backgroundColor: GREEN, color: BLACK, fontSize: 16, fontWeight: 700, cursor: "pointer" }

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: "24px 4px 10px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{children}</p>
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, height: 44, padding: "0 12px", borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)" }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} style={{ flex: 1, minWidth: 0, background: "none", border: "none", outline: "none", color: "white", fontSize: 16 }} />
      {value && <button type="button" onClick={() => onChange("")} aria-label="Clear search" style={{ border: "none", background: "none", color: "rgba(255,255,255,0.5)", fontSize: 14, fontWeight: 700, cursor: "pointer", padding: 4 }}>Clear</button>}
    </label>
  )
}

function ListIcon({ icon }: { icon: "list" | "plus" | "truck" | "pencil" }) {
  const p = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: GREEN, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true }
  switch (icon) {
    case "list": return <svg {...p}><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>
    case "plus": return <svg {...p}><path d="M12 5v14M5 12h14"/></svg>
    case "truck": return <svg {...p}><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>
    case "pencil": return <svg {...p}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
  }
}

function ListRow({ icon, title, sub, onClick, divider }: { icon: "list" | "plus" | "truck" | "pencil"; title: string; sub?: string; onClick: () => void; divider?: boolean }) {
  return (
    <button onClick={onClick} style={{ width: "100%", minHeight: 60, padding: "10px 14px", border: "none", borderTop: divider ? DIVIDER : "none", background: "none", color: "white", display: "flex", alignItems: "center", gap: 14, textAlign: "left", cursor: "pointer" }}>
      <span style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${GREEN}24`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><ListIcon icon={icon} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
        {sub && <span style={{ display: "block", marginTop: 2, fontSize: 13, color: "rgba(255,255,255,0.6)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
      </span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}><path d="m9 6 6 6-6 6"/></svg>
    </button>
  )
}

// Full-screen page (the dashboard never uses slide-ups for tasks). Portaled
// to <body> so it covers the bottom dock and every sticky header.
function FullPage({ title, onBack, children, zIndex = 90 }: { title: string; onBack: () => void; children: React.ReactNode; zIndex?: number }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(
    <div style={{ position: "fixed", inset: 0, zIndex, backgroundColor: BLACK, display: "flex", flexDirection: "column" }}>
      <div style={{ flexShrink: 0, display: "grid", gridTemplateColumns: "56px minmax(0, 1fr) 56px", alignItems: "center", minHeight: 48, padding: "calc(env(safe-area-inset-top, 0px) + 4px) 6px 4px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <button type="button" onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "none", color: GREEN, cursor: "pointer", padding: 0 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
        </button>
        <h1 style={{ margin: 0, textAlign: "center", ...TYPE.headline, fontWeight: 700, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h1>
        <span />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "16px 16px calc(env(safe-area-inset-bottom, 0px) + 40px)" }}>{children}</div>
    </div>,
    document.body,
  )
}
function presetButtonStyle(): React.CSSProperties {
  return { border: "1px solid rgba(255,255,255,0.1)", borderRadius: 999, padding: "9px 12px", backgroundColor: "rgba(255,255,255,0.06)", color: "white", ...TYPE.footnote, fontWeight: 850 }
}
