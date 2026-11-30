import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from 'react'
import {
  buildOutputName,
  formatBytes,
  formatFiles,
  formatPageSelection,
  formatPages,
  formatRemovedPages,
} from '../lib/format'
import {
  MergeInputError,
  PdfReadError,
  mergePdfs,
  readPdfInfo,
  renderPagePreview,
  renderPdfThumbnails,
  type MergeSource,
} from '../lib/pdf'
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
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

type PageEntry = {
  index: number
  thumb: string | null
  thumbFailed: boolean
  removed: boolean
}

type Item = {
  id: string
  file: File
  size: number
  status: ItemStatus
  error: string | null
  pages: PageEntry[] | null
}

type MergeResult = {
  url: string
  name: string
  pages: number
  size: number
}

type PreviewState = {
  itemId: string
  pageIndex: number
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

function createPageEntries(count: number): PageEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    index,
    thumb: null,
    thumbFailed: false,
    removed: false,
  }))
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
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const itemsRef = useRef(items)

  const totalBytes = items.reduce((sum, item) => sum + item.size, 0)
  const includedPages = items.reduce(
    (sum, item) =>
      sum + (item.pages?.filter((page) => !page.removed).length ?? 0),
    0,
  )
  const removedPages = items.reduce(
    (sum, item) =>
      sum + (item.pages?.filter((page) => page.removed).length ?? 0),
    0,
  )
  const loadingCount = items.filter((item) => item.status === 'loading').length
  const brokenCount = items.filter((item) => item.status === 'error').length
  const canMerge =
    items.length > 0 &&
    includedPages > 0 &&
    !merging &&
    loadingCount === 0 &&
    brokenCount === 0

  const previewItem = preview
    ? items.find((item) => item.id === preview.itemId)
    : undefined
  const visiblePreviewPages =
    previewItem?.pages?.filter((page) => !page.removed) ?? []
  const previewPage = preview
    ? visiblePreviewPages.find((page) => page.index === preview.pageIndex)
    : undefined
  const previewPosition = previewPage
    ? visiblePreviewPages.findIndex((page) => page.index === previewPage.index)
    : -1
  const previousPreviewPage =
    previewPosition > 0 ? visiblePreviewPages[previewPosition - 1] : null
  const nextPreviewPage =
    previewPosition >= 0 && previewPosition < visiblePreviewPages.length - 1
      ? visiblePreviewPages[previewPosition + 1]
      : null
  const previewFile = previewItem?.file
  const previewIndex = previewPage?.index

  const closePreview = useCallback(() => {
    setPreview(null)
    setPreviewImage(null)
    setPreviewLoading(false)
    setPreviewFailed(false)
  }, [])

  const openPreview = useCallback(
    (itemId: string, pageIndex: number) => {
      const item = items.find((current) => current.id === itemId)
      const page = item?.pages?.find((current) => current.index === pageIndex)
      setPreviewImage(page?.thumb ?? null)
      setPreviewLoading(true)
      setPreviewFailed(false)
      setPreview({ itemId, pageIndex })
    },
    [items],
  )

  const navigatePreview = useCallback((page: PageEntry | null) => {
    if (!page) return
    setPreviewImage(page.thumb ?? null)
    setPreviewLoading(true)
    setPreviewFailed(false)
    setPreview((current) =>
      current ? { ...current, pageIndex: page.index } : current,
    )
  }, [])

  useEffect(() => {
    if (!result) return
    const url = result.url
    return () => URL.revokeObjectURL(url)
  }, [result])

  useEffect(() => {
    itemsRef.current = items
  }, [items])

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

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (preview && !dialog.open) {
      dialog.showModal()
    } else if (!preview && dialog.open) {
      dialog.close()
    }
  }, [preview])

  useEffect(() => {
    if (!previewFile || previewIndex === undefined) return

    let active = true

    renderPagePreview(previewFile, previewIndex)
      .then((image) => {
        if (active) {
          setPreviewImage(image)
          setPreviewFailed(false)
        }
      })
      .catch(() => {
        if (active) setPreviewFailed(true)
      })
      .finally(() => {
        if (active) setPreviewLoading(false)
      })

    return () => {
      active = false
    }
  }, [previewFile, previewIndex])

  useEffect(() => {
    if (!preview) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      navigatePreview(
        event.key === 'ArrowLeft' ? previousPreviewPage : nextPreviewPage,
      )
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [preview, previousPreviewPage, nextPreviewPage, navigatePreview])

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
        status: 'loading',
        error: null,
        pages: null,
      }))

      setItems((previous) => [...previous, ...fresh])

      for (const item of fresh) {
        readPdfInfo(item.file)
          .then((pageCount) => {
            setItems((previous) =>
              previous.map((current) =>
                current.id === item.id
                  ? {
                      ...current,
                      status: 'ready',
                      pages: createPageEntries(pageCount),
                    }
                  : current,
              ),
            )

            void renderPdfThumbnails(
              item.file,
              (pageIndex, thumbnail) => {
                setItems((previous) =>
                  previous.map((current) => {
                    if (current.id !== item.id || !current.pages) return current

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
                  }),
                )
              },
              () => !itemsRef.current.some((current) => current.id === item.id),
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

  const removeItem = useCallback(
    (id: string) => {
      setItems((previous) => previous.filter((item) => item.id !== id))
      setMergeError(null)
      if (preview?.itemId === id) closePreview()
    },
    [preview, closePreview],
  )

  const removePage = useCallback(
    (itemId: string, pageIndex: number) => {
      setItems((previous) =>
        previous.flatMap((item) => {
          if (item.id !== itemId || !item.pages) return [item]

          const pages = item.pages.map((page) =>
            page.index === pageIndex ? { ...page, removed: true } : page,
          )

          return pages.every((page) => page.removed)
            ? []
            : [{ ...item, pages }]
        }),
      )
      setMergeError(null)
      if (preview?.itemId === itemId && preview.pageIndex === pageIndex) {
        closePreview()
      }
    },
    [preview, closePreview],
  )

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
    closePreview()
    if (inputRef.current) inputRef.current.value = ''
  }, [closePreview])

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target
    if (files && files.length > 0) addFiles(files)
    event.target.value = ''
  }

  const handleRemovePreviewPage = () => {
    if (!previewItem || !previewPage) return
    removePage(previewItem.id, previewPage.index)
  }

  const handleMerge = async () => {
    if (!canMerge) return

    const sources: MergeSource[] = items
      .filter((item) => item.pages)
      .map((item) => ({
        file: item.file,
        pages: (item.pages ?? [])
          .filter((page) => !page.removed)
          .map((page) => page.index),
      }))
      .filter((source) => source.pages.length > 0)

    if (sources.length === 0) return

    setMergeError(null)
    setMerging(true)
    setProgress({ done: 0, total: sources.length })

    try {
      const { blob, pages } = await mergePdfs(sources, (done, total) => {
        setProgress({ done, total })
      })
      const name = buildOutputName(sources[0].file.name)
      const url = URL.createObjectURL(blob)

      setResult({ url, name, pages, size: blob.size })
      setItems([])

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
    <>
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
              aria-valuemax={progress.total}
              aria-valuenow={progress.done}
            >
              <span
                style={{
                  width: `${
                    progress.total > 0
                      ? (progress.done / progress.total) * 100
                      : 0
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
                  O búscalos en tu equipo. Luego puedes ordenarlos y quitar las
                  páginas que sobren.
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
                    {loadingCount > 0 ? (
                      'Leyendo los archivos…'
                    ) : (
                      <>
                        {formatPages(includedPages)} ·{' '}
                        {formatBytes(totalBytes)}
                        {removedPages > 0 && (
                          <>
                            {' '}
                            <span
                              className="toolbar__removed"
                              aria-label={`${formatPages(removedPages)} ${
                                removedPages === 1 ? 'quitada' : 'quitadas'
                              }`}
                            >
                              {formatRemovedPages(removedPages)}
                            </span>
                          </>
                        )}
                      </>
                    )}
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
                  const totalItemPages = item.pages?.length ?? 0
                  const keptItemPages =
                    item.pages?.filter((page) => !page.removed).length ?? 0

                  return (
                    <li
                      key={item.id}
                      className={`doc${draggingId === item.id ? ' doc--dragging' : ''}`}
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
                      <div className="doc__top">
                        <div
                          className="doc__drag"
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
                        >
                          <span
                            className="doc__order"
                            title="Arrastra para cambiar el orden"
                            aria-hidden="true"
                          >
                            {position}
                          </span>

                          <div className="doc__info">
                            <p className="doc__name" title={item.file.name}>
                              {item.file.name}
                            </p>
                            {item.status === 'error' ? (
                              <p className="doc__meta doc__meta--error">
                                {item.error}
                              </p>
                            ) : item.status === 'loading' ? (
                              <p className="doc__meta">Leyendo PDF…</p>
                            ) : (
                              <p className="doc__meta">
                                {formatPageSelection(
                                  keptItemPages,
                                  totalItemPages,
                                )}{' '}
                                · {formatBytes(item.size)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="doc__actions">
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
                            title="Quitar archivo"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </div>

                      {item.pages && item.pages.length > 0 && (
                        <div
                          className="doc__pages"
                          role="group"
                          aria-label={`Páginas de ${item.file.name}`}
                          tabIndex={0}
                        >
                          {item.pages
                            .filter((page) => !page.removed)
                            .map((page) => (
                              <div className="page" key={page.index}>
                                <button
                                  className="page__open"
                                  type="button"
                                  onClick={() =>
                                    openPreview(item.id, page.index)
                                  }
                                  disabled={merging}
                                  aria-label={`Ver página ${page.index + 1} de ${item.file.name}`}
                                  title={`Ver página ${page.index + 1}`}
                                >
                                  {page.thumb ? (
                                    <img
                                      src={page.thumb}
                                      alt=""
                                      draggable={false}
                                    />
                                  ) : page.thumbFailed ? (
                                    <span
                                      className="page__fallback"
                                      aria-hidden="true"
                                    >
                                      <FileIcon size={18} />
                                    </span>
                                  ) : (
                                    <span
                                      className="page__skeleton"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                                <div className="page__caption">
                                  <span
                                    className="page__number"
                                    aria-hidden="true"
                                  >
                                    {page.index + 1}
                                  </span>
                                  <button
                                    className="page__remove"
                                    type="button"
                                    onClick={() =>
                                      removePage(item.id, page.index)
                                    }
                                    disabled={merging}
                                    aria-label={`Quitar página ${page.index + 1} de ${item.file.name}`}
                                    title={`Quitar página ${page.index + 1}`}
                                  >
                                    <CloseIcon size={12} />
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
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
                    <p>
                      El orden de la lista es el del PDF final. Pulsa una página
                      para verla.
                    </p>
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

      <dialog
        ref={dialogRef}
        className="preview"
        aria-labelledby="preview-title"
        aria-describedby="preview-count"
        onClose={closePreview}
        onClick={(event) => {
          if (event.target === event.currentTarget) closePreview()
        }}
      >
        {previewItem && previewPage && (
          <div className="preview__panel">
            <header className="preview__head">
              <div className="preview__heading">
                <p className="preview__eyebrow">Vista previa</p>
                <h2 className="preview__title" id="preview-title">
                  {previewItem.file.name}
                </h2>
              </div>
              <button
                className="icon-btn preview__close"
                type="button"
                onClick={closePreview}
                aria-label="Cerrar vista previa"
                title="Cerrar"
              >
                <CloseIcon size={17} />
              </button>
            </header>

            <div className="preview__stage">
              <button
                className="preview__nav"
                type="button"
                onClick={() => navigatePreview(previousPreviewPage)}
                disabled={!previousPreviewPage}
                aria-label="Página anterior"
                title="Página anterior"
              >
                <ChevronLeftIcon />
              </button>

              <div className="preview__frame">
                {previewImage ? (
                  <img
                    className="preview__image"
                    src={previewImage}
                    alt={`Página ${previewPage.index + 1} de ${previewItem.file.name}`}
                    draggable={false}
                  />
                ) : previewFailed ? (
                  <p className="preview__error">
                    No se pudo cargar la vista de esta página.
                  </p>
                ) : (
                  <span
                    className="preview__skeleton"
                    aria-label="Cargando vista previa"
                  />
                )}
                {previewLoading && (
                  <span className="preview__loading" aria-hidden="true">
                    <span className="spinner spinner--dark" />
                  </span>
                )}
              </div>

              <button
                className="preview__nav"
                type="button"
                onClick={() => navigatePreview(nextPreviewPage)}
                disabled={!nextPreviewPage}
                aria-label="Página siguiente"
                title="Página siguiente"
              >
                <ChevronLeftIcon className="icon-flip" />
              </button>
            </div>

            <footer className="preview__foot">
              <p className="preview__count" id="preview-count">
                Página <strong>{previewPage.index + 1}</strong> de{' '}
                {previewItem.pages?.length ?? 1}
              </p>
              <button
                className="btn btn--ghost btn--small preview__remove"
                type="button"
                onClick={handleRemovePreviewPage}
              >
                <TrashIcon size={15} />
                Quitar esta página
              </button>
            </footer>
          </div>
        )}
      </dialog>
    </>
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
