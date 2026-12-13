import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getActiveMemberships, getOwnedLiveCompanies, DELETION_GRACE_DAYS } from "@/lib/accountDeletion"
import { TYPE } from "@/lib/dashboard/typography"
import FoundWordmark from "@/components/FoundWordmark"
import DeleteAccountFlow from "./DeleteAccountFlow"

export const dynamic = "force-dynamic"

// Lives outside the dashboard shell on purpose: once the account is
// deleted the shell has no business to show, and the confirmation must
// stay on screen.
export default async function DeleteAccountPage({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const { business: businessParam } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let businesses: string[] = []
  let teams: string[] = []
  let target: { id: string; name: string } | null = null
  const email = user?.email?.toLowerCase() ?? null
  if (user && email) {
    const admin = createAdminClient()
    const [owned, memberships] = await Promise.all([
      getOwnedLiveCompanies(admin, user.id, email),
      getActiveMemberships(admin, user.id, email),
    ])
    const ownedIds = new Set(owned.map(c => c.id))
    businesses = owned.map(c => c.name)
    const match = businessParam ? owned.find(c => c.id === businessParam) : undefined
    if (match) target = { id: match.id, name: match.name }
    teams = memberships.filter(m => !ownedIds.has(m.companyId)).map(m => m.name)
  }

  return (
    <div style={{ minHeight: "100dvh", backgroundColor: "#080A09", display: "flex", flexDirection: "column" }}>
      <header style={{
        position: "sticky", top: 0, zIndex: 10, backgroundColor: "#080A09",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        padding: "calc(env(safe-area-inset-top) + 14px) 20px 14px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <Link href={businesses.length ? (target ? "/business-info" : "/account") : "/"} style={{ ...TYPE.subhead, color: "#32D074", textDecoration: "none", width: 60 }}>
          ‹ Back
        </Link>
        <FoundWordmark height={16} color="white" />
        <span style={{ width: 60 }} />
      </header>
      <main style={{ flex: 1, padding: "0 20px 60px", width: "100%", maxWidth: 480, margin: "0 auto", boxSizing: "border-box" }}>
        <DeleteAccountFlow
          email={email}
          target={target}
          businessNotFound={!!businessParam && !target}
          businesses={businesses}
          teams={teams}
          graceDays={DELETION_GRACE_DAYS}
        />
      </main>
    </div>
  )
}
