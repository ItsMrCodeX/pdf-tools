import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { downloadBlob } from '../lib/download'
import {
  buildExtractedName,
  formatBytes,
  formatPages,
} from '../lib/format'
import {
  fitsSinglePdf,
  MAX_SINGLE_PDF_BYTES,
  pickFirstPdf,
} from '../lib/files'
import {
  MergeInputError,
  PdfReadError,
  extractPdfPages,
  readPdfInfo,
  renderPdfThumbnails,
} from '../lib/pdf'
import {
  selectAllPages,
  selectedPagesInOrder,
  togglePage,
} from '../lib/selection'
import {
  ArrowRightIcon,
  CheckIcon,
  FileIcon,
  InfoIcon,
} from './icons'
import { Notice } from './Notice'
import { ToolArt } from './HubArt'
import { ToolFrame } from './ToolFrame'
import { ToolSuccess } from './ToolSuccess'

type SourceStatus = 'loading' | 'ready' | 'error'

type ExtractPage = {
  index: number
  thumb: string | null
  thumbFailed: boolean
}

type Source = {
  file: File
  size: number
  status: SourceStatus
  error: string | null
  pages: ExtractPage[] | null
}

type ExtractResult = {
  url: string
  name: string
  pages: number
  size: number
}

function createPages(count: number): ExtractPage[] {
  return Array.from({ length: count }, (_, index) => ({
    index,
    thumb: null,
    thumbFailed: false,
  }))
}

export function ExtractTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [isOver, setIsOver] = useState(false)
  const [result, setResult] = useState<ExtractResult | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const loadToken = useRef(0)
  const dragDepth = useRef(0)

  useEffect(() => {
    if (!result) return
    const url = result.url
    return () => URL.revokeObjectURL(url)
  }, [result])

  useEffect(() => {
    return () => {
      loadToken.current += 1
    }
  }, [])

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

  const resetAll = () => {
    loadToken.current += 1
    setSource(null)
    setSelected(new Set())
    setNotice(null)
    setError(null)
    setResult(null)
    setIsOver(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const loadFile = (file: File, extraNotice: string | null) => {
    const token = loadToken.current + 1
    loadToken.current = token
    setSource({
      file,
      size: file.size,
      status: 'loading',
      error: null,
      pages: null,
    })
    setSelected(new Set())
    setError(null)
    setNotice(extraNotice)
    setResult(null)

    readPdfInfo(file)
      .then((pageCount) => {
        if (loadToken.current !== token) return

        setSource((current) =>
          current && current.file === file
            ? {
                ...current,
                status: 'ready',
                pages: createPages(pageCount),
              }
            : current,
        )
        setSelected(selectAllPages(pageCount))

        void renderPdfThumbnails(
          file,
          (pageIndex, thumbnail) => {
            if (loadToken.current !== token) return
            setSource((current) => {
              if (!current || current.file !== file || !current.pages) {
                return current
              }

              return {
                ...current,
                pages: current.pages.map((page) =>
                  page.index === pageIndex
                    ? {
                        ...page,
                        thumb: thumbnail,
                        thumbFailed: !thumbnail,
                      }
                    : page,
                ),
              }
            })
          },
          () => loadToken.current !== token,
        )
      })
      .catch((readError: unknown) => {
        if (loadToken.current !== token) return

        setSource((current) =>
          current && current.file === file
            ? {
                ...current,
                status: 'error',
                error:
                  readError instanceof PdfReadError
                    ? readError.message
                    : 'No se pudo leer el PDF',
              }
            : current,
        )
      })
  }

  const handleFiles = (fileList: FileList | File[]) => {
    if (busy || result) return

    const files = Array.from(fileList)
    if (files.length === 0) return

    const pdf = pickFirstPdf(files)
    if (!pdf) {
      setNotice('Elige un archivo PDF.')
      return
    }

    if (!fitsSinglePdf(pdf)) {
      setNotice(
        `El PDF supera los 200 MB. Elige uno de ${formatBytes(
          MAX_SINGLE_PDF_BYTES,
        )} o menos.`,
      )
      return
    }

    const hasExtraFiles = files.length > 1
    loadFile(
      pdf,
      hasExtraFiles
        ? 'Solo se procesa un PDF a la vez. He usado el primer PDF de la lista.'
        : null,
    )
  }

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target
    if (files && files.length > 0) handleFiles(files)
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
    handleFiles(event.dataTransfer.files)
  }

  const toggleSelection = (pageIndex: number) => {
    if (busy) return
    setSelected((current) => togglePage(current, pageIndex))
  }

  const selectAll = () => {
    if (busy || !source?.pages) return
    setSelected(selectAllPages(source.pages.length))
  }

  const selectNone = () => {
    if (busy) return
    setSelected(new Set())
  }

  const handleExtract = async () => {
    if (!source || source.status !== 'ready' || busy) return

    const pages = selectedPagesInOrder(selected)
    if (pages.length === 0) return

    setBusy(true)
    setError(null)

    try {
      const extraction = await extractPdfPages(source.file, pages)
      const name = buildExtractedName(source.file.name)
      const url = downloadBlob(extraction.blob, name)

      setResult({
        url,
        name,
        pages: extraction.pages,
        size: extraction.blob.size,
      })
      loadToken.current += 1
      setSource(null)
      setSelected(new Set())
      setNotice(null)
    } catch (extractError) {
      setError(
        extractError instanceof MergeInputError
          ? `No se pudo extraer el PDF. ${extractError.reason}`
          : 'No se pudo extraer el PDF. Vuelve a intentarlo.',
      )
    } finally {
      setBusy(false)
    }
  }

  const pageCount = source?.pages?.length ?? 0
  const selectedCount = selected.size
  const canExtract =
    source?.status === 'ready' && selectedCount > 0 && !busy

  return (
    <ToolFrame label="Extraer páginas de un PDF" busy={busy}>
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept="application/pdf,.pdf"
        tabIndex={-1}
        aria-label="Elegir un PDF"
        onChange={handleInput}
      />

      {result ? (
        <ToolSuccess
          title="Listo. Aquí tienes tus páginas."
          url={result.url}
          fileName={result.name}
          pages={result.pages}
          size={result.size}
          onReset={resetAll}
          resetLabel="Extraer otro PDF"
        />
      ) : !source ? (
        <div className="empty">
          <div
            className={`dropzone${isOver ? ' is-over' : ''}`}
            onClick={openPicker}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <ToolArt id="extract" className="dropzone__art" />
            <h2>Suelta un PDF aquí</h2>
            <p>
              O elígelo desde tu equipo. Después marca las páginas que quieras
              conservar.
            </p>
            <button
              className="btn btn--primary"
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                openPicker()
              }}
            >
              Elegir PDF
              <ArrowRightIcon />
            </button>
            <p className="dropzone__note">PDF · hasta 200 MB</p>
          </div>

          {notice && (
            <Notice tone="info" onClose={() => setNotice(null)}>
              {notice}
            </Notice>
          )}
        </div>
      ) : source.status === 'loading' ? (
        <div className="tool-state" role="status" aria-live="polite">
          <span className="spinner spinner--dark" aria-hidden="true" />
          <h2>Leyendo el PDF…</h2>
          <p className="tool-state__file">{source.file.name}</p>
        </div>
      ) : source.status === 'error' ? (
        <>
          <div className="tool-state" role="alert">
            <span className="tool-state__icon" aria-hidden="true">
              <FileIcon size={24} />
            </span>
            <h2>No se pudo abrir el PDF</h2>
            <p className="tool-state__file">{source.file.name}</p>
            <p>{source.error}</p>
            <div className="tool-state__actions">
              <button
                className="btn btn--ghost"
                type="button"
                onClick={() => loadFile(source.file, notice)}
              >
                Reintentar
              </button>
              <button
                className="btn btn--primary"
                type="button"
                onClick={openPicker}
              >
                Elegir otro PDF
              </button>
              <button className="btn btn--quiet" type="button" onClick={resetAll}>
                Quitar
              </button>
            </div>
          </div>
          {notice && (
            <Notice tone="info" onClose={() => setNotice(null)}>
              {notice}
            </Notice>
          )}
        </>
      ) : (
        <>
          <div className="toolbar">
            <div className="toolbar__info">
              <h2 className="visually-hidden">Páginas del PDF</h2>
              <p className="toolbar__title toolbar__file" title={source.file.name}>
                {source.file.name}
              </p>
              <p className="toolbar__meta">
                {formatPages(pageCount)} · {formatBytes(source.size)}
              </p>
            </div>
            <div className="toolbar__actions">
              <button
                className="btn btn--ghost btn--small"
                type="button"
                onClick={openPicker}
                disabled={busy}
              >
                Cambiar PDF
              </button>
              <button
                className="btn btn--quiet btn--small"
                type="button"
                onClick={resetAll}
                disabled={busy}
              >
                Quitar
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

          <div className="pickbar">
            <p className="pickbar__count" aria-live="polite">
              {selectedCount} de {formatPages(pageCount)}
            </p>
            <div className="pickbar__actions">
              <button
                className="btn btn--quiet btn--small"
                type="button"
                onClick={selectAll}
                disabled={busy || selectedCount === pageCount}
              >
                Todas
              </button>
              <button
                className="btn btn--quiet btn--small"
                type="button"
                onClick={selectNone}
                disabled={busy || selectedCount === 0}
              >
                Ninguna
              </button>
            </div>
          </div>

          <div
            className="pick-grid"
            role="group"
            aria-label="Páginas del PDF"
            tabIndex={0}
          >
            {source.pages?.map((page) => {
              const active = selected.has(page.index)

              return (
                <button
                  className={`pick-page${active ? ' is-selected' : ''}`}
                  type="button"
                  key={page.index}
                  aria-pressed={active}
                  aria-label={`Página ${page.index + 1}`}
                  onClick={() => toggleSelection(page.index)}
                  disabled={busy}
                >
                  <span className="pick-page__thumb">
                    {page.thumb ? (
                      <img src={page.thumb} alt="" draggable={false} />
                    ) : page.thumbFailed ? (
                      <span className="pick-page__fallback" aria-hidden="true">
                        <FileIcon size={20} />
                      </span>
                    ) : (
                      <span className="pick-page__skeleton" aria-hidden="true" />
                    )}
                    <span className="pick-page__check" aria-hidden="true">
                      {active && <CheckIcon size={14} />}
                    </span>
                  </span>
                  <span className="pick-page__number">{page.index + 1}</span>
                </button>
              )
            })}
          </div>

          <div className="mergebar">
            <div className={`mergebar__hint${selectedCount === 0 ? ' mergebar__hint--warn' : ''}`}>
              <InfoIcon />
              <p>
                {selectedCount === 0
                  ? 'Marca al menos una página para extraer.'
                  : `Se extraerán ${formatPages(selectedCount)} en su orden original.`}
              </p>
            </div>
            <button
              className={`btn btn--primary btn--merge${busy ? ' is-busy' : ''}`}
              type="button"
              onClick={handleExtract}
              disabled={!canExtract}
            >
              {busy ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Extrayendo…
                </>
              ) : (
                <>
                  {selectedCount > 0
                    ? `Extraer ${selectedCount === 1 ? '1 página' : `${selectedCount} páginas`}`
                    : 'Extraer páginas'}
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
