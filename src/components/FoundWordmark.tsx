const WORDMARK_ASPECT_RATIO = 3848 / 632
const WORDMARK_MASK_URL = "/brand/found-wordmark-black.png"

// A small Signal Green O sits in the centre of the O: the same rounded shape
// as the letter, scaled down. In the 3848 x 632 wordmark image the O centre
// is (1037, 308.5); the mini O is 128 x 111 with 28px corners.
const DOT_CENTER_X = 1037 / 3848
const DOT_CENTER_Y = 308.5 / 632
const DOT_WIDTH = 128 / 632
const DOT_HEIGHT = 111 / 632
const DOT_RADIUS = 28 / 632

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
  /** Green "found it" mini O inside the O. On by default. */
  dot?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const computedWidth = width ?? Math.round(height * WORDMARK_ASPECT_RATIO)
  const dotWidth = height * DOT_WIDTH
  const dotHeight = height * DOT_HEIGHT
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
            left: `calc(${DOT_CENTER_X * 100}% - ${dotWidth / 2}px)`,
            top: `calc(${DOT_CENTER_Y * 100}% - ${dotHeight / 2}px)`,
            width: dotWidth,
            height: dotHeight,
            borderRadius: height * DOT_RADIUS,
            backgroundColor: "#32D074",
          }}
        />
      )}
    </span>
  )
}
