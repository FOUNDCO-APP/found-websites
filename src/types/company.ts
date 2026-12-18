export type ServiceItem = {
  name: string
  description: string
}

export type Testimonial = {
  name: string
  role: string
  quote: string
}

export type CatalogSettings = {
  fulfillment?: "pickup" | "shipping" | "both" | "unavailable" | null
  payment_behavior?: "online_required" | "pay_later" | null
}

export type CatalogOption = {
  label: string
  choices: string[]
}

export type CatalogVariant = {
  id: string
  options: Record<string, string>
  stock: number | null
}

export type MenuItem = {
  name: string
  description: string
  price: string | null
  photo_url?: string | null
  images?: string[] | null
  details?: { label: string; value: string }[] | null
  options?: CatalogOption[] | null
  variants?: CatalogVariant[] | null
  inventory_tracking?: boolean | null
  fulfillment?: "inherit" | "pickup" | "shipping" | "both" | "unavailable" | null
  availability?: "active" | "hidden" | "sold_out" | null
  sizes?: string | null
  materials?: string | null
  shipping_note?: string | null
}

export type MenuCategory = {
  category: string
  items: MenuItem[]
}

export type AboutHighlight = {
  title: string
  body: string
}

export type WebsiteConfig = {
  id: string
  updated_at?: string | null
  hero_title: string | null
  hero_subtitle: string | null
  hero_video_url: string | null
  hero_image_url: string | null
  hero_images: string[] | null
  stock_images: string[]
  about_text: string | null
  about_hero_subtitle?: string | null
  about_preview: string | null
  about_story: string | null
  about_highlights: AboutHighlight[] | null
  tagline: string | null
  cta_headline: string | null
  contact_eyebrow?: string | null
  contact_title?: string | null
  contact_subtitle?: string | null
  contact_form_title?: string | null
  contact_form_subtitle?: string | null
  services: ServiceItem[]
  menu_items: MenuCategory[] | null
  testimonials: Testimonial[]
  service_areas: string[]
  social_links: Record<string, string>
  custom_domain: string | null
  site_icon_url?: string | null
  site_icon_source?: "custom" | "logo" | "initials" | null
  /** Owner chose to show the business name instead of a logo; hides "Add your logo". */
  logo_name_only?: boolean | null
  site_icon_source_url?: string | null
  site_icon_generated_at?: string | null
  favicon_ico_url?: string | null
  favicon_16_url?: string | null
  favicon_32_url?: string | null
  favicon_48_url?: string | null
  apple_touch_icon_url?: string | null
  pwa_icon_192_url?: string | null
  pwa_icon_512_url?: string | null
  published: boolean
  copy_generated: boolean
  faq_items: { q: string; a: string }[] | null
  announcement_enabled?: boolean | null
  announcement_title?: string | null
  announcement_body?: string | null
  announcement_cta_label?: string | null
  // Exact #announcement-photo opens the independently assigned announcement photo.
  announcement_cta_href?: string | null
  announcement_style?: "default" | "light" | "dark" | "accent" | "image" | "artwork" | null
}

export type Company = {
  id: string
  name: string
  slug: string
  user_id: string | null
  industry_category: string
  primary_intent: string
  primary_action_override?: string | null
  booking_cta_label?: string | null
  layout_override?: string | null
  included_addon_slug?: string | null
  disabled_addons?: string[] | null
  secondary_intent: string | null
  sub_industry: string | null
  vibe: string
  phone: string | null
  email: string | null
  phone_visible: boolean | null
  email_visible: boolean | null
  is_test: boolean | null
  lead_phone: string | null
  lead_email: string | null
  city: string | null
  state: string | null
  address: string | null
  zip: string | null
  address_visible: boolean | null
  logo_url: string | null
  logo_white_url: string | null
  navbar_dark: boolean | null
  stripe_customer_id: string | null
  stripe_connect_account_id: string | null
  plan: string | null
  subscription_status: string | null
  billing_provider?: string | null
  is_comp?: boolean | null
  is_founding_member?: boolean | null
  trial_ends_at: string | null
  pending_setup_intent_secret: string | null
  primary_color: string
  accent_color_1: string
  accent_color_2: string
  photo_keywords: string | null
  website_config: WebsiteConfig | null
}

export type Intent = 'call' | 'visit' | 'book' | 'quote' | 'shop' | 'contact' | 'reserve' | 'menu'

export const intentLabel: Record<string, string> = {
  call: 'Call Us',
  visit: 'Visit Us',
  book: 'Book Now',
  quote: 'Get a Free Estimate',
  shop: 'Shop Now',
  contact: 'Contact Us',
  reserve: 'Reserve a Table',
  menu: 'View Our Menu',
}

export const intentHref: Record<string, string> = {
  call: 'tel',
  visit: '/contact',
  book: '/contact',
  quote: '/estimate',
  shop: '/shop',
  contact: '/contact',
  reserve: '/book',
  menu: '/menu',
}
