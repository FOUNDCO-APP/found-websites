// Bold FOUND wordmark (Dec 17, 2026): the F is built from blocks, and its
// middle block is Signal Green, the "found" piece. The mask image is every
// letter except that block; the block is drawn on top in green.
// In the 2989 x 617 image the block is at (190, 249), 240 x 150, 25px corners.
const WORDMARK_ASPECT_RATIO = 2989 / 617
const WORDMARK_MASK_URL = "/brand/found-wordmark-bold.png"
const DOT_LEFT = 190 / 2989
const DOT_TOP = 249 / 617
const DOT_WIDTH = 240 / 617
const DOT_HEIGHT = 150 / 617
const DOT_RADIUS = 25 / 617

export default function FoundWordmark({
  height = 24,
  width,
  color = "currentColor",
  dot = true,
  className,
  style,
}: {
  height?: number
  width?: number
  color?: string
  /** Green "found" block in the middle of the F. On by default. */
  dot?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  // The bold wordmark carries more weight than the old thin one, so it draws
  // at 80% of the height callers ask for (Jony, Dec 17). Spacing is unchanged.
  const h = Math.round(height * 0.8)
  const computedWidth = width ?? Math.round(h * WORDMARK_ASPECT_RATIO)
  const dotWidth = h * DOT_WIDTH
  const dotHeight = h * DOT_HEIGHT
  return (
    <span
      className={className}
      aria-label="Found"
      role="img"
      style={{
        display: "block",
        position: "relative",
        width: computedWidth,
        height: h,
        marginBlock: (height - h) / 2,
        color,
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "currentColor",
          maskImage: `url(${WORDMARK_MASK_URL})`,
          maskRepeat: "no-repeat",
          maskPosition: "center",
          maskSize: "contain",
          WebkitMaskImage: `url(${WORDMARK_MASK_URL})`,
          WebkitMaskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          WebkitMaskSize: "contain",
        }}
      />
      {dot && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: `${DOT_LEFT * 100}%`,
            top: `${DOT_TOP * 100}%`,
            width: dotWidth,
            height: dotHeight,
            borderRadius: h * DOT_RADIUS,
            backgroundColor: "#32D074",
          }}
        />
      )}
    </span>
  )
}
