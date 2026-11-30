import type { ReactNode } from 'react'

export function ToolFrame({
  label,
  busy = false,
  progress = null,
  children,
}: {
  label: string
  busy?: boolean
  progress?: { done: number; total: number } | null
  children: ReactNode
}) {
  const percent =
    progress && progress.total > 0
      ? Math.min(100, (progress.done / progress.total) * 100)
      : 0

  return (
    <section className="tool" aria-label={label}>
      <div className="tool__sheet tool__sheet--back" aria-hidden="true" />
      <div className="tool__sheet tool__sheet--front" aria-hidden="true" />
      <div className="tool__card" aria-busy={busy}>
        {busy && progress && (
          <div
            className="tool__progress"
            role="progressbar"
            aria-label="Progreso"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
        )}
        {children}
      </div>
    </section>
  )
}
