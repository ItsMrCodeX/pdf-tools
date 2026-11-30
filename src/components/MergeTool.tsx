import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from 'react'
import { buildOutputName, formatBytes, formatFiles, formatPages } from '../lib/format'
import { MergeInputError, PdfReadError, mergePdfs, probePdf } from '../lib/pdf'
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  FileIcon,
  InfoIcon,
  PagesArt,
  PlusIcon,
  TrashIcon,
} from './icons'

const MAX_FILES = 100
const MAX_TOTAL_BYTES = 200 * 1024 * 1024

type ItemStatus = 'loading' | 'ready' | 'error'

type Item = {
  id: string
  file: File
  size: number
  pages: number | null
  thumb: string | null
  status: ItemStatus
  error: string | null
}

type MergeResult = {
  url: string
  name: string
  pages: number
  size: number
}

type NoticeTone = 'info' | 'error'

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes('Files')
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function MergeTool() {
  const [items, setItems] = useState<Item[]>([])
  const [result, setResult] = useState<MergeResult | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [mergeError, setMergeError] = useState<string | null>(null)
  const [isOver, setIsOver] = useState(false)
  const [merging, setMerging] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)

  const totalBytes = items.reduce((sum, item) => sum + item.size, 0)
  const totalPages = items.reduce((sum, item) => sum + (item.pages ?? 0), 0)
  const loadingCount = items.filter((item) => item.status === 'loading').length
  const brokenCount = items.filter((item) => item.status === 'error').length
  const canMerge =
    items.length > 0 && !merging && loadingCount === 0 && brokenCount === 0

  useEffect(() => {
    if (!result) return
    const url = result.url
    return () => URL.revokeObjectURL(url)
  }, [result])

  useEffect(() => {
    const resetDrag = () => {
      dragDepth.current = 0
      setIsOver(false)
    }
    window.addEventListener('dragend', resetDrag)
    window.addEventListener('drop', resetDrag)
    return () => {
      window.removeEventListener('dragend', resetDrag)
      window.removeEventListener('drop', resetDrag)
    }
  }, [])

  const openPicker = useCallback(() => {
    if (!merging) inputRef.current?.click()
  }, [merging])

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (merging) return

      const incoming = Array.from(fileList)
      if (incoming.length === 0) return

      let count = items.length
      let bytes = items.reduce((sum, item) => sum + item.size, 0)
      let skipped = 0
      const accepted: File[] = []

      for (const file of incoming) {
        const looksLikePdf =
          file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
        if (
          !looksLikePdf ||
          count >= MAX_FILES ||
          bytes + file.size > MAX_TOTAL_BYTES
        ) {
          skipped += 1
          continue
        }
        accepted.push(file)
        count += 1
        bytes += file.size
      }

      if (skipped > 0) {
        setNotice(
          skipped === 1
            ? 'Un archivo se quedó fuera. Solo entran PDF, con un máximo de 100 archivos y 200 MB por tanda.'
            : `${skipped} archivos se quedaron fuera. Solo entran PDF, con un máximo de 100 archivos y 200 MB por tanda.`,
        )
      } else {
        setNotice(null)
      }

      if (accepted.length === 0) return

      setMergeError(null)
      const fresh: Item[] = accepted.map((file) => ({
        id: createId(),
        file,
        size: file.size,
        pages: null,
        thumb: null,
        status: 'loading',
        error: null,
      }))

      setItems((previous) => [...previous, ...fresh])

      for (const item of fresh) {
        probePdf(item.file)
          .then((info) => {
            setItems((previous) =>
              previous.map((current) =>
                current.id === item.id
                  ? {
                      ...current,
                      pages: info.pages,
                      thumb: info.thumb,
                      status: 'ready',
                    }
                  : current,
              ),
            )
          })
          .catch((error: unknown) => {
            setItems((previous) =>
              previous.map((current) =>
                current.id === item.id
                  ? {
                      ...current,
                      status: 'error',
                      error:
                        error instanceof PdfReadError
                          ? error.message
                          : 'No se pudo leer el archivo',
                    }
                  : current,
              ),
            )
          })
      }
    },
    [items, merging],
  )

  const moveItem = useCallback((fromId: string, toId: string) => {
    setItems((previous) => {
      const from = previous.findIndex((item) => item.id === fromId)
      const to = previous.findIndex((item) => item.id === toId)
      if (from === -1 || to === -1 || from === to) return previous

      const next = [...previous]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
  }, [])

  const moveBy = useCallback((index: number, offset: number) => {
    setItems((previous) => {
      const target = index + offset
      if (target < 0 || target >= previous.length) return previous

      const next = [...previous]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }, [])

  const removeItem = useCallback((id: string) => {
    setItems((previous) => previous.filter((item) => item.id !== id))
    setMergeError(null)
  }, [])

  const removeBroken = useCallback(() => {
    setItems((previous) => previous.filter((item) => item.status !== 'error'))
    setMergeError(null)
  }, [])

  const clearAll = useCallback(() => {
    setItems([])
    setResult(null)
    setNotice(null)
    setMergeError(null)
    setProgress({ done: 0, total: 0 })
    if (inputRef.current) inputRef.current.value = ''
  }, [])

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target
    if (files && files.length > 0) addFiles(files)
    event.target.value = ''
  }

  const handleMerge = async () => {
    if (!canMerge) return

    setMergeError(null)
    setMerging(true)
    setProgress({ done: 0, total: items.length })

    try {
      const files = items.map((item) => item.file)
      const { blob, pages } = await mergePdfs(files, (done, total) => {
        setProgress({ done, total })
      })
      const name = buildOutputName(items[0].file.name)
      const url = URL.createObjectURL(blob)

      setResult({ url, name, pages, size: blob.size })

      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      if (error instanceof MergeInputError) {
        setMergeError(`No se pudo leer «${error.fileName}». ${error.reason}`)
      } else {
        setMergeError(
          'La unión no salió bien. Vuelve a intentarlo; si sigue igual, prueba con menos archivos a la vez.',
        )
      }
    } finally {
      setMerging(false)
    }
  }

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    dragDepth.current += 1
    setIsOver(true)
  }

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsOver(false)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    dragDepth.current = 0
    setIsOver(false)
    addFiles(event.dataTransfer.files)
  }

  const showEmptyState = items.length === 0 && !result
  const filesLabel = formatFiles(items.length)
  const pdfLabel = `${items.length} ${items.length === 1 ? 'PDF' : 'PDFs'}`

  return (
    <section
      id="herramienta"
      className={`tool${isOver ? ' tool--over' : ''}`}
      aria-label="Unir archivos PDF"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="tool__sheet tool__sheet--back" aria-hidden="true" />
      <div className="tool__sheet tool__sheet--front" aria-hidden="true" />

      <div className="tool__card" aria-busy={merging}>
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept="application/pdf,.pdf"
          multiple
          tabIndex={-1}
          aria-label="Elegir archivos PDF"
          onChange={handleInput}
        />

        {merging && (
          <div
            className="tool__progress"
            role="progressbar"
            aria-label="Progreso de la unión"
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={progress.done}
          >
            <span
              style={{
                width: `${
                  items.length > 0 ? (progress.done / items.length) * 100 : 0
                }%`,
              }}
            />
          </div>
        )}

        {result ? (
          <div className="success" role="status">
            <div className="success__badge">
              <CheckIcon size={28} />
            </div>
            <h2>Listo. Tu PDF ya está unido.</h2>
            <p className="success__summary">
              {formatPages(result.pages)} · {formatBytes(result.size)}
            </p>
            <span className="success__file file-chip" title={result.name}>
              <FileIcon size={15} />
              <span>{result.name}</span>
            </span>
            <p className="success__text">
              La descarga ha empezado sola. Si no aparece, pídela otra vez con
              el botón de abajo.
            </p>
            <div className="success__actions">
              <a
                className="btn btn--primary"
                href={result.url}
                download={result.name}
              >
                Descargar PDF
              </a>
              <button
                className="btn btn--ghost"
                type="button"
                onClick={clearAll}
              >
                Empezar con otros archivos
              </button>
            </div>
          </div>
        ) : showEmptyState ? (
          <div className="empty">
            <div
              className={`dropzone${isOver ? ' is-over' : ''}`}
              onClick={openPicker}
            >
              <PagesArt className="dropzone__art" />
              <h2>Suelta tus PDFs aquí</h2>
              <p>
                O búscalos en tu equipo. Después puedes ponerlos en el orden que
                quieras.
              </p>
              <button
                className="btn btn--primary"
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  openPicker()
                }}
              >
                Elegir PDFs
                <ArrowRightIcon />
              </button>
              <p className="dropzone__note">
                PDF · hasta 100 archivos · 200 MB por tanda
              </p>
            </div>

            {notice && (
              <Notice tone="info" onClose={() => setNotice(null)}>
                {notice}
              </Notice>
            )}
          </div>
        ) : (
          <>
            <div className="toolbar">
              <div>
                <h2 className="visually-hidden">Archivos para unir</h2>
                <p className="toolbar__title">{filesLabel}</p>
                <p className="toolbar__meta" aria-live="polite">
                  {loadingCount > 0
                    ? 'Leyendo los archivos…'
                    : `${formatPages(totalPages)} · ${formatBytes(totalBytes)}`}
                </p>
              </div>
              <div className="toolbar__actions">
                <button
                  className="btn btn--ghost btn--small"
                  type="button"
                  onClick={openPicker}
                  disabled={merging}
                >
                  <PlusIcon size={15} />
                  Añadir
                </button>
                <button
                  className="btn btn--quiet btn--small"
                  type="button"
                  onClick={clearAll}
                  disabled={merging}
                >
                  Vaciar
                </button>
              </div>
            </div>

            {notice && (
              <Notice tone="info" onClose={() => setNotice(null)}>
                {notice}
              </Notice>
            )}

            {mergeError && (
              <Notice tone="error" onClose={() => setMergeError(null)}>
                {mergeError}
              </Notice>
            )}

            <ol
              className="file-list"
              aria-label="Archivos que se van a unir"
              onDrop={(event) => {
                if (draggingId) {
                  event.preventDefault()
                  setDraggingId(null)
                }
              }}
            >
              {items.map((item, index) => {
                const position = String(index + 1).padStart(2, '0')

                return (
                  <li
                    key={item.id}
                    className={`row${draggingId === item.id ? ' row--dragging' : ''}`}
                    draggable={!merging}
                    onDragStart={(event) => {
                      if (merging) {
                        event.preventDefault()
                        return
                      }
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', item.id)
                      setDraggingId(item.id)
                    }}
                    onDragEnd={() => setDraggingId(null)}
                    onDragOver={(event) => {
                      if (!draggingId) return
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'move'
                    }}
                    onDragEnter={(event) => {
                      if (
                        draggingId &&
                        draggingId !== item.id &&
                        !merging
                      ) {
                        event.preventDefault()
                        moveItem(draggingId, item.id)
                      }
                    }}
                  >
                    <span
                      className="row__order"
                      title="Arrastra para cambiar el orden"
                      aria-hidden="true"
                    >
                      {position}
                    </span>

                    <div className="row__thumb">
                      {item.thumb ? (
                        <img src={item.thumb} alt="" loading="lazy" />
                      ) : item.status === 'loading' ? (
                        <span className="row__skeleton" aria-hidden="true" />
                      ) : (
                        <FileIcon size={20} className="row__fallback" />
                      )}
                    </div>

                    <div className="row__info">
                      <p className="row__name" title={item.file.name}>
                        {item.file.name}
                      </p>
                      {item.status === 'error' ? (
                        <p className="row__meta row__meta--error">
                          {item.error}
                        </p>
                      ) : item.status === 'loading' ? (
                        <p className="row__meta">Leyendo PDF…</p>
                      ) : (
                        <p className="row__meta">
                          {formatPages(item.pages ?? 0)} ·{' '}
                          {formatBytes(item.size)}
                        </p>
                      )}
                    </div>

                    <div className="row__actions">
                      <button
                        className="icon-btn"
                        type="button"
                        onClick={() => moveBy(index, -1)}
                        disabled={merging || index === 0}
                        aria-label={`Mover ${item.file.name} hacia arriba`}
                        title="Mover hacia arriba"
                      >
                        <ChevronUpIcon />
                      </button>
                      <button
                        className="icon-btn"
                        type="button"
                        onClick={() => moveBy(index, 1)}
                        disabled={merging || index === items.length - 1}
                        aria-label={`Mover ${item.file.name} hacia abajo`}
                        title="Mover hacia abajo"
                      >
                        <ChevronDownIcon />
                      </button>
                      <button
                        className="icon-btn icon-btn--danger"
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={merging}
                        aria-label={`Quitar ${item.file.name}`}
                        title="Quitar"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ol>

            {isOver && items.length > 0 && (
              <div className="drop-overlay" aria-hidden="true">
                <span className="drop-overlay__label">
                  <PlusIcon size={18} />
                  Suelta para añadir
                </span>
              </div>
            )}

            <div className="mergebar">
              {brokenCount > 0 ? (
                <div className="mergebar__hint mergebar__hint--warn">
                  <InfoIcon />
                  <p>
                    {brokenCount === 1
                      ? 'Hay un archivo que no se puede leer.'
                      : `Hay ${brokenCount} archivos que no se pueden leer.`}{' '}
                    <button
                      className="inline-link"
                      type="button"
                      onClick={removeBroken}
                    >
                      {brokenCount === 1 ? 'Quítalo' : 'Quítalos'}
                    </button>{' '}
                    para seguir.
                  </p>
                </div>
              ) : loadingCount > 0 ? (
                <div className="mergebar__hint">
                  <InfoIcon />
                  <p>Un momento, terminando de leer los archivos.</p>
                </div>
              ) : (
                <div className="mergebar__hint">
                  <InfoIcon />
                  <p>El orden de la lista es el del PDF final.</p>
                </div>
              )}

              <button
                className={`btn btn--primary btn--merge${merging ? ' is-busy' : ''}`}
                type="button"
                onClick={handleMerge}
                disabled={!canMerge}
              >
                {merging ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Uniendo {progress.done}/{progress.total}
                  </>
                ) : (
                  <>
                    Unir {pdfLabel}
                    <ArrowRightIcon />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function Notice({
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
