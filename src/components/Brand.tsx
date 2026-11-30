export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="3"
        y="9"
        width="16.5"
        height="19.5"
        rx="2.8"
        transform="rotate(-7 3 9)"
        fill="currentColor"
        opacity=".16"
      />
      <rect x="10.5" y="4.5" width="17.5" height="21.5" rx="2.8" fill="#c24120" />
      <path
        d="M14.5 11h9.5M14.5 15.2h9.5M14.5 19.4h6"
        stroke="#fffdf9"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Brand({
  className = '',
  label = 'fajo, volver al inicio',
}: {
  className?: string
  label?: string
}) {
  return (
    <a className={`brand ${className}`.trim()} href="#top" aria-label={label}>
      <LogoMark className="brand__mark" />
      <span className="brand__word">
        fajo<span className="brand__dot">.</span>
      </span>
    </a>
  )
}
