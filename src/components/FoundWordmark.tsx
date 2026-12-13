const WORDMARK_ASPECT_RATIO = 3848 / 632
const WORDMARK_MASK_URL = "/brand/found-wordmark-black.png"

// The Signal Green dot sits in the centre of the O. In the 3848 x 632
// wordmark image the O centre is (1037, 308.5) and the dot is 124 across.
const DOT_CENTER_X = 1037 / 3848
const DOT_CENTER_Y = 308.5 / 632
const DOT_SIZE = 124 / 632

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
  /** Green "found it" dot in the O. On by default. */
  dot?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const computedWidth = width ?? Math.round(height * WORDMARK_ASPECT_RATIO)
  const dotSize = height * DOT_SIZE
  return (
    <span
      className={className}
      aria-label="Found"
      role="img"
      style={{
        display: "block",
        position: "relative",
        width: computedWidth,
        height,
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
            left: `calc(${DOT_CENTER_X * 100}% - ${dotSize / 2}px)`,
            top: `calc(${DOT_CENTER_Y * 100}% - ${dotSize / 2}px)`,
            width: dotSize,
            height: dotSize,
            borderRadius: "50%",
            backgroundColor: "#32D074",
          }}
        />
      )}
    </span>
  )
}
