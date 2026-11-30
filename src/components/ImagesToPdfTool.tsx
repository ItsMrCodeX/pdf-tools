import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { downloadBlob } from '../lib/download'
import {
  acceptWithinLimits,
  isSupportedImage,
  MAX_BATCH_BYTES,
  MAX_BATCH_FILES,
} from '../lib/files'
import {
  IMAGES_OUTPUT_NAME,
  formatBytes,
  formatCount,
} from '../lib/format'
import { ImageInputError, imagesToPdf } from '../lib/pdf'
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  InfoIcon,
  PlusIcon,
  TrashIcon,
} from './icons'
import { Notice } from './Notice'
import { ToolArt } from './HubArt'
import { ToolFrame } from './ToolFrame'
import { ToolSuccess } from './ToolSuccess'

type ImageItem = {
  id: string
  file: File
  url: string
  name: string
  size: number
}

type ImagesResult = {
  url: string
  name: string
  pages: number
  size: number
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function revokeAll(items: ImageItem[]) {
  items.forEach((item) => URL.revokeObjectURL(item.url))
}

export function ImagesToPdfTool() {
  const [items, setItems] = useState<ImageItem[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [isOver, setIsOver] = useState(false)
  const [result, setResult] = useState<ImagesResult | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const itemsRef = useRef(items)
  const dragDepth = useRef(0)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    return () => revokeAll(itemsRef.current)
  }, [])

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

  const openPicker = () => {
    if (!busy && !result) inputRef.current?.click()
  }

  const addImages = (fileList: FileList | File[]) => {
    if (busy || result) return

    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    const candidates = incoming.filter(isSupportedImage)
    const notImage = incoming.length - candidates.length
    const { accepted, skipped: overLimit } = acceptWithinLimits(
      candidates,
      items.length,
      items.reduce((sum, item) => sum + item.size, 0),
    )
    const skipped = notImage + overLimit

    if (skipped > 0) {
      setNotice(
        skipped === 1
          ? 'Un archivo se quedó fuera. Solo entran JPG y PNG, hasta 100 imágenes y 200 MB por tanda.'
          : `${skipped} archivos se quedaron fuera. Solo entran JPG y PNG, hasta 100 imágenes y 200 MB por tanda.`,
      )
    } else {
      setNotice(null)
    }

    if (accepted.length === 0) return

    const fresh = accepted.map((file) => ({
      id: createId(),
      file,
      url: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
    }))

    setError(null)
    setItems((current) => [...current, ...fresh])
  }

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target
    if (files && files.length > 0) addImages(files)
    event.target.value = ''
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current += 1
    setIsOver(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = () => {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsOver(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = 0
    setIsOver(false)
    addImages(event.dataTransfer.files)
  }

  const removeItem = (id: string) => {
    if (busy) return

    setItems((current) => {
      const target = current.find((item) => item.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return current.filter((item) => item.id !== id)
    })
    setError(null)
  }

  const moveBy = (index: number, offset: number) => {
    if (busy) return

    setItems((current) => {
      const target = index + offset
      if (target < 0 || target >= current.length) return current

      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const clearAll = () => {
    revokeAll(itemsRef.current)
    setItems([])
    setNotice(null)
    setError(null)
    setResult(null)
    setProgress({ done: 0, total: 0 })
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleCreate = async () => {
    if (items.length === 0 || busy) return

    const currentItems = [...items]
    setBusy(true)
    setError(null)
    setProgress({ done: 0, total: currentItems.length })

    try {
      const pdf = await imagesToPdf(
        currentItems.map((item) => item.file),
        (done, total) => setProgress({ done, total }),
      )
      const url = downloadBlob(pdf.blob, IMAGES_OUTPUT_NAME)

      setResult({
        url,
        name: IMAGES_OUTPUT_NAME,
        pages: pdf.pages,
        size: pdf.blob.size,
      })
      revokeAll(currentItems)
      setItems([])
      setProgress({ done: currentItems.length, total: currentItems.length })
    } catch (createError) {
      setError(
        createError instanceof ImageInputError
          ? createError.message
          : 'No se pudo crear el PDF. Vuelve a intentarlo.',
      )
    } finally {
      setBusy(false)
    }
  }

  const totalBytes = items.reduce((sum, item) => sum + item.size, 0)

  return (
    <ToolFrame
      label="Convertir imágenes en un PDF"
      busy={busy}
      progress={busy ? progress : null}
    >
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        multiple
        tabIndex={-1}
        aria-label="Elegir imágenes"
        onChange={handleInput}
      />

      {result ? (
        <ToolSuccess
          title="Listo. Tu PDF ya está creado."
          url={result.url}
          fileName={result.name}
          pages={result.pages}
          size={result.size}
          onReset={clearAll}
          resetLabel="Empezar con otras imágenes"
        />
      ) : items.length === 0 ? (
        <div className="empty">
          <div
            className={`dropzone${isOver ? ' is-over' : ''}`}
            onClick={openPicker}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <ToolArt id="images" className="dropzone__art" />
            <h2>Suelta tus imágenes aquí</h2>
            <p>
              JPG o PNG, hasta {MAX_BATCH_FILES}. Cada una será una página del
              PDF.
            </p>
            <button
              className="btn btn--primary"
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                openPicker()
              }}
            >
              Elegir imágenes
              <ArrowRightIcon />
            </button>
            <p className="dropzone__note">
              JPG o PNG · hasta {MAX_BATCH_FILES} imágenes ·{' '}
              {formatBytes(MAX_BATCH_BYTES)} por tanda
            </p>
          </div>

          {notice && (
            <Notice tone="info" onClose={() => setNotice(null)}>
              {notice}
            </Notice>
          )}
          {error && (
            <Notice tone="error" onClose={() => setError(null)}>
              {error}
            </Notice>
          )}
        </div>
      ) : (
        <>
          <div className="toolbar">
            <div className="toolbar__info">
              <h2 className="visually-hidden">Imágenes para el PDF</h2>
              <p className="toolbar__title">
                {formatCount(items.length)}{' '}
                {items.length === 1 ? 'imagen' : 'imágenes'}
              </p>
              <p className="toolbar__meta">{formatBytes(totalBytes)}</p>
            </div>
            <div className="toolbar__actions">
              <button
                className="btn btn--ghost btn--small"
                type="button"
                onClick={openPicker}
                disabled={busy}
              >
                <PlusIcon size={15} />
                Añadir
              </button>
              <button
                className="btn btn--quiet btn--small"
                type="button"
                onClick={clearAll}
                disabled={busy}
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
          {error && (
            <Notice tone="error" onClose={() => setError(null)}>
              {error}
            </Notice>
          )}

          <ul className="image-list" aria-label="Imágenes que se van a convertir">
            {items.map((item, index) => (
              <li className="image-row" key={item.id}>
                <span className="image-row__order" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="image-row__thumb">
                  <img src={item.url} alt="" draggable={false} />
                </span>
                <span className="image-row__info">
                  <span className="image-row__name" title={item.name}>
                    {item.name}
                  </span>
                  <span className="image-row__meta">{formatBytes(item.size)}</span>
                </span>
                <span className="image-row__actions">
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => moveBy(index, -1)}
                    disabled={busy || index === 0}
                    aria-label={`Mover ${item.name} hacia arriba`}
                    title="Mover hacia arriba"
                  >
                    <ChevronUpIcon />
                  </button>
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => moveBy(index, 1)}
                    disabled={busy || index === items.length - 1}
                    aria-label={`Mover ${item.name} hacia abajo`}
                    title="Mover hacia abajo"
                  >
                    <ChevronDownIcon />
                  </button>
                  <button
                    className="icon-btn icon-btn--danger"
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={busy}
                    aria-label={`Quitar ${item.name}`}
                    title="Quitar"
                  >
                    <TrashIcon />
                  </button>
                </span>
              </li>
            ))}
          </ul>

          <div className="mergebar">
            <div className="mergebar__hint">
              <InfoIcon />
              <p>
                Cada imagen ocupará una página A4. Se ajusta completa, sin
                recortes.
              </p>
            </div>
            <button
              className={`btn btn--primary btn--merge${busy ? ' is-busy' : ''}`}
              type="button"
              onClick={handleCreate}
              disabled={busy || items.length === 0}
            >
              {busy ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Creando PDF…
                </>
              ) : (
                <>
                  Crear PDF
                  <ArrowRightIcon />
                </>
              )}
            </button>
          </div>
        </>
      )}
    </ToolFrame>
  )
}
