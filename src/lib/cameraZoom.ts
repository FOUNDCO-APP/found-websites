export type CameraZoomLevel = 0.5 | 1 | 2 | 4 | 8
export const CAMERA_ZOOM_LEVELS: readonly CameraZoomLevel[] = [0.5, 1, 2, 4, 8]

type ZoomTrack = {
  getCapabilities?: () => unknown
  getSettings?: () => unknown
}
type ZoomRange = { min: number; max: number; step: number }
function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
}

/** Unknown or malformed capability metadata cannot establish hardware support. */
export function readZoomRange(track: ZoomTrack | null | undefined): ZoomRange | null {
  try {
    const capabilities = track?.getCapabilities?.() as { zoom?: Partial<ZoomRange> } | undefined
    const zoom = capabilities?.zoom
    if (!zoom || !positive(zoom.min) || !positive(zoom.max) || !positive(zoom.step) || zoom.max < zoom.min) return null
    return { min: zoom.min, max: zoom.max, step: zoom.step }
  } catch { return null }
}

export function supportsHardwareZoom(track: ZoomTrack | null | undefined, level: CameraZoomLevel): boolean {
  const range = readZoomRange(track)
  if (!range || !positive(level) || level < range.min || level > range.max) return false
  const steps = (level - range.min) / range.step
  return Number.isFinite(steps) && Math.abs(steps - Math.round(steps)) <= 1e-7
}

/** Settings readback is independent of capability support or requested state.
 * Allow at most one percent rounding; never infer an ultrawide lens or crop.
 */
export function appliedZoomMatches(track: ZoomTrack | null | undefined, level: CameraZoomLevel): boolean {
  const actual = readActualZoom(track)
  return positive(level) && actual !== null && Math.abs(actual - level) <= level * 0.01
}

export function readActualZoom(track: ZoomTrack | null | undefined): number | null {
  try {
    const settings = track?.getSettings?.() as { zoom?: unknown } | undefined
    return positive(settings?.zoom) ? settings.zoom : null
  } catch { return null }
}

/** Missing settings before hardware intervention preserve the default baseline
 * convention, not a verified 1x readback. After intervention, unknown zoom must
 * remain hardware-active so callers cannot compound it with a digital crop.
 */
export function readZoomState(track: ZoomTrack | null | undefined, previousHardware = false): {
  level: CameraZoomLevel | null; hardware: boolean; uncertain: boolean
} {
  const actual = readActualZoom(track)
  if (actual === null) return previousHardware
    ? { level: null, hardware: true, uncertain: true }
    : { level: 1, hardware: false, uncertain: false }
  const level = CAMERA_ZOOM_LEVELS.find(candidate => Math.abs(actual - candidate) <= candidate * 0.01)
  return level === undefined
    ? { level: null, hardware: true, uncertain: true }
    : { level, hardware: level !== 1, uncertain: false }
}
