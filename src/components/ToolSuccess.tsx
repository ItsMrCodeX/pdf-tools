import { formatBytes, formatPages } from '../lib/format'
import { CheckIcon, FileIcon } from './icons'

export function ToolSuccess({
  title,
  url,
  fileName,
  pages,
  size,
  onReset,
  resetLabel = 'Empezar con otros archivos',
}: {
  title: string
  url: string
  fileName: string
  pages: number
  size: number
  onReset: () => void
  resetLabel?: string
}) {
  return (
    <div className="success" role="status">
      <div className="success__badge">
        <CheckIcon size={28} />
      </div>
      <h2>{title}</h2>
      <p className="success__summary">
        {formatPages(pages)} · {formatBytes(size)}
      </p>
      <span className="success__file file-chip" title={fileName}>
        <FileIcon size={15} />
        <span>{fileName}</span>
      </span>
      <p className="success__text">
        La descarga ha empezado sola. Si no aparece, pídela otra vez con el
        botón de abajo.
      </p>
      <div className="success__actions">
        <a className="btn btn--primary" href={url} download={fileName}>
          Descargar PDF
        </a>
        <button className="btn btn--ghost" type="button" onClick={onReset}>
          {resetLabel}
        </button>
      </div>
    </div>
  )
}
