import { getBusinessModel } from "@/lib/getBusinessModel"
import { dashboardInboxLabelFor, hasOrderWorkflow } from "@/lib/dashboard/requestKinds"
import { getFeatureAccess, type AddonSlug } from "@/lib/featureAccess"
import { intentBooksATime } from "@/lib/industryCTAs"

export type DashboardToolGroup = "website" | "get_paid" | "customers" | "work_schedule" | "marketing" | "insights" | "settings"

export type DashboardTool = {
  id: string
  path: string
  label: string
  // Dock name when the full label is too long. Always comes from the same
  // industry name list as label; never type a page name in a screen.
  shortLabel?: string
  group: DashboardToolGroup
  description?: string
}

type DashboardToolPolicyInput = {
  industry?: string | null
  subIndustry?: string | null
  activeAddons?: string[]
  plan?: string | null
  primaryIntent?: string | null
  // Found HQ inbox-name override (companies.form_intent). Owners can't set it.
  formIntent?: string | null
}

const SITE_TOOL: DashboardTool = { id: "site", path: "/site", label: "Edit My Site", group: "website", description: "Words, photos, and pages - rewrite for me" }
const SCHEDULE_TOOL: DashboardTool = { id: "schedule", path: "/schedule", label: "Schedule", group: "work_schedule", description: "Calendar, availability, and booked work" }
const EMAIL_TOOL: DashboardTool = { id: "email", path: "/marketing", label: "Email", group: "marketing", description: "Send updates and bring customers back" }
const CAMERA_TOOL: DashboardTool = { id: "camera", path: "/photos?camera=1", label: "Camera", group: "website", description: "Shoot and sort later" }
const PRODUCTS_TOOL: DashboardTool = { id: "products", path: "/products", label: "Products", group: "website", description: "Add what you sell online" }
const MENU_TOOL: DashboardTool = { id: "menu", path: "/menu", label: "Menu", group: "website", description: "Edit the items guests can order" }
const BUSINESS_INFO_TOOL: DashboardTool = { id: "business_info", path: "/business-info", label: "Business Info", group: "settings", description: "Name, phone, address, and public basics" }
const BILLING_TOOL: DashboardTool = { id: "billing", path: "/billing", label: "Plan & Billing", group: "settings", description: "Plan, payment method, and billing status" }
const TEAM_TOOL: DashboardTool = { id: "team", path: "/team", label: "Team", group: "settings", description: "Owner and worker access" }

const SCHEDULE_FIRST_INDUSTRIES = new Set([
  "wellness",
  "beauty",
  "fitness",
  "pet_services",
  "education",
  "healthcare",
  "music_performance",
  "music",
])

const ESTIMATE_WORKFLOW_INDUSTRIES = new Set([
  "home_services",
  "landscaping",
  "cleaning",
  "home_property",
  "audio_visual",
  "creative_services",
  "events",
  "professional_services",
  "automotive",
])

const ORDER_WORKFLOW_INDUSTRIES = new Set([
  "food",
  "home_based_food",
  "retail",
  "makers_crafts",
])

const ORDER_WORKFLOW_SUB_INDUSTRIES = new Set([
  "apparel",
  "restaurant",
  "food_truck",
  "bakery",
  "cottage_baker",
  "custom_cakes",
  "meal_prep",
])

function normalize(value: string | null | undefined): string {
  return (value ?? "").toLowerCase().trim().replace(/[\s-]+/g, "_")
}

function supportsOrderWorkflow(industry: string | null | undefined, subIndustry?: string | null): boolean {
  const n = normalize(industry)
  const sub = normalize(subIndustry)
  return ORDER_WORKFLOW_INDUSTRIES.has(n) || ORDER_WORKFLOW_SUB_INDUSTRIES.has(sub)
}

function hasOrderAccess(activeAddons: string[], industry: string | null | undefined, subIndustry?: string | null): boolean {
  return hasOrderWorkflow(activeAddons) && supportsOrderWorkflow(industry, subIndustry)
}
function hasProductCatalog(activeAddons: string[], industry: string | null | undefined, subIndustry?: string | null): boolean {
  return activeAddons.includes("shopping_cart") || normalize(industry) === "retail" || normalize(industry) === "makers_crafts" || normalize(subIndustry) === "apparel"
}
function has(activeAddons: string[], addon: string) {
  return activeAddons.includes(addon)
}

function hasEstimateAccess(activeAddons: string[], plan: string | null | undefined) {
  const normalizedPlan = normalize(plan)
  return normalizedPlan === "found_business" || normalizedPlan === "business" || has(activeAddons, "quote_payments")
}

function peopleTool(industry: string | null | undefined): DashboardTool {
  const label = industry === "food" ? "Guests" : getBusinessModel(industry, null).tabLabel
  return { id: "people", path: "/people", label, group: "customers", description: "Customer memory across work and requests" }
}

function inboxLabelFor(industry: string | null | undefined, subIndustry?: string | null, formIntent?: string | null): string {
  return dashboardInboxLabelFor(industry, subIndustry, formIntent).plural
}

function inboxShortLabelFor(industry: string | null | undefined, subIndustry?: string | null, formIntent?: string | null): string | undefined {
  return dashboardInboxLabelFor(industry, subIndustry, formIntent).short
}

function availableFoodTools(activeAddons: string[], plan: string | null | undefined): DashboardTool[] {
  const hasCalendar = has(activeAddons, "reservation_calendar")
  const hasOrders = hasOrderWorkflow(activeAddons)
  const hasEmail = has(activeAddons, "email_marketing")
  const hasEstimates = hasEstimateAccess(activeAddons, plan)
  const hasContacts = getFeatureAccess(plan, "contact_database", activeAddons as AddonSlug[])

  return [
    { id: "home", path: "/", label: "Home", group: "website", description: "Your daily starting point" },
    ...(hasOrders ? ([{ id: "orders", path: "/leads?view=orders", label: "Orders", group: "get_paid", description: "Paid food, product, or cart requests" }] as DashboardTool[]) : []),
    hasCalendar
      ? { id: "reservations", path: "/leads?view=reservations", label: "Reservations", group: "work_schedule", description: "Customers asking to reserve a time" }
      : { id: "inbox", path: "/leads", label: "Reservations", group: "work_schedule", description: "Customers asking to reserve a time" },
    ...(hasEstimates ? ([{ id: "estimates", path: "/estimates", label: "Estimates", group: "get_paid", description: "Price work, get approval, and collect deposits" }] as DashboardTool[]) : []),
    peopleTool("food"),
    MENU_TOOL,
    ...(hasCalendar ? [SCHEDULE_TOOL] : []),
    CAMERA_TOOL,
    { id: "photos", path: "/photos", label: "Photos", group: "website", description: "Photos for your site and finished work" },
    SITE_TOOL,
    ...(hasContacts ? ([{ id: "contacts", path: "/contacts", label: "Contacts", group: "customers", description: "People, vendors, staff, and suppliers" }] as DashboardTool[]) : []),
    ...(hasEmail ? [EMAIL_TOOL] : []),
    BUSINESS_INFO_TOOL,
    BILLING_TOOL,
    TEAM_TOOL,
    { id: "more", path: "/more", label: "More", group: "settings", description: "Every page, in one place" },
  ]
}

export function getAvailableDashboardTools({ industry = null, subIndustry = null, activeAddons = [], plan = null, primaryIntent = null, formIntent = null }: DashboardToolPolicyInput): DashboardTool[] {
  const hasCalendar = has(activeAddons, "reservation_calendar")
  const hasEmail = has(activeAddons, "email_marketing")
  const hasEstimates = hasEstimateAccess(activeAddons, plan)
  const hasOrders = hasOrderAccess(activeAddons, industry, subIndustry)
  const hasProducts = hasProductCatalog(activeAddons, industry, subIndustry)
  const hasContacts = getFeatureAccess(plan, "contact_database", activeAddons as AddonSlug[])

  if (industry === "food") return availableFoodTools(activeAddons, plan)

  // A business whose action button is set to a scheduling intent but has no
  // calendar add-on still gets real reservation-request leads (they land in
  // the leads table same as any other request) - just no dedicated Schedule
  // tab yet. Relabel the inbox so those requests are findable as
  // "Reservations," same pattern food businesses already had.
  // Only when that button actually books a time: for estimate trades the same
  // intent shows "Get a Free Estimate", and relabeling hid their requests (Dec 16).
  const isSchedulingIntent = intentBooksATime(industry, primaryIntent)
  const inboxTool: DashboardTool = isSchedulingIntent && !hasCalendar
    ? { id: "inbox", path: "/leads?view=reservations", label: "Reservations", group: "customers", description: "Customers asking to book a time" }
    : { id: "inbox", path: "/leads", label: inboxLabelFor(industry, subIndustry, formIntent), shortLabel: inboxShortLabelFor(industry, subIndustry, formIntent), group: "customers", description: "Incoming customer requests" }

  return [
    { id: "home", path: "/", label: "Home", group: "website", description: "Your daily starting point" },
    inboxTool,
    ...(hasOrders ? ([{ id: "orders", path: "/leads?view=orders", label: "Orders", group: "get_paid", description: "Paid product and cart requests" }] as DashboardTool[]) : []),
    ...(hasEstimates ? ([{ id: "estimates", path: "/estimates", label: "Estimates", group: "get_paid", description: "Price work, get approval, and collect deposits" }] as DashboardTool[]) : []),
    ...(hasCalendar ? [SCHEDULE_TOOL] : []),
    peopleTool(industry),
    ...(hasProducts ? [PRODUCTS_TOOL] : []),
    CAMERA_TOOL,
    { id: "photos", path: "/photos", label: "Photos", group: "website", description: "Photos for your site and finished work" },
    SITE_TOOL,
    ...(hasContacts ? ([{ id: "contacts", path: "/contacts", label: "Contacts", group: "customers", description: "People, vendors, staff, and suppliers" }] as DashboardTool[]) : []),
    ...(hasEmail ? [EMAIL_TOOL] : []),
    BUSINESS_INFO_TOOL,
    BILLING_TOOL,
    TEAM_TOOL,
    { id: "more", path: "/more", label: "More", group: "settings", description: "Every page, in one place" },
  ]
}

export function getDefaultDashboardTools(input: DashboardToolPolicyInput): DashboardTool[] {
  const available = getAvailableDashboardTools(input)
  const byId = new Map(available.map(tool => [tool.id, tool]))
  const industry = input.industry ?? null
  const activeAddons = input.activeAddons ?? []
  const hasCalendar = has(activeAddons, "reservation_calendar")
  const hasEmail = has(activeAddons, "email_marketing")
  const hasEstimates = hasEstimateAccess(activeAddons, input.plan)
  const hasOrders = hasOrderAccess(activeAddons, industry, input.subIndustry)
  const hasContacts = getFeatureAccess(input.plan ?? null, "contact_database", activeAddons as AddonSlug[])

  let middleIds: string[]

  if (industry === "food") {
    middleIds = [
      ...(hasOrders ? ["orders"] : []),
      hasCalendar ? "reservations" : "inbox",
      "people",
      ...(hasCalendar ? ["schedule"] : []),
      ...(hasEstimates ? ["estimates"] : []),
      ...(hasEmail ? ["email"] : []),
      "photos",
      ...(hasContacts ? ["contacts"] : []),
    ]
  } else if (industry && SCHEDULE_FIRST_INDUSTRIES.has(industry)) {
    middleIds = [
      "inbox",
      ...(hasCalendar ? ["schedule"] : []),
      ...(hasEstimates ? ["estimates"] : []),
      "people",
      ...(hasEmail ? ["email"] : []),
      "photos",
      ...(hasContacts ? ["contacts"] : []),
    ]
  } else if (industry && ESTIMATE_WORKFLOW_INDUSTRIES.has(industry)) {
    middleIds = [
      "inbox",
      ...(hasEstimates ? ["estimates"] : []),
      ...(hasCalendar ? ["schedule"] : []),
      "people",
      ...(hasEmail ? ["email"] : []),
      "photos",
      ...(hasContacts ? ["contacts"] : []),
    ]
  } else {
    middleIds = [
      "inbox",
      ...(hasOrders ? ["orders"] : []),
      ...(hasEstimates ? ["estimates"] : []),
      ...(hasCalendar ? ["schedule"] : []),
      "people",
      ...(hasEmail ? ["email"] : []),
      "photos",
      ...(hasContacts ? ["contacts"] : []),
    ]
  }

  const middle = middleIds.map(id => byId.get(id)).filter(Boolean).slice(0, 3) as DashboardTool[]
  return [
    byId.get("home") ?? { id: "home", path: "/", label: "Home", group: "website", description: "Your daily starting point" },
    ...middle,
    byId.get("more") ?? { id: "more", path: "/more", label: "More", group: "settings", description: "Every page, in one place" },
  ]
}

export function getDefaultDashboardToolIds(input: DashboardToolPolicyInput): string[] {
  return getDefaultDashboardTools(input).map(tool => tool.id)
}

export function getDashboardToolStorageKey(companyName: string | null | undefined, industry: string | null | undefined, activeAddons: string[], subIndustry?: string | null) {
  const addonKey = activeAddons.join("|")
  return `found_dashboard_tabs_${companyName || "default"}_${industry || "general"}_${subIndustry || "general"}_${addonKey || "core"}`
}

export const DASHBOARD_TOOL_GROUP_LABELS: Record<DashboardToolGroup, string> = {
  website: "Website",
  get_paid: "Get Paid",
  customers: "Customers",
  work_schedule: "Work & Schedule",
  marketing: "Marketing",
  insights: "Insights",
  settings: "Settings",
}

export const DASHBOARD_TOOL_GROUP_ORDER: DashboardToolGroup[] = [
  "website",
  "get_paid",
  "customers",
  "work_schedule",
  "marketing",
  "insights",
  "settings",
]
