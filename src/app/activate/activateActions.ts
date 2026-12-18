"use server"

import Stripe from "stripe"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { sendSiteLiveEmailOnce } from "@/lib/activationEmails"
import { captureFoundActivationCompleted } from "@/lib/foundFunnelServer"
import { INTRO_RATE_CUTOFF } from "@/lib/introRate"
import { freeTrialDaysAt, isEligibleForFreeTrial } from "@/lib/freeTrial"
import { assertActivationLease, claimActivation, finishActivation, releaseActivation,
  resolveActivationSubscription, type ActivationClaim } from "@/lib/stripe/activationGuard"

function getAdminClient() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
}

function setupIntentIdFromSecret(secret: string): string | null {
  return secret.split("_secret_")[0] || null
}

// Stripe env vars still use their original names; product language is intro rate.
function priceIdForPlan(plan: string, intro: boolean): string | undefined {
  if (plan === "found_business") return intro ? process.env.STRIPE_PRICE_ID_FOUND_BUSINESS_FOUNDING : process.env.STRIPE_PRICE_ID_FOUND_BUSINESS
  if (plan === "found_pro") return intro ? process.env.STRIPE_PRICE_ID_FOUND_PRO_FOUNDING : process.env.STRIPE_PRICE_ID_FOUND_PRO
  return intro ? process.env.STRIPE_PRICE_ID_FOUND_FOUNDING : process.env.STRIPE_PRICE_ID_FOUND
}

type PromoSummary = {
  code: string
  promotionCodeId: string
  couponId: string
  couponName: string | null
  discountLabel: string
  originalAmount: number
  discountedAmount: number
  currency: string
  duration: string
  headstartDays?: number | null
}

type ActivationPriceSummary = {
  originalAmount: number
  discountedAmount: number
  currency: string
  promo: PromoSummary | null
}

type ActivationSetupResult = {
  clientSecret: string
  companyName: string
  plan: string | null
  price: ActivationPriceSummary | null
  promoError?: string
  // Set when this company has a Shawn-arranged deferred/permanent billing
  // start date (companies.trial_ends_at) still in the future - the activate
  // page shows "save your card" copy instead of implying an immediate charge.
  deferredUntilLabel?: string | null
  // Standard free trial for brand-new signups (30 days through Jan 16, 2027,
  // then 14 days). Set only when no other trial or deferral applies.
  freeTrial?: { days: number; endsLabel: string } | null
}

function deferredUntilLabelFor(trialEndsAt: string | null | undefined): string | null {
  if (!trialEndsAt) return null
  const date = new Date(trialEndsAt)
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) return null
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const FREE_TRIAL_CODE = "FREE_TRIAL"

function normalizePromoCode(code?: string | null) {
  return code?.trim().toUpperCase() || ""
}

const HEADSTART_PROMOS: Record<string, { kind: "days" | "month"; days?: number; label: string }> = {
  F0UND1115: { kind: "days", days: 15, label: "15-day headstart" },
  F0UND1130: { kind: "month", label: "1-month headstart" },
}

function headstartPromoFor(code: string) {
  return HEADSTART_PROMOS[code] ?? null
}

function addOneCalendarMonth(date: Date) {
  const result = new Date(date)
  const day = result.getDate()
  result.setMonth(result.getMonth() + 1)
  if (result.getDate() !== day) result.setDate(0)
  return result
}

function trialEndIsoForHeadstart(promo: { kind: "days" | "month"; days?: number }) {
  if (promo.kind === "month") return addOneCalendarMonth(new Date()).toISOString()
  return new Date(Date.now() + (promo.days ?? 0) * 24 * 60 * 60 * 1000).toISOString()
}

function discountLabelFor(coupon: Stripe.Coupon) {
  if (typeof coupon.percent_off === "number") return `${coupon.percent_off}% off`
  if (typeof coupon.amount_off === "number" && coupon.currency) {
    return `${formatCurrency(coupon.amount_off, coupon.currency)} off`
  }
  return coupon.name || "Discount applied"
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100)
}

function discountedAmountFor(amount: number, currency: string, coupon: Stripe.Coupon) {
  if (typeof coupon.percent_off === "number") {
    return Math.max(0, Math.round(amount * (100 - coupon.percent_off) / 100))
  }

  if (typeof coupon.amount_off === "number") {
    if (coupon.currency && coupon.currency.toLowerCase() !== currency.toLowerCase()) return null
    return Math.max(0, amount - coupon.amount_off)
  }

  return amount
}

async function priceSummaryFor(stripe: Stripe, priceId: string, promoCode?: string | null): Promise<{ price: ActivationPriceSummary | null; promoError?: string }> {
  const price = await stripe.prices.retrieve(priceId)
  const originalAmount = price.unit_amount ?? 0
  const currency = price.currency || "usd"
  const normalizedCode = normalizePromoCode(promoCode)

  if (!normalizedCode) {
    return {
      price: { originalAmount, discountedAmount: originalAmount, currency, promo: null },
    }
  }

  const headstartPromo = headstartPromoFor(normalizedCode)
  if (headstartPromo) {
    const headstartDays = headstartPromo.kind === "month" ? null : headstartPromo.days ?? null
    return {
      price: {
        originalAmount,
        discountedAmount: originalAmount,
        currency,
        promo: {
          code: normalizedCode,
          promotionCodeId: "",
          couponId: "",
          couponName: headstartPromo.label,
          discountLabel: headstartPromo.label,
          originalAmount,
          discountedAmount: originalAmount,
          currency,
          duration: headstartPromo.kind === "month" ? "headstart_month" : `headstart_${headstartDays}`,
          headstartDays,
        },
      },
    }
  }

  const promoCodes = await stripe.promotionCodes.list({
    code: normalizedCode,
    active: true,
    limit: 1,
    expand: ["data.promotion.coupon"],
  })

  const promotionCode = promoCodes.data[0]
  const couponRef = promotionCode?.promotion?.coupon
  const coupon = typeof couponRef === "string" ? await stripe.coupons.retrieve(couponRef) : couponRef

  if (!promotionCode || !coupon || coupon.valid === false) {
    return {
      price: { originalAmount, discountedAmount: originalAmount, currency, promo: null },
      promoError: "That promo code is not active.",
    }
  }

  const productId = typeof price.product === "string" ? price.product : price.product.id
  const allowedProducts = coupon.applies_to?.products ?? []
  if (allowedProducts.length > 0 && !allowedProducts.includes(productId)) {
    return {
      price: { originalAmount, discountedAmount: originalAmount, currency, promo: null },
      promoError: "That promo code is not valid for this plan.",
    }
  }

  const discountedAmount = discountedAmountFor(originalAmount, currency, coupon)
  if (discountedAmount === null) {
    return {
      price: { originalAmount, discountedAmount: originalAmount, currency, promo: null },
      promoError: "That promo code is not valid for this currency.",
    }
  }

  return {
    price: {
      originalAmount,
      discountedAmount,
      currency,
      promo: {
        code: promotionCode.code,
        promotionCodeId: promotionCode.id,
        couponId: coupon.id,
        couponName: coupon.name,
        discountLabel: discountLabelFor(coupon),
        originalAmount,
        discountedAmount,
        currency,
        duration: coupon.duration,
      },
    },
  }
}

export async function createActivationSetup(slug: string, targetPlan?: string | null, targetAddonSlug?: string | null, promoCode?: string | null): Promise<ActivationSetupResult | null> {
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error("[Activate] Missing STRIPE_SECRET_KEY")
    return null
  }

  const admin = getAdminClient()
  const { data: company } = await admin
    .from("companies")
    .select("id, name, email, stripe_customer_id, pending_setup_intent_secret, plan, subscription_status, billing_provider, is_founding_member, trial_ends_at")
    .eq("slug", slug)
    .is("retired_at", null)
    .single()

  if (!company || company.billing_provider === "apple") return null
  const currentStatus = String((company as Record<string, unknown>).subscription_status ?? "")
  if (currentStatus === "active" || currentStatus === "trialing") return null

  const deferredUntilLabel = deferredUntilLabelFor((company as Record<string, unknown>).trial_ends_at as string | null | undefined)

  const requestedPlan = targetPlan || company.plan || "found"
  const isIntroRatePeriod = new Date() < INTRO_RATE_CUTOFF
  const useIntroPrice = !!company.is_founding_member || isIntroRatePeriod
  const priceId = priceIdForPlan(requestedPlan, useIntroPrice)
  if (!priceId) {
    console.error("[Activate] Missing Stripe price for plan", requestedPlan)
    return null
  }

  const normalizedPromoCode = normalizePromoCode(promoCode)
  const existingCustomerId = company.stripe_customer_id as string | null

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
    const { price, promoError } = await priceSummaryFor(stripe, priceId, normalizedPromoCode)
    const promotionCodeId = price?.promo?.promotionCodeId ?? ""
    const headstartPromo = headstartPromoFor(normalizedPromoCode)
    const headstartDays = price?.promo?.headstartDays ?? null
    const headstartTrialEnd = headstartPromo ? trialEndIsoForHeadstart(headstartPromo) : null
    const freeTrialDays = !headstartPromo && !deferredUntilLabel && isEligibleForFreeTrial(currentStatus)
      ? freeTrialDaysAt() : null
    const freeTrialEnd = freeTrialDays ? new Date(Date.now() + freeTrialDays * 24 * 60 * 60 * 1000).toISOString() : null
    const freeTrial = freeTrialDays && freeTrialEnd
      ? { days: freeTrialDays, endsLabel: deferredUntilLabelFor(freeTrialEnd) ?? "" } : null
    const expectedHeadstartCode = headstartPromo ? normalizedPromoCode : freeTrialDays ? FREE_TRIAL_CODE : ""

    // Reuse a pre-created setup intent only if Stripe metadata still matches this exact base plan and promo state.
    if (company.pending_setup_intent_secret && !targetAddonSlug && (!targetPlan || company.plan === requestedPlan) && !promoError) {
      const setupIntentId = setupIntentIdFromSecret(company.pending_setup_intent_secret)
      const existingIntent = setupIntentId ? await stripe.setupIntents.retrieve(setupIntentId) : null
      const matchesCompany = existingIntent?.metadata?.company_id === company.id && existingIntent?.metadata?.slug === slug
      const matchesPlan = existingIntent?.metadata?.plan === requestedPlan
      const matchesIntroPrice = existingIntent?.metadata?.intro_rate === String(useIntroPrice)
      const matchesPrice = existingIntent?.metadata?.price_id === priceId
      const matchesPromo = (existingIntent?.metadata?.promotion_code_id ?? "") === promotionCodeId
      const matchesHeadstart = (existingIntent?.metadata?.headstart_code ?? "") === expectedHeadstartCode &&
        (!freeTrialDays || existingIntent?.metadata?.headstart_days === String(freeTrialDays))
      const hasNoAddon = !existingIntent?.metadata?.addon_slug
      // A SetupIntent's payment_method_types is locked in at creation and
      // can't be changed afterward - a company with an older cached intent
      // (e.g. from before Link was removed) must not silently reuse it just
      // because the plan/promo still match, or the stale payment methods
      // keep showing up forever regardless of what the code now creates.
      const matchesPaymentMethods = JSON.stringify(existingIntent?.payment_method_types ?? []) === JSON.stringify(["card"])
      if (existingIntent?.status === "requires_payment_method" && matchesCompany && matchesPlan && matchesIntroPrice && matchesPrice && matchesPromo && matchesHeadstart && hasNoAddon && matchesPaymentMethods) {
        return { clientSecret: company.pending_setup_intent_secret, companyName: company.name, plan: requestedPlan, price, promoError, deferredUntilLabel, freeTrial }
      }
    }

    const customer = existingCustomerId
      ? { id: existingCustomerId }
      : await stripe.customers.create({
          name: company.name,
          email: company.email ?? undefined,
          metadata: { company_id: company.id, slug },
        })

    const promoMetadata = price?.promo ? {
      promotion_code_id: price.promo.promotionCodeId,
      promotion_code: price.promo.code,
      coupon_id: price.promo.couponId,
      discount_label: price.promo.discountLabel,
    } : {
      promotion_code_id: "",
      promotion_code: "",
      coupon_id: "",
      discount_label: "",
    }
    const headstartMetadata = headstartPromo ? {
      headstart_code: normalizedPromoCode,
      headstart_days: headstartPromo?.kind === "month" ? "month" : String(headstartDays),
      headstart_trial_end: headstartTrialEnd ?? "",
    } : freeTrialDays ? {
      headstart_code: FREE_TRIAL_CODE,
      headstart_days: String(freeTrialDays),
      headstart_trial_end: freeTrialEnd ?? "",
    } : {
      headstart_code: "",
      headstart_days: "",
      headstart_trial_end: "",
    }

    const setupIntent = await stripe.setupIntents.create({
      customer: customer.id,
      payment_method_types: ["card"],
      usage: "off_session",
      metadata: {
        company_id: company.id,
        slug,
        plan: requestedPlan,
        price_id: priceId,
        intro_rate: String(useIntroPrice),
        addon_slug: targetAddonSlug ?? "",
        ...promoMetadata,
        ...headstartMetadata,
      },
    })

    if (!setupIntent.client_secret) {
      console.error("[Activate] SetupIntent created but no client_secret")
      return null
    }

    const companyUpdate: Record<string, string | null> = {
      stripe_customer_id: customer.id,
    }

    if (!targetAddonSlug) {
      companyUpdate.pending_setup_intent_secret = setupIntent.client_secret
      companyUpdate.plan = requestedPlan
      if (headstartTrialEnd) companyUpdate.trial_ends_at = headstartTrialEnd
    }

    const { data: saved, error: saveError } = await admin.rpc("save_activation_setup", {
      p_company: company.id, p_customer: company.stripe_customer_id ?? null,
      p_pending: company.pending_setup_intent_secret ?? null,
      p_status: company.subscription_status ?? null, p_update: companyUpdate,
    })
    if (saveError || saved !== true) throw new Error("Activation state changed; reload before continuing")

    return {
      clientSecret: setupIntent.client_secret,
      companyName: company.name,
      plan: requestedPlan,
      price,
      promoError,
      deferredUntilLabel: headstartTrialEnd ? deferredUntilLabelFor(headstartTrialEnd) : deferredUntilLabel,
      freeTrial,
    }
  } catch (err) {
    console.error("[Activate] createActivationSetup failed:", err)
    return null
  }
}

async function activationAccessLink(admin: ReturnType<typeof getAdminClient>, companyId: string, userId: string | null) {
  if (!userId) return null
  try {
    const { data: userData } = await admin.auth.admin.getUserById(userId)
    const ownerEmail = userData?.user?.email
    if (!ownerEmail) return null
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"
    const next = `/api/select-company?id=${encodeURIComponent(companyId)}&activated=true`
    const { data, error } = await admin.auth.admin.generateLink({
      type: "magiclink", email: ownerEmail,
      options: { redirectTo: `https://my.${rootDomain}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) throw new Error("Could not prepare account access")
    return data?.properties?.action_link ?? null
  } catch {
    console.error("[Activate] Could not prepare account access; existing login remains available")
    return null
  }
}

export async function confirmActivation(slug: string, setupIntentId: string): Promise<{ ok: boolean; companyId?: string; authLink?: string | null }> {
  if (!process.env.STRIPE_SECRET_KEY) return { ok: false }

  let claim: ActivationClaim | null = null
  let admin: ReturnType<typeof getAdminClient> | null = null
  try {
    admin = getAdminClient()
    const { data: eligible, error: eligibilityError } = await admin.from("companies").select("id")
      .eq("slug", slug).is("retired_at", null).maybeSingle()
    if (eligibilityError || !eligible) return { ok: false }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { timeout: 15000, maxNetworkRetries: 1 })
    const setupIntent = await stripe.setupIntents.retrieve(setupIntentId)
    const expectedMode = /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY) ? true
      : /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY) ? false : null
    if (setupIntent.status !== "succeeded" || expectedMode === null || setupIntent.livemode !== expectedMode) {
      return { ok: false }
    }
    const companyId = setupIntent.metadata?.company_id
    const intentSlug = setupIntent.metadata?.slug

    if (!companyId || !intentSlug || intentSlug !== slug) {
      console.error("[Activate] SetupIntent metadata does not match activation slug", { slug, intentSlug, companyId })
      return { ok: false }
    }

    const { data: company } = await admin
      .from("companies")
      .select("id, slug, user_id, stripe_customer_id, pending_setup_intent_secret, subscription_status, billing_provider, trial_ends_at")
      .eq("id", companyId)
      .eq("slug", slug)
      .is("retired_at", null)
      .maybeSingle()

    if (!company) {
      console.error("[Activate] No company matches paid SetupIntent", { slug, companyId })
      return { ok: false }
    }

    if (company.billing_provider === "apple") return { ok: false }

    const customerId = typeof setupIntent.customer === "string"
      ? setupIntent.customer
      : (setupIntent.customer as Stripe.Customer | null)?.id

    const paymentMethodId = typeof setupIntent.payment_method === "string"
      ? setupIntent.payment_method
      : (setupIntent.payment_method as Stripe.PaymentMethod | null)?.id

    if (!customerId || !paymentMethodId || company.stripe_customer_id !== customerId) return { ok: false }
    const method = await stripe.paymentMethods.retrieve(paymentMethodId)
    const methodCustomer = typeof method.customer === "string" ? method.customer : method.customer?.id
    if (methodCustomer !== customerId || method.livemode !== setupIntent.livemode) return { ok: false }
    claim = await claimActivation(admin, companyId, customerId, setupIntent)

    const plan = setupIntent.metadata?.plan ?? "found"
    const priceId = setupIntent.metadata?.price_id ?? priceIdForPlan(plan, true)
    if (!priceId) return { ok: false }

    const subscriptionParams: Stripe.SubscriptionCreateParams = {
      customer: customerId,
      items: [{ price: priceId }],
      default_payment_method: paymentMethodId,
      metadata: { company_id: companyId, slug, plan },
    }

    // Shawn-arranged deferred/permanent billing (companies.trial_ends_at, set
    // by the admin new-client tool) must not bill Stripe the moment the card
    // is saved - the owner was promised nothing is charged until this date.
    // Passing trial_end also anchors every future renewal to this same date,
    // which is how a requested billing day of month (e.g. "the 25th") is
    // actually delivered - one mechanism covers both asks.
    // The free trial runs from the moment the card is saved, not from when the
    // setup screen first opened, so recompute its end here.
    const isFreeTrial = setupIntent.metadata?.headstart_code === FREE_TRIAL_CODE
    const freeTrialDaysFromIntent = isFreeTrial ? Number(setupIntent.metadata?.headstart_days) : NaN
    const metadataTrialEnd = isFreeTrial
      ? (Number.isFinite(freeTrialDaysFromIntent) && freeTrialDaysFromIntent > 0
          ? new Date(Date.now() + freeTrialDaysFromIntent * 24 * 60 * 60 * 1000).toISOString() : null)
      : (setupIntent.metadata?.headstart_trial_end || null)
    const trialEndsAt = metadataTrialEnd || (company.trial_ends_at as string | null)
    const trialEndsAtMs = trialEndsAt ? new Date(trialEndsAt).getTime() : NaN
    const hasFutureDeferral = !Number.isNaN(trialEndsAtMs) && trialEndsAtMs > Date.now() + 5 * 60 * 1000
    if (hasFutureDeferral) {
      subscriptionParams.trial_end = Math.floor(trialEndsAtMs / 1000)
      subscriptionParams.proration_behavior = "none"
    }

    if (setupIntent.metadata?.promotion_code_id) {
      subscriptionParams.discounts = [{ promotion_code: setupIntent.metadata.promotion_code_id }]
      subscriptionParams.metadata = {
        ...subscriptionParams.metadata,
        promotion_code_id: setupIntent.metadata.promotion_code_id,
        promotion_code: setupIntent.metadata.promotion_code ?? "",
        coupon_id: setupIntent.metadata.coupon_id ?? "",
      }
    }

    const addonSlug = setupIntent.metadata?.addon_slug
    if (addonSlug && !claim.attempt.request_params) {
      const { data: priceRow, error: priceError } = await admin
        .from("addon_stripe_prices")
        .select("stripe_price_id")
        .eq("addon_slug", addonSlug)
        .single()

      if (priceError || !priceRow?.stripe_price_id) throw new Error("Could not verify selected add-on price")
      subscriptionParams.metadata = { ...subscriptionParams.metadata,
        activation_addon_price_id: priceRow.stripe_price_id }
    }
    const mayCreate = !["active", "trialing"].includes(String(company.subscription_status ?? "")) &&
      setupIntentIdFromSecret(company.pending_setup_intent_secret ?? "") === setupIntentId
    const { subscription, fromAttempt } = await resolveActivationSubscription(admin, stripe, claim, subscriptionParams, mayCreate)
    if (!["active", "trialing"].includes(subscription.status)) throw new Error("Subscription payment needs attention")
    if (!fromAttempt || claim.attempt.state === "completed") {
      await finishActivation(admin, claim, subscription.id)
      return { ok: true, companyId, authLink: await activationAccessLink(admin, companyId, company.user_id) }
    }
    await assertActivationLease(admin, claim)
    if (addonSlug) {
      const frozenMetadata = claim.attempt.request_params?.metadata
      const addonPriceId = frozenMetadata && typeof frozenMetadata === "object"
        ? frozenMetadata.activation_addon_price_id : null
      if (typeof addonPriceId !== "string") throw new Error("Missing frozen add-on price")
      const existingItems: Stripe.SubscriptionItem[] = []
      for await (const item of stripe.subscriptionItems.list({ subscription: subscription.id, limit: 100 })) {
        existingItems.push(item)
      }
      const matching = existingItems.filter(item => item.price.id === addonPriceId)
      if (matching.length > 1) throw new Error("Multiple add-on items require review")
      let item = matching[0]
      if (!item) {
        if (!claim.attempt.first_dispatched_at || Date.now() - Date.parse(claim.attempt.first_dispatched_at) >= 23 * 60 * 60 * 1000) {
          throw new Error("Add-on reconciliation required before retry")
        }
        await assertActivationLease(admin, claim)
        item = await stripe.subscriptionItems.create({
          subscription: subscription.id,
          price: addonPriceId,
          quantity: 1,
        }, { idempotencyKey: `found-activation-addon:${claim.attempt.id}` })
      }
      const { error: addonError } = await admin.from("addon_subscriptions").upsert({
          company_id: companyId,
          addon_slug: addonSlug,
          stripe_subscription_item_id: item.id,
          active: true,
        }, { onConflict: "company_id,addon_slug" })
      if (addonError) throw new Error("Could not persist add-on access")
    }

    // subscription.status is Stripe's real state - "trialing" for a deferred
    // company (matches subscriptionParams.trial_end above), "active" for a
    // normal one. Every other place in the app already treats active and
    // trialing as equivalent "has a real subscription" states, so this stays
    // consistent instead of lying that a deferred client is fully active.
    const companyUpdate: Record<string, string | boolean | null> = {
      subscription_status: subscription.status,
      pending_setup_intent_secret: null,
      plan,
    }
    if (setupIntent.metadata?.intro_rate === "true") companyUpdate.is_founding_member = true
    if (setupIntent.metadata?.promotion_code_id) {
      companyUpdate.applied_promotion_code_id = setupIntent.metadata.promotion_code_id
      companyUpdate.applied_promotion_code = setupIntent.metadata.promotion_code ?? null
      companyUpdate.applied_coupon_id = setupIntent.metadata.coupon_id ?? null
      companyUpdate.applied_discount_label = setupIntent.metadata.discount_label ?? null
    }
    if (metadataTrialEnd && isFreeTrial) {
      companyUpdate.trial_ends_at = subscription.trial_end
        ? new Date(subscription.trial_end * 1000).toISOString() : metadataTrialEnd
      if (Number.isFinite(freeTrialDaysFromIntent)) companyUpdate.free_trial_days = String(freeTrialDaysFromIntent)
      if (!setupIntent.metadata?.promotion_code_id) {
        companyUpdate.applied_discount_label = `${setupIntent.metadata?.headstart_days}-day free trial`
      }
    } else if (metadataTrialEnd && setupIntent.metadata?.headstart_days) {
      companyUpdate.trial_ends_at = metadataTrialEnd
      companyUpdate.applied_promotion_code_id = null
      companyUpdate.applied_promotion_code = setupIntent.metadata.promotion_code ?? null
      companyUpdate.applied_coupon_id = null
      companyUpdate.applied_discount_label = `${setupIntent.metadata.headstart_days}-day headstart`
    }

    const wasAlreadyActive = ["active", "trialing"].includes(String(company.subscription_status ?? ""))

    await finishActivation(admin, claim, subscription.id, companyUpdate)

    await sendSiteLiveEmailOnce(admin as any, companyId).catch((err) => {
      console.error("[Activate] site-live email failed:", err)
    })

    if (!wasAlreadyActive) {
      await captureFoundActivationCompleted({
        company_id: companyId,
        slug,
        plan_name: plan,
        method: setupIntent.metadata?.promotion_code_id ? "stripe_with_promo" : "stripe",
        value: plan === "found_business" ? 69 : plan === "found_pro" ? 39 : 29,
        currency: "USD",
      })
    }

    // A brand-new owner who just paid should land straight in their dashboard,
    // not a bare /login screen. Generate a one-time sign-in link the same way
    // the existing email-login flow does, and hand it back so the redirect
    // response can carry the owner's browser straight through it.
    const authLink = await activationAccessLink(admin, companyId, company.user_id)

    return { ok: true, companyId, authLink }
  } catch {
    console.error("[Activate] Confirmation incomplete; reuse existing attempt on retry")
    return { ok: false }
  } finally {
    if (admin && claim) await releaseActivation(admin, claim).catch(() => {
      console.error("[Activate] Activation lease release failed; it will expire safely")
    })
  }
}
