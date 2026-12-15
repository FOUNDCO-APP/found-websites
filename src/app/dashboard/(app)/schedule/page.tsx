"use client"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"

import React, { useState, useEffect } from "react"
import { GREEN } from "@/lib/dashboard/typography"
import { formatPhoneDisplay } from "@/lib/formatPhone"
import { saveAvailability, blockDate, blockRange, removeBlock, cancelBooking } from "./actions"
import { useFoundConfirm } from "@/components/dashboard/FoundConfirm"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const DURATION_OPTIONS = [
  { value: 15,  label: "15 min" },
  { value: 30,  label: "30 min" },
  { value: 45,  label: "45 min" },
  { value: 60,  label: "1 hour" },
  { value: 90,  label: "1.5 hours" },
  { value: 120, label: "2 hours" },
]
const BUFFER_OPTIONS = [
  { value: 0,  label: "No buffer" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hour" },
]

type TimeBlock = {
  block_order: number
  start_time: string
  end_time: string
}

type DayConfig = {
  day_of_week: number
  is_working: boolean
  blocks: TimeBlock[]
  slot_duration_minutes: number
  buffer_minutes: number
}

const MAX_BLOCKS_PER_DAY = 3

type Block = {
  id: string
  block_date: string | null
  range_start: string | null
  range_end: string | null
  label: string | null
  created_at: string
}

type Booking = {
  id: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  service_name: string | null
  booking_date: string
  start_time: string
  end_time: string
  status: string
  confirmation_code: string | null
}

function defaultDay(dayOfWeek: number): DayConfig {
  const weekday = dayOfWeek >= 1 && dayOfWeek <= 5
  return {
    day_of_week: dayOfWeek,
    is_working: weekday,
    blocks: weekday ? [{ block_order: 0, start_time: "09:00", end_time: "17:00" }] : [],
    slot_duration_minutes: 60,
    buffer_minutes: 0,
  }
}

function formatBookingDate(dateStr: string) {
  return new Date(dateStr + "T12:00:00Z").toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  })
}

function formatTime12(t: string) {
  const [h, m] = t.split(":").map(Number)
  const ampm = h < 12 ? "AM" : "PM"
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`
}

export default function SchedulePage() {
  const [companyId, setCompanyId]     = useState<string | null>(null)
  const [days, setDays]               = useState<DayConfig[]>(Array.from({ length: 7 }, (_, i) => defaultDay(i)))
  const [blocks, setBlocks]           = useState<Block[]>([])
  const [bookings, setBookings]       = useState<Booking[]>([])
  const [loading, setLoading]         = useState(true)
  const [saving, setSaving]           = useState(false)
  const [saveMsg, setSaveMsg]         = useState("")
  const [tab, setTab]                 = useState<"calendar" | "bookings" | "hours">("calendar")
  const [hasScheduleChanges, setHasScheduleChanges] = useState(false)
  const [hasSavedData, setHasSavedData] = useState(false)

  // Block form
  const [blockType, setBlockType]     = useState<"single" | "range">("single")
  const [blockDateVal, setBlockDateVal]   = useState("")
  const [rangeStart, setRangeStart]   = useState("")
  const [rangeEnd, setRangeEnd]       = useState("")
  const [blockLabel, setBlockLabel]   = useState("")
  const [addingBlock, setAddingBlock] = useState(false)
  const [showBlockForm, setShowBlockForm] = useState(false)
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set())
  const [savedConfirmDay, setSavedConfirmDay] = useState<number | null>(null)
  const [lastSavedDays, setLastSavedDays] = useState<DayConfig[] | null>(null)
  const [showBookingSettings, setShowBookingSettings] = useState(false)
  const [menuBooking, setMenuBooking] = useState<Booking | null>(null)

  const prefix = typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard") ? "/dashboard" : ""

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "hours") setTab("hours")
    Promise.all([
      fetch(`${prefix}/api/schedule/availability`).then(r => r.json()).catch(() => ({})),
      fetch(`${prefix}/api/schedule/blocks`).then(r => r.json()).catch(() => ({})),
      fetch(`${prefix}/api/schedule/bookings`).then(r => r.json()).catch(() => ({})),
    ]).then(([av, bl, bk]) => {
      if (av.companyId) setCompanyId(av.companyId)
      if (av.days?.length) {
        setHasSavedData(true)
        setDays(prev => {
          type Row = { day_of_week: number; block_order: number; is_working: boolean; start_time: string; end_time: string; slot_duration_minutes: number; buffer_minutes: number }
          const byDay = new Map<number, Row[]>()
          for (const row of av.days as Row[]) {
            if (!byDay.has(row.day_of_week)) byDay.set(row.day_of_week, [])
            byDay.get(row.day_of_week)!.push(row)
          }
          const hydrated = prev.map((p, i) => {
            const rows = byDay.get(i)
            if (!rows || rows.length === 0) return p
            const workingRows = rows.filter(r => r.is_working).sort((a, b) => a.block_order - b.block_order)
            return {
              ...p,
              is_working: rows.some(r => r.is_working),
              blocks: workingRows.map(r => ({ block_order: r.block_order, start_time: r.start_time, end_time: r.end_time })),
              slot_duration_minutes: rows[0].slot_duration_minutes,
              buffer_minutes: rows[0].buffer_minutes,
            }
          })
          setLastSavedDays(hydrated)
          return hydrated
        })
      }
      setBlocks(bl.blocks ?? [])
      setBookings(bk.bookings ?? [])
    }).finally(() => setLoading(false))
  }, [prefix])

  function toggleDayOpen(dow: number) {
    setHasScheduleChanges(true)
    setDays(prev => prev.map(d => {
      if (d.day_of_week !== dow) return d
      const nowOpen = !d.is_working
      return { ...d, is_working: nowOpen, blocks: nowOpen && d.blocks.length === 0 ? [{ block_order: 0, start_time: "09:00", end_time: "17:00" }] : d.blocks }
    }))
  }

  function updateBlock(dow: number, blockOrder: number, patch: Partial<TimeBlock>) {
    setHasScheduleChanges(true)
    setDays(prev => prev.map(d => d.day_of_week === dow
      ? { ...d, blocks: d.blocks.map(b => b.block_order === blockOrder ? { ...b, ...patch } : b) }
      : d
    ))
  }

  function addBlock(dow: number) {
    setHasScheduleChanges(true)
    setDays(prev => prev.map(d => {
      if (d.day_of_week !== dow || d.blocks.length >= MAX_BLOCKS_PER_DAY) return d
      const last = d.blocks[d.blocks.length - 1]
      return { ...d, blocks: [...d.blocks, { block_order: d.blocks.length, start_time: last?.end_time ?? "09:00", end_time: "17:00" }] }
    }))
  }

  function removeBlockAt(dow: number, blockOrder: number) {
    setHasScheduleChanges(true)
    setDays(prev => prev.map(d => {
      if (d.day_of_week !== dow) return d
      const resequenced = d.blocks.filter(b => b.block_order !== blockOrder).map((b, i) => ({ ...b, block_order: i }))
      return { ...d, blocks: resequenced }
    }))
  }

  function updateOpenDays(patch: Partial<Pick<DayConfig, "slot_duration_minutes" | "buffer_minutes">>) {
    setHasScheduleChanges(true)
    setDays(prev => prev.map(d => d.is_working ? { ...d, ...patch } : d))
  }

  function toggleDayExpanded(dow: number) {
    setExpandedDays(prev => {
      const next = new Set(prev)
      if (next.has(dow)) next.delete(dow)
      else next.add(dow)
      return next
    })
  }

  function startBulkEdit() {
    setExpandedDays(new Set(days.map(d => d.day_of_week)))
  }

  function cancelEdit() {
    if (lastSavedDays) setDays(lastSavedDays)
    setExpandedDays(new Set())
    setHasScheduleChanges(false)
    setShowBookingSettings(false)
  }

  async function handleSave() {
    if (!companyId) return
    setSaving(true)
    setSaveMsg("")
    const rows = days.flatMap(d =>
      d.is_working && d.blocks.length > 0
        ? d.blocks.map(b => ({
            day_of_week: d.day_of_week,
            block_order: b.block_order,
            is_working: true,
            start_time: b.start_time,
            end_time: b.end_time,
            slot_duration_minutes: d.slot_duration_minutes,
            buffer_minutes: d.buffer_minutes,
          }))
        : [{
            day_of_week: d.day_of_week,
            block_order: 0,
            is_working: false,
            start_time: "09:00",
            end_time: "17:00",
            slot_duration_minutes: d.slot_duration_minutes,
            buffer_minutes: d.buffer_minutes,
          }]
    )
    const result = await saveAvailability(companyId, rows)
    setSaving(false)
    if (!result.success) {
      setSaveMsg(result.error ?? "Error saving")
      setTimeout(() => setSaveMsg(""), 3000)
      return
    }
    setLastSavedDays(days)
    setHasScheduleChanges(false)
    setHasSavedData(true)
    setShowBookingSettings(false)
    if (expandedDays.size === 1) {
      const [onlyDay] = Array.from(expandedDays)
      setSavedConfirmDay(onlyDay)
      setTimeout(() => { setSavedConfirmDay(null); setExpandedDays(new Set()) }, 1200)
    } else {
      setExpandedDays(new Set())
      setSaveMsg("Saved!")
      setTimeout(() => setSaveMsg(""), 3000)
    }
  }

  async function handleAddBlock() {
    if (!companyId) return
    setAddingBlock(true)
    let result
    if (blockType === "single" && blockDateVal) {
      result = await blockDate(companyId, blockDateVal, blockLabel || undefined)
    } else if (blockType === "range" && rangeStart && rangeEnd) {
      result = await blockRange(companyId, rangeStart, rangeEnd, blockLabel || undefined)
    } else {
      setAddingBlock(false)
      return
    }
    if (result?.success) {
      const bl = await fetch(`${prefix}/api/schedule/blocks`).then(r => r.json()).catch(() => ({}))
      setBlocks(bl.blocks ?? [])
      setBlockDateVal(""); setRangeStart(""); setRangeEnd(""); setBlockLabel(""); setShowBlockForm(false)
    }
    setAddingBlock(false)
  }

  async function handleRemoveBlock(id: string) {
    await removeBlock(id)
    setBlocks(prev => prev.filter(b => b.id !== id))
  }

  const { confirm: foundConfirm, confirmElement } = useFoundConfirm()

  async function handleCancelBooking(id: string, who: string | null) {
    const ok = await foundConfirm({
      title: "Cancel this booking?",
      message: `${who?.trim() ? `${who.trim()}'s` : "This"} time slot opens back up. Let them know you canceled.`,
      confirmLabel: "Cancel booking",
      cancelLabel: "Keep it",
      destructive: true,
    })
    if (!ok) return
    const result = await cancelBooking(id)
    if (!result?.success) {
      await foundConfirm({ title: "Couldn't cancel", message: "Something went wrong. Please try again.", confirmLabel: "OK" })
      return
    }
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: "cancelled" } : b))
  }

  const upcomingBookings = bookings.filter(b => b.status !== "cancelled" && b.booking_date >= new Date().toISOString().split("T")[0])
  const pastBookings = bookings.filter(b => b.booking_date < new Date().toISOString().split("T")[0] && b.status !== "cancelled")
  const openDays = days.filter(d => d.is_working)
  const closedDays = days.filter(d => !d.is_working)
  const incompleteDays = days.filter(d => d.is_working && d.blocks.length === 0)
  const primaryWorkingDay = openDays[0] ?? defaultDay(1)
  const hoursSummary = closedDays.length === 0
    ? "Open every day"
    : openDays.length === 0
      ? "Closed every day"
      : `Open ${openDays.length} day${openDays.length === 1 ? "" : "s"} · Closed ${closedDays.map(d => DAY_SHORT[d.day_of_week]).join(", ")}`
  const isBulkEdit = expandedDays.size > 1


  const inputStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 10,
    padding: "10px 12px",
    minHeight: 44,
    boxSizing: "border-box",
    color: "white",
    fontSize: 15,
    fontFamily: "inherit",
    outline: "none",
  }

  // Grouped-row card (iOS Settings style): no border, rows separated by hairlines.
  const groupCard: React.CSSProperties = {
    background: "#121614",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
  }
  const rowDivider = "1px solid rgba(255,255,255,0.07)"
  const sectionHeading: React.CSSProperties = {
    margin: "0 0 10px", fontSize: 20, fontWeight: 700, color: "white", lineHeight: 1.25,
  }
  const smallLabel: React.CSSProperties = {
    fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.55)",
  }
  const grayLine: React.CSSProperties = {
    margin: "2px 0 0", fontSize: 14, color: "rgba(255,255,255,0.55)", lineHeight: 1.35,
  }

  const todayIso = new Date().toISOString().split("T")[0]
  const tomorrowDate = new Date()
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)
  const tomorrowIso = tomorrowDate.toISOString().split("T")[0]

  function dayHeading(dateStr: string) {
    if (dateStr === todayIso) return "Today"
    if (dateStr === tomorrowIso) return "Tomorrow"
    return new Date(dateStr + "T12:00:00Z").toLocaleDateString("en-US", {
      weekday: "long", month: "short", day: "numeric", timeZone: "UTC",
    })
  }

  function groupByDay(list: Booking[]) {
    const groups: { date: string; items: Booking[] }[] = []
    for (const b of list) {
      const last = groups[groups.length - 1]
      if (last && last.date === b.booking_date) last.items.push(b)
      else groups.push({ date: b.booking_date, items: [b] })
    }
    return groups
  }

  const sortedUpcoming = [...upcomingBookings].sort((a, b) =>
    a.booking_date === b.booking_date ? a.start_time.localeCompare(b.start_time) : a.booking_date.localeCompare(b.booking_date)
  )
  const sortedPast = [...pastBookings].sort((a, b) =>
    a.booking_date === b.booking_date ? b.start_time.localeCompare(a.start_time) : b.booking_date.localeCompare(a.booking_date)
  )

  function renderBookingRow(b: Booking, index: number, opts: { muted?: boolean; showDate?: boolean; showMenu?: boolean } = {}) {
    const phone = b.customer_phone?.trim() ? formatPhoneDisplay(b.customer_phone) : ""
    const details = [opts.showDate ? formatBookingDate(b.booking_date) : "", b.service_name ?? "", phone].filter(Boolean).join(" · ")
    return (
      <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 8px 12px 16px", minHeight: 64, borderTop: index === 0 ? "none" : rowDivider, opacity: opts.muted ? 0.55 : 1 }}>
        <div style={{ width: 64, flexShrink: 0, fontSize: 15, fontWeight: 700, color: opts.muted ? "rgba(255,255,255,0.7)" : GREEN }}>
          {formatTime12(b.start_time)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.customer_name}</p>
          {details && <p style={{ ...grayLine, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{details}</p>}
        </div>
        {opts.showMenu !== false && (
          <button
            aria-label="Booking options"
            onClick={() => setMenuBooking(b)}
            style={{ width: 44, height: 44, flexShrink: 0, border: "none", background: "transparent", color: "rgba(255,255,255,0.7)", fontSize: 18, fontWeight: 700, letterSpacing: 1, cursor: "pointer", borderRadius: 22 }}
          >
            •••
          </button>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div style={{ padding: "48px 20px", textAlign: "center" }}>
        <div style={{ display: "inline-block", width: 28, height: 28, border: `2px solid ${GREEN}`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
      </div>
    )
  }

  const menuPhoneDigits = menuBooking?.customer_phone?.replace(/\D/g, "") ?? ""

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "0 16px 112px" }}>
      {confirmElement}
      {/* One glass bar (approved Dec 12); tabs lock under it as an iOS segmented control. */}
      <TabPageHeader bleed={16} gutter={16} title="Schedule">
        <div role="tablist" style={{ display: "flex", gap: 2, background: "#161A18", borderRadius: 10, padding: 3 }}>
        {(["calendar", "bookings", "hours"] as const).map(t => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            style={{
              flex: 1, height: 32, padding: 0, borderRadius: 8, border: "none",
              background: tab === t ? "#2A302D" : "transparent",
              color: tab === t ? "white" : "rgba(255,255,255,0.6)",
              fontWeight: tab === t ? 650 : 600, fontSize: 14, cursor: "pointer",
            }}
          >
            {t === "calendar" ? "Calendar" : t === "bookings" ? "Bookings" : "Hours"}
          </button>
        ))}
        </div>
      </TabPageHeader>
      <div style={{ height: 20 }} />

      {/* Calendar */}
      {tab === "calendar" && (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
            <h2 style={{ ...sectionHeading, margin: 0 }}>This week</h2>
            <button onClick={() => setTab("hours")} style={{ minHeight: 44, border: "none", background: "transparent", color: GREEN, padding: "0 4px", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>Edit hours</button>
          </div>
          <div style={{ ...groupCard, padding: "14px 12px" }}>
            <p style={{ margin: "0 4px 12px", fontSize: 15, fontWeight: 600, color: "white" }}>{upcomingBookings.length} upcoming</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
              {Array.from({ length: 7 }, (_, offset) => {
                const d = new Date()
                d.setDate(d.getDate() + offset)
                const iso = d.toISOString().split("T")[0]
                const count = upcomingBookings.filter(b => b.booking_date === iso).length
                const isToday = offset === 0
                return (
                  <div key={iso} style={{ minHeight: 70, borderRadius: 12, padding: "9px 4px", textAlign: "center", background: isToday ? `${GREEN}18` : "rgba(255,255,255,0.04)" }}>
                    <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 600, color: isToday ? GREEN : "rgba(255,255,255,0.55)" }}>{DAY_SHORT[d.getDay()]}</p>
                    <p style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "white" }}>{d.getDate()}</p>
                    {count > 0 && <span style={{ display: "inline-block", marginTop: 6, width: 7, height: 7, borderRadius: "50%", background: GREEN, boxShadow: `0 0 8px ${GREEN}` }} />}
                  </div>
                )
              })}
            </div>
          </div>

          <h2 style={sectionHeading}>Next up</h2>
          {sortedUpcoming.length === 0 ? (
            <div style={{ ...groupCard, padding: "20px 16px" }}>
              <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.7)", lineHeight: 1.45 }}>No bookings yet. When someone books a time, it shows up here.</p>
            </div>
          ) : (
            <div style={groupCard}>
              {sortedUpcoming.slice(0, 4).map((b, i) => renderBookingRow(b, i, { showDate: true }))}
              <button onClick={() => setTab("bookings")} style={{ width: "100%", minHeight: 48, border: "none", borderTop: rowDivider, background: "transparent", color: GREEN, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>See all bookings</button>
            </div>
          )}
        </>
      )}

      {/* Hours */}
      {tab === "hours" && (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
            <h2 style={{ ...sectionHeading, margin: 0 }}>Weekly hours</h2>
            <button onClick={() => expandedDays.size > 0 ? cancelEdit() : startBulkEdit()} style={{ minHeight: 44, border: "none", background: "transparent", color: expandedDays.size > 0 ? "rgba(255,255,255,0.7)" : GREEN, padding: "0 4px", fontSize: 15, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
              {expandedDays.size > 0 ? "Cancel" : "Edit all days"}
            </button>
          </div>
          <div style={groupCard}>
            <div style={{ padding: "14px 16px" }}>
              <p style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600, color: "white" }}>{hoursSummary}</p>
              {!loading && (
                incompleteDays.length > 0 ? (
                  <span style={{ display: "inline-block", fontSize: 13, fontWeight: 600, color: "#FF6B61", background: "rgba(255,59,48,0.14)", borderRadius: 999, padding: "3px 10px" }}>
                    {incompleteDays.map(d => DAY_SHORT[d.day_of_week]).join(", ")} needs a time added
                  </span>
                ) : hasScheduleChanges ? (
                  <span style={{ display: "inline-block", fontSize: 13, fontWeight: 600, color: "#FFB800", background: "rgba(255,184,0,0.14)", borderRadius: 999, padding: "3px 10px" }}>
                    Unsaved changes
                  </span>
                ) : hasSavedData ? (
                  <span style={{ display: "inline-block", fontSize: 13, fontWeight: 600, color: GREEN, background: `${GREEN}14`, borderRadius: 999, padding: "3px 10px" }}>
                    Live on your site
                  </span>
                ) : (
                  <span style={{ display: "inline-block", fontSize: 13, fontWeight: 600, color: "#FF6B61", background: "rgba(255,59,48,0.14)", borderRadius: 999, padding: "3px 10px" }}>
                    Not saved yet — tap a day to set your hours
                  </span>
                )
              )}
            </div>

            {days.map(day => {
              const isExpanded = expandedDays.has(day.day_of_week)
              const justSaved = savedConfirmDay === day.day_of_week
              return (
              <div key={day.day_of_week} style={{ padding: "0 16px", borderTop: rowDivider }}>
                <button
                  onClick={() => toggleDayExpanded(day.day_of_week)}
                  style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 56, border: "none", background: "transparent", padding: "10px 0", cursor: "pointer", textAlign: "left" }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: day.is_working ? "white" : "rgba(255,255,255,0.6)" }}>
                      {DAY_NAMES[day.day_of_week]}
                    </p>
                    {!isExpanded && (
                      <p style={{ ...grayLine, color: day.is_working ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.35)" }}>
                        {day.is_working && day.blocks.length > 0
                          ? day.blocks.map(b => `${formatTime12(b.start_time)} - ${formatTime12(b.end_time)}`).join(", ")
                          : "Closed"}
                      </p>
                    )}
                  </div>
                  {justSaved ? (
                    <span style={{ fontSize: 14, fontWeight: 600, color: GREEN }}>Saved ✓</span>
                  ) : !isExpanded ? (
                    <span style={{ fontSize: 14, color: day.is_working ? GREEN : "rgba(255,255,255,0.35)" }}>
                      {day.is_working ? "Open" : "Closed"}
                    </span>
                  ) : (
                    <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 18, lineHeight: 1 }}>−</span>
                  )}
                </button>

                {isExpanded && !justSaved && (
                  <div style={{ paddingBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: day.is_working ? 10 : 0 }}>
                      <button
                        onClick={() => toggleDayOpen(day.day_of_week)}
                        aria-label={day.is_working ? `Close ${DAY_NAMES[day.day_of_week]}` : `Open ${DAY_NAMES[day.day_of_week]}`}
                        style={{ height: 44, padding: 0, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", flexShrink: 0 }}
                      >
                        <span style={{
                          display: "block", width: 46, height: 28, borderRadius: 999,
                          background: day.is_working ? GREEN : "rgba(255,255,255,0.14)",
                          position: "relative", transition: "background 0.2s",
                        }}>
                          <span style={{
                            position: "absolute", top: 3, left: day.is_working ? 21 : 3,
                            width: 22, height: 22, borderRadius: "50%", background: "white",
                            transition: "left 0.2s",
                          }} />
                        </span>
                      </button>
                      <span style={{ fontSize: 15, color: "rgba(255,255,255,0.7)" }}>{day.is_working ? "Open" : "Closed"}</span>
                    </div>

                    {day.is_working && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {day.blocks.map(block => (
                          <div key={block.block_order} style={{ display: "flex", alignItems: "flex-end", gap: 8, padding: 10, borderRadius: 12, background: "rgba(255,255,255,0.04)" }}>
                            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, ...smallLabel }}>
                              Opens
                              <input type="time" value={block.start_time} onChange={e => updateBlock(day.day_of_week, block.block_order, { start_time: e.target.value })} style={inputStyle} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, ...smallLabel }}>
                              Closes
                              <input type="time" value={block.end_time} onChange={e => updateBlock(day.day_of_week, block.block_order, { end_time: e.target.value })} style={inputStyle} />
                            </label>
                            {day.blocks.length > 1 && (
                              <button aria-label="Remove time block" onClick={() => removeBlockAt(day.day_of_week, block.block_order)} style={{ width: 44, height: 44, borderRadius: "50%", border: "none", background: "rgba(255,59,48,0.14)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FF3B30" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                              </button>
                            )}
                          </div>
                        ))}
                        {day.blocks.length < MAX_BLOCKS_PER_DAY && (
                          <button onClick={() => addBlock(day.day_of_week)} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 44, border: "none", background: "transparent", color: GREEN, fontSize: 15, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            Add time block
                          </button>
                        )}
                      </div>
                    )}

                    {!isBulkEdit && (
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        style={{
                          width: "100%", marginTop: 12, minHeight: 48, borderRadius: 12, border: "none",
                          background: saving ? "rgba(255,255,255,0.1)" : GREEN,
                          color: saving ? "rgba(255,255,255,0.6)" : "#000",
                          fontWeight: 700, fontSize: 15, cursor: saving ? "default" : "pointer",
                        }}
                      >
                        {saving ? "Saving..." : `Save ${DAY_NAMES[day.day_of_week]}`}
                      </button>
                    )}
                  </div>
                )}
              </div>
              )
            })}
          </div>

          <h2 style={sectionHeading}>Booking settings</h2>
          <div style={groupCard}>
            <button onClick={() => setShowBookingSettings(v => !v)} style={{ width: "100%", minHeight: 56, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, border: "none", background: "transparent", padding: "12px 16px", color: "inherit", cursor: "pointer", textAlign: "left" }}>
              <p style={{ margin: 0, fontSize: 15, color: "white", lineHeight: 1.4 }}>{DURATION_OPTIONS.find(o => o.value === primaryWorkingDay.slot_duration_minutes)?.label ?? `${primaryWorkingDay.slot_duration_minutes} min`} appointments, {BUFFER_OPTIONS.find(o => o.value === primaryWorkingDay.buffer_minutes)?.label.toLowerCase() ?? `${primaryWorkingDay.buffer_minutes} min`} between bookings</p>
              <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 22, lineHeight: 1 }}>{showBookingSettings ? "−" : "+"}</span>
            </button>

            {showBookingSettings && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, padding: "12px 16px 16px", borderTop: rowDivider }}>
                <label style={{ display: "flex", flexDirection: "column", gap: 6, ...smallLabel }}>
                  Appointment length
                  <select value={primaryWorkingDay.slot_duration_minutes} onChange={e => updateOpenDays({ slot_duration_minutes: Number(e.target.value) })} style={{ ...inputStyle, cursor: "pointer" }}>
                    {DURATION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: 6, ...smallLabel }}>
                  Time between
                  <select value={primaryWorkingDay.buffer_minutes} onChange={e => updateOpenDays({ buffer_minutes: Number(e.target.value) })} style={{ ...inputStyle, cursor: "pointer" }}>
                    {BUFFER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
              </div>
            )}
          </div>

          {isBulkEdit && (
            <div style={{ position: "sticky", bottom: 88, zIndex: 15, marginBottom: 24 }}>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  width: "100%", minHeight: 52, borderRadius: 14, border: "none",
                  background: saving ? "rgba(255,255,255,0.1)" : GREEN,
                  color: saving ? "rgba(255,255,255,0.6)" : "#000",
                  fontWeight: 700, fontSize: 16, cursor: saving ? "default" : "pointer",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
                }}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
              {saveMsg && (
                <p style={{ textAlign: "center", margin: "8px 0 0", fontSize: 14, color: saveMsg === "Saved!" ? GREEN : "#FF3B30", background: "#0d100e", borderRadius: 8, padding: "4px 0" }}>
                  {saveMsg}
                </p>
              )}
            </div>
          )}
          {!isBulkEdit && saveMsg && (
            <p style={{ textAlign: "center", margin: "-12px 0 20px", fontSize: 14, color: saveMsg === "Saved!" ? GREEN : "#FF3B30" }}>
              {saveMsg}
            </p>
          )}
        </>
      )}
      {/* Time off */}
      {tab === "hours" && (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
            <h2 style={{ ...sectionHeading, margin: 0 }}>Time off</h2>
            {!showBlockForm && (
              <button onClick={() => setShowBlockForm(true)} style={{ minHeight: 44, border: "none", background: "transparent", color: GREEN, padding: "0 4px", fontSize: 15, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Block time off
              </button>
            )}
          </div>

          {showBlockForm && (
            <div style={{ ...groupCard, padding: 16 }}>
              {/* Type selector */}
              <div style={{ display: "flex", gap: 2, marginBottom: 16, background: "#161A18", borderRadius: 10, padding: 3 }}>
                {(["single", "range"] as const).map(t => (
                  <button key={t} onClick={() => setBlockType(t)} style={{
                    flex: 1, height: 38, borderRadius: 8, border: "none",
                    background: blockType === t ? "#2A302D" : "transparent",
                    color: blockType === t ? "white" : "rgba(255,255,255,0.6)",
                    fontWeight: blockType === t ? 650 : 600, fontSize: 14, cursor: "pointer",
                  }}>
                    {t === "single" ? "Single day" : "Date range"}
                  </button>
                ))}
              </div>

              {blockType === "single" ? (
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", ...smallLabel, marginBottom: 6 }}>Date</label>
                  <input type="date" value={blockDateVal} onChange={e => setBlockDateVal(e.target.value)} style={{ ...inputStyle, width: "100%" }} />
                </div>
              ) : (
                <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: "block", ...smallLabel, marginBottom: 6 }}>From</label>
                    <input type="date" value={rangeStart} onChange={e => setRangeStart(e.target.value)} style={{ ...inputStyle, width: "100%" }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: "block", ...smallLabel, marginBottom: 6 }}>To</label>
                    <input type="date" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} style={{ ...inputStyle, width: "100%" }} />
                  </div>
                </div>
              )}

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", ...smallLabel, marginBottom: 6 }}>Label (optional)</label>
                <input type="text" value={blockLabel} onChange={e => setBlockLabel(e.target.value)} placeholder="e.g. Vacation, holiday" style={{ ...inputStyle, width: "100%" }} />
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setShowBlockForm(false)} style={{ flex: 1, minHeight: 48, borderRadius: 12, border: "none", background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.75)", fontWeight: 600, fontSize: 15, cursor: "pointer" }}>Cancel</button>
                <button onClick={handleAddBlock} disabled={addingBlock} style={{ flex: 2, minHeight: 48, borderRadius: 12, border: "none", background: GREEN, color: "#000", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>{addingBlock ? "Saving..." : "Block these days"}</button>
              </div>
            </div>
          )}

          {blocks.length === 0 ? (
            !showBlockForm && (
              <div style={{ ...groupCard, padding: "16px" }}>
                <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.6)" }}>No days blocked off.</p>
              </div>
            )
          ) : (
            <div style={groupCard}>
              {blocks.map((b, i) => (
                <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 8px 10px 16px", minHeight: 60, borderTop: i === 0 ? "none" : rowDivider }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "white" }}>
                      {b.block_date
                        ? formatBookingDate(b.block_date)
                        : `${b.range_start ? formatBookingDate(b.range_start) : ""} - ${b.range_end ? formatBookingDate(b.range_end) : ""}`}
                    </p>
                    {b.label && <p style={grayLine}>{b.label}</p>}
                  </div>
                  <button aria-label="Remove blocked time" onClick={() => handleRemoveBlock(b.id)} style={{ width: 44, height: 44, borderRadius: "50%", border: "none", background: "rgba(255,59,48,0.14)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FF3B30" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* BOOKINGS TAB */}
      {tab === "bookings" && (
        <>
          {sortedUpcoming.length === 0 && sortedPast.length === 0 && (
            <div style={{ ...groupCard, padding: "20px 16px" }}>
              <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.7)", lineHeight: 1.45 }}>No bookings yet. When a customer books a time, it shows up here.</p>
            </div>
          )}

          {sortedUpcoming.length === 0 && sortedPast.length > 0 && (
            <div style={{ ...groupCard, padding: "16px" }}>
              <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.7)" }}>Nothing coming up right now.</p>
            </div>
          )}

          {groupByDay(sortedUpcoming).map(group => (
            <section key={group.date}>
              <h2 style={sectionHeading}>{dayHeading(group.date)}</h2>
              <div style={groupCard}>
                {group.items.map((b, i) => renderBookingRow(b, i))}
              </div>
            </section>
          ))}

          {sortedPast.length > 0 && (
            <section>
              <h2 style={{ ...sectionHeading, color: "rgba(255,255,255,0.7)" }}>Past</h2>
              <div style={groupCard}>
                {sortedPast.slice(0, 10).map((b, i) => renderBookingRow(b, i, { muted: true, showDate: true, showMenu: false }))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Booking options menu */}
      {menuBooking && (
        <div
          onClick={() => setMenuBooking(null)}
          style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div
            role="menu"
            onClick={e => e.stopPropagation()}
            style={{ width: "100%", maxWidth: 320, background: "#1A1F1C", borderRadius: 16, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}
          >
            <div style={{ padding: "14px 16px", borderBottom: rowDivider }}>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "white" }}>{menuBooking.customer_name}</p>
              <p style={grayLine}>{dayHeading(menuBooking.booking_date)} at {formatTime12(menuBooking.start_time)}</p>
            </div>
            {menuPhoneDigits && (
              <>
                <a role="menuitem" href={`tel:${menuPhoneDigits}`} onClick={() => setMenuBooking(null)} style={{ display: "flex", alignItems: "center", minHeight: 50, padding: "0 16px", color: "white", fontSize: 16, textDecoration: "none", borderBottom: rowDivider }}>Call</a>
                <a role="menuitem" href={`sms:${menuPhoneDigits}`} onClick={() => setMenuBooking(null)} style={{ display: "flex", alignItems: "center", minHeight: 50, padding: "0 16px", color: "white", fontSize: 16, textDecoration: "none", borderBottom: rowDivider }}>Text</a>
              </>
            )}
            <button
              role="menuitem"
              onClick={() => { const b = menuBooking; setMenuBooking(null); handleCancelBooking(b.id, b.customer_name ?? null) }}
              style={{ display: "flex", alignItems: "center", width: "100%", minHeight: 50, padding: "0 16px", border: "none", borderBottom: rowDivider, background: "transparent", color: "#FF6B61", fontSize: 16, cursor: "pointer", textAlign: "left" }}
            >
              Cancel booking
            </button>
            <button
              onClick={() => setMenuBooking(null)}
              style={{ width: "100%", minHeight: 50, border: "none", background: "transparent", color: "rgba(255,255,255,0.7)", fontSize: 16, fontWeight: 600, cursor: "pointer" }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
