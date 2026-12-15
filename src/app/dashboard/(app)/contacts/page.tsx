"use client"
import { TabPageHeader, BarAddButton } from "@/components/dashboard/InnerPageBar"

import React, { useState, useEffect, useLayoutEffect, useTransition } from "react"
import { loadTabData, loadTabJson, readTabCache, writeTabCache } from "@/lib/dashboard/tabDataCache"
import { getContacts, addContact, deleteContact, updateContact } from "./actions"
import { TYPE, TEXT_OPACITY, GREEN as SIGNAL_GREEN, BLACK as FOUND_BLACK, contactCategoriesFor } from "@/lib/dashboard/typography"
import { formatPhoneDisplay } from "@/lib/formatPhone"
import DashboardLaunchLoader from "@/components/dashboard/DashboardLaunchLoader"
import { useFoundConfirm } from "@/components/dashboard/FoundConfirm"

type Contact = {
  id: string
  name: string
  phone: string | null
  email: string | null
  notes: string | null
  tags: string[]
  source: string | null
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [filterTag, setFilterTag] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState("")
  const [newPhone, setNewPhone] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newNotes, setNewNotes] = useState("")
  const [newTags, setNewTags] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [, startTransition] = useTransition()

  const [industry, setIndustry] = useState<string | null>(null)
  const [companySlug, setCompanySlug] = useState<string>("")
  const [customTags, setCustomTags] = useState<string[]>([])
  const [removedDefaults, setRemovedDefaults] = useState<string[]>([])
  const [showManageSheet, setShowManageSheet] = useState(false)
  const [query, setQuery] = useState("")
  const defaultCats = contactCategoriesFor(industry)
  const availableTags = [
    ...defaultCats.filter(t => !removedDefaults.includes(t)),
    ...customTags.filter(t => !defaultCats.includes(t)),
  ]

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  // The list last filled in from loaded data, and whether a load succeeded.
  // A refresh never replaces a list the owner has changed since.
  const appliedContacts = React.useRef<Contact[] | null>(null)
  const loadedOk = React.useRef(false)

  function applyLoaded(data: unknown, sd: any) {
    const fresh = data as Contact[]
    // Decided here, not inside the state function, which React may run late or twice.
    const keep = loadedOk.current
    const expected = appliedContacts.current
    appliedContacts.current = fresh
    setContacts(prev => (keep && prev !== expected ? prev : fresh))
    loadedOk.current = true
    setIndustry(sd.industry ?? null)
    setCompanySlug(sd.slug ?? "")
    setLoading(false)
  }

  // Remembered data shows before the first paint; a fresh copy follows.
  useLayoutEffect(() => {
    const data = readTabCache("contacts")
    const sd = readTabCache("/api/company-slug")
    if (data && sd) applyLoaded(data, sd)
  }, [])

  useEffect(() => {
    Promise.all([
      loadTabData("contacts", () => getContacts()),
      loadTabJson("/api/company-slug").catch(() => ({ industry: null, slug: "" })),
    ]).then(([data, sd]) => applyLoaded(data, sd)).catch(() => setLoading(false))
  }, [])

  // Keep the remembered list in step with changes made on this page.
  useEffect(() => {
    if (!loading && loadedOk.current) writeTabCache("contacts", contacts)
  }, [contacts, loading])

  useEffect(() => {
    if (!companySlug) return
    try {
      const stored = localStorage.getItem(`found_contact_cats_${companySlug}`)
      if (stored) setCustomTags(JSON.parse(stored))
      const removedStored = localStorage.getItem(`found_contact_removed_${companySlug}`)
      if (removedStored) setRemovedDefaults(JSON.parse(removedStored))
    } catch {}
  }, [companySlug])

  const q = query.trim().toLowerCase()
  const qDigits = q.replace(/\D/g, "")
  const filtered = contacts.filter(c => {
    if (filterTag && !c.tags.includes(filterTag)) return false
    if (!q) return true
    return (
      c.name.toLowerCase().includes(q) ||
      (c.email ?? "").toLowerCase().includes(q) ||
      (c.notes ?? "").toLowerCase().includes(q) ||
      c.tags.some(t => t.toLowerCase().includes(q)) ||
      (qDigits.length > 0 && (c.phone ?? "").replace(/\D/g, "").includes(qDigits))
    )
  })

  function closeAdd() {
    setShowAdd(false)
    setNewName(""); setNewPhone(""); setNewEmail(""); setNewNotes(""); setNewTags([])
  }

  function toggleTag(tag: string) {
    setNewTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  function removeTag(tag: string) {
    if (filterTag === tag) setFilterTag(null)
    if (defaultCats.includes(tag)) {
      const updated = [...removedDefaults, tag]
      setRemovedDefaults(updated)
      if (companySlug) {
        try { localStorage.setItem(`found_contact_removed_${companySlug}`, JSON.stringify(updated)) } catch {}
      }
    } else {
      const updated = customTags.filter(t => t !== tag)
      setCustomTags(updated)
      if (companySlug) {
        try { localStorage.setItem(`found_contact_cats_${companySlug}`, JSON.stringify(updated)) } catch {}
      }
    }
  }

  async function handleSave() {
    if (!newName.trim()) return
    setSaving(true)
    const result = await addContact({
      name: newName,
      phone: newPhone || undefined,
      email: newEmail || undefined,
      notes: newNotes || undefined,
      tags: newTags,
    })
    if (result.contact) {
      setContacts(prev => [...prev, result.contact as Contact].sort((a, b) => a.name.localeCompare(b.name)))
      setShowAdd(false)
      setNewName(""); setNewPhone(""); setNewEmail(""); setNewNotes(""); setNewTags([])
    }
    setSaving(false)
  }

  const { confirm: foundConfirm, confirmElement } = useFoundConfirm()

  async function handleDelete(id: string, name: string | null) {
    const ok = await foundConfirm({
      title: `Delete ${name?.trim() || "this contact"}?`,
      message: "This removes them from your contacts. It can't be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Keep",
      destructive: true,
    })
    if (!ok) return
    startTransition(async () => {
      const result = await deleteContact(id)
      if (result && "error" in result && result.error) {
        await foundConfirm({ title: "Couldn't delete", message: "Something went wrong. Please try again.", confirmLabel: "OK" })
        return
      }
      setContacts(prev => prev.filter(c => c.id !== id))
    })
  }

  return (
    <main style={{ padding: "0 20px 28px" }}>
      {confirmElement}

      {/* One glass bar (approved Dec 12); category pills lock under it. */}
      <TabPageHeader bleed={20} gutter={20} title="Contacts" actions={<BarAddButton onClick={() => setShowAdd(true)} label="Add contact" />}>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, alignItems: "center" }}>
          {[null, ...availableTags].map(tag => {
            const isActive = filterTag === tag
            return (
              <button key={tag ?? "all"} onClick={() => setFilterTag(tag)} aria-pressed={isActive} style={{
                flexShrink: 0, padding: "6px 16px", borderRadius: 20, minHeight: 34,
                border: "1px solid",
                borderColor: isActive ? SIGNAL_GREEN : "rgba(255,255,255,0.12)",
                backgroundColor: isActive ? `${SIGNAL_GREEN}18` : "transparent",
                color: isActive ? SIGNAL_GREEN : "rgba(255,255,255,0.45)",
                fontSize: "0.8125rem", fontWeight: 600, cursor: "pointer",
              }}>
                {tag ?? "All"}
              </button>
            )
          })}
          <button
            onClick={() => setShowManageSheet(true)}
            aria-label="Manage categories"
            style={{
              flexShrink: 0, padding: "5px 12px", borderRadius: 20, minHeight: 34,
              border: "1px dashed rgba(255,255,255,0.18)",
              backgroundColor: "transparent", cursor: "pointer",
              color: "rgba(255,255,255,0.3)", fontSize: "0.75rem", fontWeight: 600,
              display: "flex", alignItems: "center", gap: 5,
            }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Edit
          </button>
        </div>
      </TabPageHeader>
      <div style={{ height: 16 }} />

      {/* Search */}
      {!loading && contacts.length > 0 && (
        <div style={{ position: "relative", marginBottom: 12 }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={`Search ${contacts.length} contact${contacts.length === 1 ? "" : "s"}`}
            aria-label="Search contacts"
            style={{
              width: "100%", height: 44, borderRadius: 12, border: "none",
              backgroundColor: "#161A18", color: "white", fontSize: 16,
              padding: "0 14px 0 40px", outline: "none", boxSizing: "border-box",
            }}
          />
        </div>
      )}

      {/* Loading */}
      {loading && (
        <DashboardLaunchLoader compact />
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && (
        <div style={{ paddingTop: 60, textAlign: "center" }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            backgroundColor: "rgba(255,255,255,0.04)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 20px",
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"
              stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <line x1="19" y1="8" x2="19" y2="14"/>
              <line x1="22" y1="11" x2="16" y2="11"/>
            </svg>
          </div>
          <p style={{ margin: "0 0 6px", fontSize: "1.375rem", fontWeight: 300, color: "white", letterSpacing: "-0.02em" }}>
            {q ? "No matches." : filterTag ? `No ${filterTag} contacts yet.` : "Your business network lives here."}
          </p>
          <p style={{ margin: 0, ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, lineHeight: 1.7 }}>
            {q ? "Try a different name, number or email." : filterTag ? "Try a different category or add a new contact." : "Add vendors, subs, and suppliers.\nTap + to get started."}
          </p>
        </div>
      )}

      {/* Contact list: plain full-width rows like iPhone Contacts */}
      {!loading && filtered.length > 0 && (
        <div style={{ margin: "0 -20px" }}>
          {filtered.map(contact => (
            <button
              key={contact.id}
              type="button"
              onClick={() => setSelectedContact(contact)}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 14,
                paddingLeft: 20, minHeight: 64, background: "none", border: "none",
                cursor: "pointer", textAlign: "left", color: "inherit",
              }}
            >
              <Initials name={contact.name} size={42} />
              <div style={{
                flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10,
                padding: "11px 20px 11px 0", borderBottom: "1px solid rgba(255,255,255,0.07)",
                alignSelf: "stretch",
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {contact.name}
                  </div>
                  {contactLine(contact) && (
                    <div style={{ fontSize: 14, color: "rgba(255,255,255,0.5)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {contactLine(contact)}
                    </div>
                  )}
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Add contact: full-screen page */}
      {showAdd && (
        <FullScreenPage
          title="New contact"
          left={<TextBarButton label="Cancel" onClick={closeAdd} muted />}
          right={<TextBarButton label={saving ? "Saving…" : "Save"} onClick={handleSave} disabled={!newName.trim() || saving} />}
        >
          <ContactFields
            idPrefix="new-contact"
            name={newName} setName={setNewName}
            phone={newPhone} setPhone={setNewPhone}
            email={newEmail} setEmail={setNewEmail}
            notes={newNotes} setNotes={setNewNotes}
            tags={newTags} toggleTag={toggleTag}
            availableTags={availableTags}
          />
        </FullScreenPage>
      )}

      {selectedContact && (
        <ContactDetailPage
          contact={selectedContact}
          availableTags={availableTags}
          onClose={() => setSelectedContact(null)}
          onSaved={(updated) => {
            setContacts(prev => prev.map(c => c.id === updated.id ? updated : c))
            setSelectedContact(updated)
          }}
          onDelete={() => {
            const target = selectedContact
            setSelectedContact(null)
            handleDelete(target.id, target.name)
          }}
        />
      )}

      {showManageSheet && (
        <CategoryManagementPage
          availableTags={availableTags}
          onAdd={(tag) => {
            const trimmed = tag.trim()
            if (!trimmed || availableTags.includes(trimmed)) return
            const updated = [...customTags, trimmed]
            setCustomTags(updated)
            if (companySlug) {
              try { localStorage.setItem(`found_contact_cats_${companySlug}`, JSON.stringify(updated)) } catch {}
            }
          }}
          onRemove={(tag) => removeTag(tag)}
          onClose={() => setShowManageSheet(false)}
        />
      )}
    </main>
  )
}

// ── Shared pieces ────────────────────────────────────────────────────────────

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  const first = parts[0][0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : ""
  return (first + last).toUpperCase()
}

function contactLine(c: Contact): string {
  const phone = c.phone ? formatPhoneDisplay(c.phone) : ""
  const cat = c.tags[0] ?? ""
  if (cat && phone) return `${cat} · ${phone}`
  if (phone) return phone
  if (cat && c.email) return `${cat} · ${c.email}`
  if (cat) return cat
  if (c.email) return c.email
  if (c.source) return c.source === "reservation" ? "Reservation request" : "From your website"
  return c.notes ?? ""
}

function Initials({ name, size }: { name: string; size: number }) {
  return (
    <div aria-hidden="true" style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      backgroundColor: "#1E2622", color: SIGNAL_GREEN, fontWeight: 700,
      fontSize: Math.round(size * 0.36),
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      {initialsOf(name)}
    </div>
  )
}

function BackButton({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} style={{
      width: 44, height: 44, border: "none", background: "none", cursor: "pointer",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 0, marginLeft: -10,
    }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6"/>
      </svg>
    </button>
  )
}

function TextBarButton({ label, onClick, disabled, muted }: { label: string; onClick: () => void; disabled?: boolean; muted?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={{
      minWidth: 44, height: 44, border: "none", background: "none", padding: "0 2px",
      cursor: disabled ? "default" : "pointer",
      color: disabled ? "rgba(255,255,255,0.25)" : muted ? "rgba(255,255,255,0.7)" : SIGNAL_GREEN,
      fontSize: 17, fontWeight: muted ? 500 : 600,
    }}>
      {label}
    </button>
  )
}

// A full-screen page with an iOS-style top bar. Locks the page behind it.
function FullScreenPage({ title, left, right, children }: {
  title: string
  left: React.ReactNode
  right?: React.ReactNode
  children: React.ReactNode
}) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  return (
    <div role="dialog" aria-modal="true" aria-label={title} style={{
      position: "fixed", inset: 0, zIndex: 9990, backgroundColor: "#080A09",
      display: "flex", flexDirection: "column",
    }}>
      <div style={{
        flexShrink: 0, display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center",
        padding: "calc(env(safe-area-inset-top) + 8px) 16px 8px",
      }}>
        <div style={{ display: "flex", justifyContent: "flex-start" }}>{left}</div>
        <div style={{ fontSize: 17, fontWeight: 700, color: "white", textAlign: "center" }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>{right}</div>
      </div>
      <div style={{
        flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain",
        padding: "12px 20px calc(env(safe-area-inset-bottom) + 32px)",
      }}>
        {children}
      </div>
    </div>
  )
}

const INPUT_STYLE: React.CSSProperties = {
  width: "100%", height: 50, padding: "0 16px", borderRadius: 12,
  backgroundColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)",
  color: "white", fontSize: 17, outline: "none", boxSizing: "border-box",
}

const LABEL_STYLE: React.CSSProperties = {
  display: "block", fontSize: 13, color: "rgba(255,255,255,0.5)", marginBottom: 6,
}

function ContactFields({ idPrefix, name, setName, phone, setPhone, email, setEmail, notes, setNotes, tags, toggleTag, availableTags }: {
  idPrefix: string
  name: string; setName: (v: string) => void
  phone: string; setPhone: (v: string) => void
  email: string; setEmail: (v: string) => void
  notes: string; setNotes: (v: string) => void
  tags: string[]; toggleTag: (t: string) => void
  availableTags: string[]
}) {
  const fields = [
    { key: "name", label: "Name", val: name, set: setName, placeholder: "Full name", type: "text", autoComplete: "name" },
    { key: "phone", label: "Phone", val: phone, set: setPhone, placeholder: "Phone number", type: "tel", autoComplete: "tel" },
    { key: "email", label: "Email", val: email, set: setEmail, placeholder: "Email address", type: "email", autoComplete: "email" },
  ]
  return (
    <div>
      {fields.map(f => (
        <div key={f.key} style={{ marginBottom: 16 }}>
          <label htmlFor={`${idPrefix}-${f.key}`} style={LABEL_STYLE}>{f.label}</label>
          <input id={`${idPrefix}-${f.key}`} type={f.type} autoComplete={f.autoComplete} value={f.val}
            onChange={e => f.set(e.target.value)} placeholder={f.placeholder} style={INPUT_STYLE} />
        </div>
      ))}

      {availableTags.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={LABEL_STYLE}>Category</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {availableTags.map(tag => {
              const on = tags.includes(tag)
              return (
                <button key={tag} type="button" onClick={() => toggleTag(tag)} aria-pressed={on} style={{
                  minHeight: 44, padding: "0 16px", borderRadius: 22,
                  border: `1px solid ${on ? SIGNAL_GREEN : "rgba(255,255,255,0.12)"}`,
                  backgroundColor: on ? `${SIGNAL_GREEN}18` : "transparent",
                  color: on ? SIGNAL_GREEN : "rgba(255,255,255,0.6)",
                  fontSize: 15, fontWeight: 600, cursor: "pointer",
                }}>{tag}</button>
              )
            })}
          </div>
        </div>
      )}

      <div>
        <label htmlFor={`${idPrefix}-notes`} style={LABEL_STYLE}>Notes</label>
        <textarea id={`${idPrefix}-notes`} value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="e.g. great work, call before noon" rows={4}
          style={{ ...INPUT_STYLE, height: "auto", padding: "13px 16px", resize: "none", lineHeight: 1.5, fontFamily: "inherit" }}
        />
      </div>
    </div>
  )
}

// ── Contact page ─────────────────────────────────────────────────────────────

function ContactDetailPage({ contact, availableTags, onClose, onSaved, onDelete }: {
  contact: Contact
  availableTags: string[]
  onClose: () => void
  onSaved: (c: Contact) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(contact.name)
  const [phone, setPhone] = useState(contact.phone ?? "")
  const [email, setEmail] = useState(contact.email ?? "")
  const [notes, setNotes] = useState(contact.notes ?? "")
  const [tags, setTags] = useState<string[]>(contact.tags)
  const [saving, setSaving] = useState(false)

  function toggleTag(tag: string) {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  function startEdit() {
    setName(contact.name)
    setPhone(contact.phone ?? "")
    setEmail(contact.email ?? "")
    setNotes(contact.notes ?? "")
    setTags(contact.tags)
    setEditing(true)
  }

  async function handleSave() {
    setSaving(true)
    const result = await updateContact({ id: contact.id, name, phone, email, notes, tags })
    setSaving(false)
    if (result.contact) {
      onSaved(result.contact as Contact)
      setEditing(false)
    }
  }

  if (editing) {
    return (
      <FullScreenPage
        title="Edit contact"
        left={<TextBarButton label="Cancel" onClick={() => setEditing(false)} muted />}
        right={<TextBarButton label={saving ? "Saving…" : "Save"} onClick={handleSave} disabled={saving || !name.trim()} />}
      >
        <ContactFields
          idPrefix={`edit-${contact.id}`}
          name={name} setName={setName}
          phone={phone} setPhone={setPhone}
          email={email} setEmail={setEmail}
          notes={notes} setNotes={setNotes}
          tags={tags} toggleTag={toggleTag}
          availableTags={availableTags}
        />
      </FullScreenPage>
    )
  }

  const digits = contact.phone ? contact.phone.replace(/\D/g, "") : ""
  const actions = [
    digits ? { label: "Call", href: `tel:${digits}` } : null,
    digits ? { label: "Text", href: `sms:${digits}` } : null,
    contact.email ? { label: "Email", href: `mailto:${contact.email}` } : null,
  ].filter(Boolean) as { label: string; href: string }[]

  return (
    <FullScreenPage
      title="Contact"
      left={<BackButton onClick={onClose} label="Back to contacts" />}
      right={<TextBarButton label="Edit" onClick={startEdit} />}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 20 }}>
        <Initials name={contact.name} size={56} />
        <h1 style={{ margin: "12px 0 8px", fontSize: 26, fontWeight: 800, color: "white", lineHeight: 1.2, letterSpacing: "-0.01em" }}>
          {contact.name}
        </h1>
        {contact.tags.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            {contact.tags.map(tag => (
              <span key={tag} style={{
                height: 24, padding: "0 10px", borderRadius: 12, backgroundColor: "#161A18",
                color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 600,
                display: "inline-flex", alignItems: "center",
              }}>{tag}</span>
            ))}
          </div>
        )}
        {contact.source && (
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginTop: 6 }}>
            {contact.source === "reservation" ? "Reservation request" : "From your website"}
          </div>
        )}
      </div>

      {actions.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {actions.map(a => (
            <a key={a.label} href={a.href} style={{
              flex: 1, height: 44, borderRadius: 22, backgroundColor: "#1A221D", color: SIGNAL_GREEN,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 15, fontWeight: 600, textDecoration: "none",
            }}>{a.label}</a>
          ))}
        </div>
      )}

      {(contact.phone || contact.email) && (
        <div style={{ backgroundColor: "#121614", borderRadius: 16, overflow: "hidden", marginBottom: 24 }}>
          {contact.phone && (
            <a href={`tel:${digits}`} style={{ display: "block", padding: "12px 16px", textDecoration: "none", minHeight: 44 }}>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginBottom: 2 }}>Phone</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: SIGNAL_GREEN }}>{formatPhoneDisplay(contact.phone)}</div>
            </a>
          )}
          {contact.phone && contact.email && (
            <div style={{ height: 1, backgroundColor: "rgba(255,255,255,0.07)", marginLeft: 16 }} />
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} style={{ display: "block", padding: "12px 16px", textDecoration: "none", minHeight: 44 }}>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginBottom: 2 }}>Email</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: "white", overflowWrap: "anywhere" }}>{contact.email}</div>
            </a>
          )}
        </div>
      )}

      {contact.notes && (
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 700, color: "white" }}>Notes</h2>
          <div style={{ backgroundColor: "#121614", borderRadius: 16, padding: "14px 16px" }}>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "rgba(255,255,255,0.8)", whiteSpace: "pre-wrap" }}>
              {contact.notes}
            </p>
          </div>
        </div>
      )}

      <button type="button" onClick={onDelete} style={{
        width: "100%", padding: 14, minHeight: 48, borderRadius: 16, border: "none",
        backgroundColor: "rgba(255,69,58,0.08)", color: "#FF6B61",
        fontSize: 16, fontWeight: 600, cursor: "pointer",
      }}>
        Delete contact
      </button>
    </FullScreenPage>
  )
}

// ── Categories page ──────────────────────────────────────────────────────────

function CategoryManagementPage({ availableTags, onAdd, onRemove, onClose }: {
  availableTags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
  onClose: () => void
}) {
  const [newTagName, setNewTagName] = useState("")
  const trimmed = newTagName.trim()
  const canAdd = !!trimmed && !availableTags.includes(trimmed)

  function handleAdd() {
    if (!canAdd) return
    onAdd(trimmed)
    setNewTagName("")
  }

  return (
    <FullScreenPage
      title="Categories"
      left={<BackButton onClick={onClose} label="Back to contacts" />}
      right={<TextBarButton label="Done" onClick={onClose} />}
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <label htmlFor="new-contact-category" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          New category
        </label>
        <input
          id="new-contact-category"
          value={newTagName}
          onChange={e => setNewTagName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") handleAdd() }}
          placeholder="Add a category"
          style={{ ...INPUT_STYLE, flex: 1 }}
        />
        <button type="button" onClick={handleAdd} disabled={!canAdd} style={{
          height: 50, padding: "0 20px", borderRadius: 12, border: "none",
          backgroundColor: canAdd ? SIGNAL_GREEN : "rgba(255,255,255,0.08)",
          color: canAdd ? FOUND_BLACK : "rgba(255,255,255,0.25)",
          fontSize: 16, fontWeight: 700, cursor: canAdd ? "pointer" : "default",
        }}>Add</button>
      </div>

      <h2 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 700, color: "white" }}>Your categories</h2>
      {availableTags.length === 0 ? (
        <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.5)" }}>
          No categories yet. Add one above.
        </p>
      ) : (
        <div style={{ backgroundColor: "#121614", borderRadius: 16, overflow: "hidden" }}>
          {availableTags.map((tag, i) => (
            <div key={tag} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              paddingLeft: 16, minHeight: 50,
              borderTop: i > 0 ? "1px solid rgba(255,255,255,0.07)" : "none",
            }}>
              <span style={{ color: "white", fontSize: 16 }}>{tag}</span>
              <button type="button" onClick={() => onRemove(tag)} aria-label={`Remove ${tag} category`} style={{
                width: 48, height: 48, border: "none", background: "none", cursor: "pointer",
                color: "#FF6B61", display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14H6L5 6"/>
                  <path d="M10 11v6M14 11v6"/>
                  <path d="M9 6V4h6v2"/>
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </FullScreenPage>
  )
}
