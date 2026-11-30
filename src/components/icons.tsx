import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number
}

function baseProps(size: number, props: SVGProps<SVGSVGElement>) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    ...props,
  }
}

export function ArrowRightIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M4.5 12h14" />
      <path d="m13 6.5 5.5 5.5L13 17.5" />
    </svg>
  )
}

export function ChevronUpIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="m6.5 14.5 5.5-5.5 5.5 5.5" />
    </svg>
  )
}

export function ChevronLeftIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </svg>
  )
}

export function ChevronDownIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
    </svg>
  )
}

export function TrashIcon({ size = 17, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5.4c0-.8.6-1.4 1.4-1.4h2.2c.8 0 1.4.6 1.4 1.4V7" />
      <path d="m6.5 7 .7 12.1c.1 1 .9 1.9 2 1.9h5.6c1.1 0 1.9-.9 2-1.9L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  )
}

export function CheckIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="m5 12.5 4.6 4.5L19 5.8" />
    </svg>
  )
}

export function InfoIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  )
}

export function FileIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z" />
      <path d="M14 3.5V8h4.5" />
    </svg>
  )
}

export function PlusIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CloseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </svg>
  )
}

export function ShieldIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 3.5c2.5 1.7 5 2.4 7 2.6v5.4c0 4.1-2.9 7.6-7 9-4.1-1.4-7-4.9-7-9V6.1c2-.2 4.5-.9 7-2.6Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </svg>
  )
}

export function PagesArt({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-8 37 48)">
        <rect
          x="16"
          y="21"
          width="41"
          height="53"
          rx="5"
          fill="#efe7d8"
          stroke="#d6c9b4"
          strokeWidth="1.4"
        />
        <path
          d="M25 33h23M25 41h23M25 49h14"
          stroke="#cbbda7"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <rect
        x="31"
        y="14"
        width="41"
        height="53"
        rx="5"
        fill="#fffdf9"
        stroke="#cdbfa9"
        strokeWidth="1.4"
      />
      <path
        d="M40 27h23M40 35h23M40 43h15"
        stroke="#c7b9a3"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="66" cy="62" r="16.5" fill="#c24120" />
      <path
        d="M66 55.5v13M59.5 62h13"
        stroke="#fffdf9"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}
