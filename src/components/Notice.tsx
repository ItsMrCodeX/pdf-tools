import type { ReactNode } from 'react'
import { CloseIcon, InfoIcon } from './icons'

export type NoticeTone = 'info' | 'error'

export function Notice({
  tone,
  onClose,
  children,
}: {
  tone: NoticeTone
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div
      className={`notice notice--${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <InfoIcon />
      <p>{children}</p>
      <button
        className="notice__close"
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso"
      >
        <CloseIcon size={14} />
      </button>
    </div>
  )
}
