"use server"

import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { restoreAccount, restoreBusiness } from "@/lib/accountDeletion"

export async function restoreMyAccount(): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { ok: false, error: "Sign in again to restore your account." }
  try {
    const restored = await restoreAccount(createAdminClient(), user.id, user.email.toLowerCase())
    if (!restored.length) return { ok: false, error: "There's nothing left to restore. The 30 days have passed." }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Couldn't restore your account." }
  }
}

export async function restoreDeletedBusiness(companyId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { ok: false, error: "Sign in again to restore this business." }
  try {
    const restored = await restoreBusiness(createAdminClient(), user.id, user.email.toLowerCase(), companyId)
    if (!restored.length) return { ok: false, error: "This business can't be restored anymore." }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Couldn't restore this business." }
  }
}
