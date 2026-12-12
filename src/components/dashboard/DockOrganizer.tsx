"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type Modifier,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GREEN } from "@/lib/dashboard/typography"
import type { DashboardTool } from "@/lib/dashboard/toolPolicy"
import { DashboardToolIcon } from "@/components/dashboard/DashboardToolIcon"
import { InnerPageBar } from "@/components/dashboard/InnerPageBar"
import { useDockTabs, type DockTabsInput } from "@/components/dashboard/useDockTabs"
import { tapLight, tapMedium, tickSelection } from "@/lib/nativeHaptics"

// Organize Dock (approved Dec 12 mockup): its own page with a back arrow, a
// live preview of the dock, and one list split into "In your dock" and
// "Other pages". Drag the grip to rearrange or to pull a page up into the
// dock; tap + to add; swipe a dock row left to remove. Changes save at once.

const MAX_MIDDLE = 3
const DIVIDER_ID = "__other_pages__"
const DIVIDER_LINE = "1px solid rgba(255,255,255,0.08)"
const REMOVE_WIDTH = 96

const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 })

function dockName(tool: DashboardTool) {
  return tool.shortLabel ?? tool.label
}

function GripIcon({ strong }: { strong?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={strong ? "#fff" : "rgba(255,255,255,0.45)"} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <line x1="5" y1="8" x2="19" y2="8" />
      <line x1="5" y1="12" x2="19" y2="12" />
      <line x1="5" y1="16" x2="19" y2="16" />
    </svg>
  )
}

// A quick green flash with a tiny pop on the preview slot that just changed,
// fading back over about a second. Reduce Motion keeps the color, drops the pop.
const FLASH_CSS = `
@keyframes dockSlotFlash {
  0% { color: ${GREEN}; transform: scale(1); }
  18% { color: ${GREEN}; transform: scale(1.14); }
  40% { color: ${GREEN}; transform: scale(1); }
  100% { color: #fff; transform: scale(1); }
}
.dock-slot-flash { animation: dockSlotFlash 1.1s ease-out both; }
@media (prefers-reduced-motion: reduce) {
  @keyframes dockSlotFlash {
    0%, 40% { color: ${GREEN}; }
    100% { color: #fff; }
  }
}
`

function DockPreview({ tools, flash }: { tools: DashboardTool[]; flash: { id: string; n: number } | null }) {
  return (
    <div aria-label="Your dock" style={{ borderRadius: 22, background: "#121514", border: "1px solid rgba(255,255,255,0.08)", padding: "14px 6px 12px", display: "grid", gridTemplateColumns: `repeat(${tools.length}, minmax(0, 1fr))` }}>
      <style>{FLASH_CSS}</style>
      {tools.map(tool => {
        const fixed = tool.id === "home" || tool.id === "more"
        const flashing = !fixed && flash?.id === tool.id
        const tone = fixed ? "rgba(255,255,255,0.4)" : "#fff"
        return (
          <div
            // Changing the key restarts the animation on every new change.
            key={flashing ? `${tool.id}-${flash!.n}` : tool.id}
            className={flashing ? "dock-slot-flash" : undefined}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, minWidth: 0, padding: "0 3px", color: tone }}
          >
            <DashboardToolIcon tool={tool} active={false} color="currentColor" weight={1.8} size={20} />
            <span style={{ maxWidth: "100%", fontSize: 9, fontWeight: 800, letterSpacing: "0.03em", textTransform: "uppercase", color: "currentColor", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {dockName(tool)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// Which preview slot to flash after a change: the tab that was moved or added,
// or, when a tab left the dock, the tab that slid into its place.
function slotToFlash(prevDock: string[], nextDock: string[], movedId: string | null): string | null {
  if (movedId && nextDock.includes(movedId)) return movedId
  const added = nextDock.find(id => !prevDock.includes(id))
  if (added) return added
  const gone = prevDock.findIndex(id => !nextDock.includes(id))
  if (gone >= 0) return nextDock[gone] ?? null
  return null
}

function SectionHeader({ title, caption, top }: { title: string; caption?: string; top: number }) {
  return (
    <div style={{ padding: `${top}px 20px 6px` }}>
      <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", color: "white" }}>{title}</h2>
      {caption && <p style={{ margin: "2px 0 0", fontSize: 13, color: "rgba(255,255,255,0.5)" }}>{caption}</p>}
    </div>
  )
}

function DividerItem({ dockFull }: { dockFull: boolean }) {
  const { setNodeRef, transform, transition } = useSortable({ id: DIVIDER_ID, disabled: true })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <SectionHeader top={22} title="Other pages" caption={dockFull ? "Your dock is full. Adding one swaps out the last tab." : "Tap + or drag a page up to add it."} />
    </div>
  )
}

function PageRow({
  tool,
  inDock,
  isLastInSection,
  swipeOpen,
  onSwipeOpenChange,
  onAdd,
  onRemove,
}: {
  tool: DashboardTool
  inDock: boolean
  isLastInSection: boolean
  swipeOpen: boolean
  onSwipeOpenChange: (open: boolean) => void
  onAdd: () => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: tool.id })

  // Swipe left to remove (dock rows only). Vertical moves stay page scroll.
  const [dragX, setDragX] = useState<number | null>(null)
  const start = useRef<{ x: number; y: number; axis: "x" | "y" | null; base: number } | null>(null)

  function onPointerDown(e: React.PointerEvent) {
    if (!inDock || e.button !== 0) return
    start.current = { x: e.clientX, y: e.clientY, axis: null, base: swipeOpen ? -REMOVE_WIDTH : 0 }
  }
  function onPointerMove(e: React.PointerEvent) {
    const s = start.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!s.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y"
      if (s.axis === "x") (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    }
    if (s.axis !== "x") return
    setDragX(Math.max(-REMOVE_WIDTH - 24, Math.min(0, s.base + dx)))
  }
  function onPointerEnd() {
    const s = start.current
    start.current = null
    if (!s || s.axis !== "x" || dragX === null) { setDragX(null); return }
    onSwipeOpenChange(dragX < -REMOVE_WIDTH / 2)
    setDragX(null)
  }

  const offset = dragX ?? (inDock && swipeOpen ? -REMOVE_WIDTH : 0)
  const hint = inDock && tool.shortLabel && tool.shortLabel !== tool.label ? `Shows as “${tool.shortLabel}” in your dock` : null

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        position: "relative",
        zIndex: isDragging ? 10 : undefined,
      }}
    >
      {inDock && offset < 0 && !isDragging && (
        <button
          type="button"
          onClick={onRemove}
          tabIndex={swipeOpen ? 0 : -1}
          aria-hidden={!swipeOpen}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: REMOVE_WIDTH, border: "none", background: "#E5484D", color: "#fff", fontFamily: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" }}
        >
          Remove
        </button>
      )}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 14,
          minHeight: hint ? 62 : 54,
          paddingLeft: 20,
          background: isDragging ? "#1B1F1D" : "#080A09",
          borderRadius: isDragging ? 14 : 0,
          boxShadow: isDragging ? "0 14px 34px rgba(0,0,0,0.6), 0 0 0 1px rgba(50,208,116,0.45)" : "none",
          transform: `translateX(${offset}px)${isDragging ? " scale(1.02)" : ""}`,
          transition: dragX === null ? "transform 0.22s ease, box-shadow 0.15s ease" : "none",
          touchAction: inDock ? "pan-y" : undefined,
          userSelect: "none",
        }}
      >
        {inDock ? (
          <span style={{ width: 24, height: 24, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <DashboardToolIcon tool={tool} active={false} color={isDragging ? GREEN : "rgba(255,255,255,0.85)"} weight={1.8} size={22} />
          </span>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add ${tool.label} to your dock`}
            style={{ width: 28, height: 28, borderRadius: 14, border: "none", background: "rgba(50,208,116,0.16)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, cursor: "pointer", padding: 0 }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          </button>
        )}
        <span style={{ flex: 1, minWidth: 0, alignSelf: "stretch", display: "flex", alignItems: "center", gap: 8, paddingRight: 8, borderBottom: isLastInSection || isDragging ? "none" : DIVIDER_LINE }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 17, fontWeight: isDragging ? 600 : 500, color: inDock ? "white" : "rgba(255,255,255,0.92)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tool.label}</span>
            {hint && <span style={{ display: "block", marginTop: 2, fontSize: 13, color: "rgba(255,255,255,0.5)" }}>{hint}</span>}
          </span>
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Drag to move ${tool.label}`}
            onPointerDown={(e) => { e.stopPropagation(); listeners?.onPointerDown?.(e) }}
            style={{ width: 44, height: 44, border: "none", background: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: isDragging ? "grabbing" : "grab", touchAction: "none", padding: 0, flexShrink: 0 }}
          >
            <GripIcon strong={isDragging} />
          </button>
        </span>
      </div>
    </div>
  )
}

export default function DockOrganizer(props: DockTabsInput) {
  const router = useRouter()
  const pathname = usePathname()
  const prefix = pathname.startsWith("/dashboard") ? "/dashboard" : ""
  const { allPages, middleIds, saveMiddle } = useDockTabs(props)
  const byId = useMemo(() => new Map(allPages.map(p => [p.id, p])), [allPages])

  const candidates = useMemo(() => allPages.filter(p => p.id !== "home" && p.id !== "more").map(p => p.id), [allPages])
  const [order, setOrder] = useState<string[]>([])
  const [openSwipe, setOpenSwipe] = useState<string | null>(null)
  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null)

  // Rebuild the working list whenever the saved dock changes.
  const middleKey = middleIds.join("|")
  useEffect(() => {
    setOrder(prev => {
      const prevOthers = prev.slice(prev.indexOf(DIVIDER_ID) + 1).filter(id => candidates.includes(id) && !middleIds.includes(id))
      const others = [...prevOthers, ...candidates.filter(id => !middleIds.includes(id) && !prevOthers.includes(id))]
      return [...middleIds, DIVIDER_ID, ...others]
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [middleKey, candidates])

  // Back should feel instant (Shawn, Dec 12). Saving the dock is already
  // instant (it lives on the phone), but push("/more") asked the server to
  // rebuild More from scratch. Going back in history reuses the More page
  // the app already has; push stays as the fallback for direct visits.
  useEffect(() => { router.prefetch(`${prefix}/more`) }, [router, prefix])
  function goBack() {
    const cameFromApp = typeof window !== "undefined"
      && window.history.length > 1
      && (!document.referrer || new URL(document.referrer).origin === window.location.origin)
    if (cameFromApp) router.back()
    else router.push(`${prefix}/more`)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function commit(next: string[], movedId: string | null = null) {
    const prevDock = order.slice(0, order.indexOf(DIVIDER_ID))
    const split = next.indexOf(DIVIDER_ID)
    let dock = next.slice(0, split)
    let others = next.slice(split + 1)
    if (dock.length > MAX_MIDDLE) {
      // Dock is full: the last tab swaps out to the top of Other pages.
      others = [...dock.slice(MAX_MIDDLE), ...others]
      dock = dock.slice(0, MAX_MIDDLE)
    }
    setOrder([...dock, DIVIDER_ID, ...others])
    saveMiddle(dock)
    const target = slotToFlash(prevDock, dock, movedId)
    if (target) setFlash(f => ({ id: target, n: (f?.n ?? 0) + 1 }))
  }

  // Vibration (in the iPhone app only): a light tap on pick-up, a tick as the
  // row passes each spot, a firmer tap when it drops into a new place.
  const lastOverRef = useRef<string | null>(null)
  function onDragStart(event: { active: { id: string | number } }) {
    setOpenSwipe(null)
    lastOverRef.current = String(event.active.id)
    tapLight()
  }
  function onDragOver(event: DragOverEvent) {
    const overId = event.over ? String(event.over.id) : null
    if (overId && overId !== lastOverRef.current) tickSelection()
    lastOverRef.current = overId
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    lastOverRef.current = null
    if (!over || active.id === over.id) return
    tapMedium()
    const from = order.indexOf(String(active.id))
    const to = order.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    commit(arrayMove(order, from, to), String(active.id))
  }

  function add(id: string) {
    tapLight()
    const split = order.indexOf(DIVIDER_ID)
    let dock = order.slice(0, split)
    let others = order.slice(split + 1).filter(o => o !== id)
    if (dock.length >= MAX_MIDDLE) {
      // Dock is full: the last tab swaps out to make room for the new one.
      others = [...dock.slice(MAX_MIDDLE - 1), ...others]
      dock = dock.slice(0, MAX_MIDDLE - 1)
    }
    commit([...dock, id, DIVIDER_ID, ...others], id)
  }

  function remove(id: string) {
    tapLight()
    setOpenSwipe(null)
    const split = order.indexOf(DIVIDER_ID)
    const dock = order.slice(0, split).filter(o => o !== id)
    const others = order.slice(split + 1)
    commit([...dock, DIVIDER_ID, id, ...others])
  }

  const split = order.indexOf(DIVIDER_ID)
  const dockFull = split >= MAX_MIDDLE
  const previewTools = [byId.get("home"), ...middleIds.map(id => byId.get(id)), byId.get("more")].filter(Boolean) as DashboardTool[]

  return (
    <main style={{ padding: "0 0 60px", minHeight: "100%" }} onClick={() => { if (openSwipe) setOpenSwipe(null) }}>
      <InnerPageBar title="Organize Dock" onBack={goBack} />

      {/* The preview dock stays pinned under the top bar (glass) while you
          scroll, so you can always see the change land. Only the dock pins;
          the instructions scroll away. */}
      <div className="found-subbar found-glass" style={{ padding: "10px 20px 10px" }}>
        <DockPreview tools={previewTools} flash={flash} />
      </div>
      <div style={{ padding: "0 20px" }}>
        <p style={{ margin: "12px 4px 0", fontSize: 14, lineHeight: 1.45, color: "rgba(255,255,255,0.6)" }}>
          Hold the grip and drag to rearrange your dock. Tap <span style={{ color: GREEN, fontWeight: 700 }}>+</span> or drag a page up to add it. Swipe left to remove.
        </p>
      </div>

      <SectionHeader top={26} title="In your dock" caption="Home and More always stay." />

      {split === 0 && (
        <p style={{ margin: "4px 20px 0", fontSize: 14, color: "rgba(255,255,255,0.5)" }}>No tabs between Home and More yet. Add up to three below.</p>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[verticalOnly]} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          {order.map((id, index) => {
            if (id === DIVIDER_ID) return <DividerItem key={id} dockFull={dockFull} />
            const tool = byId.get(id)
            if (!tool) return null
            const inDock = index < split
            const nextId = order[index + 1]
            return (
              <div key={id} onClick={(e) => e.stopPropagation()}>
                <PageRow
                  tool={tool}
                  inDock={inDock}
                  isLastInSection={nextId === undefined || nextId === DIVIDER_ID}
                  swipeOpen={openSwipe === id}
                  onSwipeOpenChange={(open) => setOpenSwipe(open ? id : null)}
                  onAdd={() => add(id)}
                  onRemove={() => remove(id)}
                />
              </div>
            )
          })}
        </SortableContext>
      </DndContext>
    </main>
  )
}
