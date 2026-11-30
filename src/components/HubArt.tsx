import type { ToolId } from '../lib/catalog'

export function ToolArt({
  id,
  className = '',
}: {
  id: ToolId
  className?: string
}) {
  if (id === 'merge') {
    return (
      <svg
        className={className}
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <g transform="rotate(-7 36 48)">
          <rect
            x="12"
            y="24"
            width="44"
            height="54"
            rx="5"
            fill="#efe7d8"
            stroke="#d6c9b4"
            strokeWidth="1.4"
          />
          <path
            d="M22 39h24M22 47h24M22 55h15"
            stroke="#cbbda7"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
        <rect
          x="28"
          y="13"
          width="46"
          height="58"
          rx="5"
          fill="#fffdf9"
          stroke="#cdbfa9"
          strokeWidth="1.4"
        />
        <path
          d="M38 27h26M38 36h26M38 45h16"
          stroke="#c7b9a3"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="70" cy="66" r="16" fill="#c24120" />
        <path
          d="M70 59v14M63 66h14"
          stroke="#fffdf9"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (id === 'extract') {
    return (
      <svg
        className={className}
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <g transform="rotate(-6 30 44)">
          <rect
            x="10"
            y="18"
            width="40"
            height="54"
            rx="5"
            fill="#fffdf9"
            stroke="#cdbfa9"
            strokeWidth="1.4"
          />
          <path
            d="M19 32h22M19 40h22M19 48h13"
            stroke="#c7b9a3"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M47 14v62"
          stroke="#d6c9b4"
          strokeWidth="1.8"
          strokeDasharray="4 5"
          strokeLinecap="round"
        />
        <g transform="rotate(5 64 50)">
          <rect
            x="52"
            y="27"
            width="32"
            height="46"
            rx="5"
            fill="#eef4ec"
            stroke="#bfd0c2"
            strokeWidth="1.4"
          />
          <path
            d="M60 39h16M60 46h16M60 53h10"
            stroke="#9eb4a3"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
        <circle cx="76" cy="72" r="12" fill="#33604c" />
        <path
          d="m70.5 72 3.5 3.5 7-8"
          stroke="#fffdf9"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  return (
    <svg
      className={className}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-6 34 52)">
        <rect
          x="10"
          y="26"
          width="40"
          height="50"
          rx="5"
          fill="#efe7d8"
          stroke="#d6c9b4"
          strokeWidth="1.4"
        />
      </g>
      <rect
        x="28"
        y="13"
        width="48"
        height="58"
        rx="5"
        fill="#fffdf9"
        stroke="#cdbfa9"
        strokeWidth="1.4"
      />
      <rect
        x="37"
        y="23"
        width="30"
        height="24"
        rx="3"
        fill="#eef4ec"
        stroke="#bfd0c2"
        strokeWidth="1.2"
      />
      <circle cx="45" cy="31" r="3" fill="#c24120" />
      <path
        d="m38 44 7-7 7 7 5-4 9 8"
        stroke="#33604c"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38 55h26M38 61h16"
        stroke="#c7b9a3"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
