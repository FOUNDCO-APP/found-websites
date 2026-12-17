const WORDMARK_WIDTH = 3254
const WORDMARK_HEIGHT = 617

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
  /** Green block in the middle of the F. On by default. */
  dot?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  // Keep the optical height used by the existing web layouts.
  const h = Math.round(height * 0.8)
  const w = width ?? Math.round((h * WORDMARK_WIDTH) / WORDMARK_HEIGHT)

  // Keep the paths in sync with the standalone vectors in public/brand.
  return (
    <svg
      className={className}
      aria-label="Found"
      role="img"
      viewBox={`0 0 ${WORDMARK_WIDTH} ${WORDMARK_HEIGHT}`}
      style={{ display: "block", width: w, height: h, marginBlock: (height - h) / 2, color, ...style }}
    >
      <g fill="currentColor">
        <rect y="9" width="150" height="600" rx="25" />
        <rect x="190" y="9" width="360" height="150" rx="25" />
        <g transform="translate(51)">
          <path fillRule="evenodd" d="M838 9h126q231 0 231 231v138q0 231-231 231H838q-231 0-231-231V240Q607 9 838 9Zm5 150q-86 0-86 86v128q0 86 86 86h116q86 0 86-86V245q0-86-86-86Z" />
        </g>
        <g transform="translate(117)">
          <path d="M1281 9h108q21 0 21 21v348q0 81 81 81h84q81 0 81-81V30q0-21 21-21h108q21 0 21 21v350q0 229-233 229h-80q-233 0-233-229V30q0-21 21-21Z" />
        </g>
        <g transform="translate(189)">
          <path d="M1885 9h110q13 0 22 12l241 332V30q0-21 21-21h108q21 0 21 21v558q0 21-21 21h-118q-13 0-22-12l-233-322v313q0 21-21 21h-108q-21 0-21-21V30q0-21 21-21Z" />
        </g>
        <g transform="translate(257)">
          <path fillRule="evenodd" d="M2489 9h244q264 0 264 263v74q0 263-264 263h-244q-21 0-21-21V30q0-21 21-21Zm129 150v300h101q128 0 128-128v-44q0-128-128-128Z" />
        </g>
      </g>
      {dot && <rect x="190" y="249" width="240" height="150" rx="25" fill="#32D074" />}
    </svg>
  )
}
