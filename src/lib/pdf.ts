import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export type MergeSource = {
  file: File
  pages: number[]
}

export class PdfReadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PdfReadError'
  }
}

export class MergeInputError extends Error {
  readonly fileName: string
  readonly reason: string

  constructor(fileName: string, reason: string) {
    super(reason)
    this.name = 'MergeInputError'
    this.fileName = fileName
    this.reason = reason
  }
}

type PdfjsModule = typeof import('pdfjs-dist')

let pdfjsLoader: Promise<PdfjsModule> | undefined
let thumbnailQueue: Promise<void> = Promise.resolve()

function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsLoader) {
    pdfjsLoader = import('pdfjs-dist').then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
      return pdfjs
    })
  }
  return pdfjsLoader
}

async function openDocument(file: File) {
  const pdfjs = await loadPdfjs()
  const data = new Uint8Array(await file.arrayBuffer())
  const task = pdfjs.getDocument({ data })

  try {
    const doc = await task.promise
    return { doc, task }
  } catch (error) {
    await task.destroy().catch(() => undefined)
    throw error
  }
}

export async function readPdfInfo(file: File): Promise<number> {
  let task: Awaited<ReturnType<typeof openDocument>>['task'] | undefined

  try {
    const opened = await openDocument(file)
    task = opened.task
    if (opened.doc.numPages < 1) {
      throw new PdfReadError('El documento no tiene páginas')
    }
    return opened.doc.numPages
  } catch (error) {
    if (error instanceof PdfReadError) throw error
    throw describeReadFailure(error)
  } finally {
    await task?.destroy().catch(() => undefined)
  }
}

export function renderPdfThumbnails(
  file: File,
  onThumbnail: (pageIndex: number, thumbnail: string | null) => void,
  isCancelled?: () => boolean,
): Promise<void> {
  const run = async () => {
    if (isCancelled?.()) return

    let task: Awaited<ReturnType<typeof openDocument>>['task'] | undefined

    try {
      const opened = await openDocument(file)
      task = opened.task
      const { doc } = opened

      for (let index = 0; index < doc.numPages; index += 1) {
        if (isCancelled?.()) return

        let thumbnail: string | null = null
        try {
          thumbnail = await renderPage(doc, index + 1, 160, 220)
        } catch {
          thumbnail = null
        }

        if (isCancelled?.()) return
        onThumbnail(index, thumbnail)

        if (index % 2 === 1) {
          await new Promise((resolve) => setTimeout(resolve, 0))
        }
      }
    } catch {
      // The page count is already known. If previews fail, the merge can go on.
    } finally {
      await task?.destroy().catch(() => undefined)
    }
  }

  const queued = thumbnailQueue.then(run, run)
  thumbnailQueue = queued.catch(() => undefined)
  return thumbnailQueue
}

export async function renderPagePreview(
  file: File,
  pageIndex: number,
): Promise<string> {
  let task: Awaited<ReturnType<typeof openDocument>>['task'] | undefined

  try {
    const opened = await openDocument(file)
    task = opened.task
    return await renderPage(opened.doc, pageIndex + 1, 900, 1200, 0.88)
  } finally {
    await task?.destroy().catch(() => undefined)
  }
}

async function renderPage(
  doc: PDFDocumentProxy,
  pageNumber: number,
  maxWidth: number,
  maxHeight: number,
  quality = 0.8,
): Promise<string> {
  const page = await doc.getPage(pageNumber)

  try {
    const base = page.getViewport({ scale: 1 })
    if (!base.width || !base.height) {
      throw new Error('La página no tiene dimensiones')
    }

    const scale = Math.min(maxWidth / base.width, maxHeight / base.height, 2)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))

    await page.render({
      canvas,
      viewport,
      background: '#ffffff',
    }).promise

    return canvas.toDataURL('image/jpeg', quality)
  } finally {
    page.cleanup()
  }
}

export async function mergePdfs(
  sources: MergeSource[],
  onStep?: (done: number, total: number) => void,
): Promise<{ blob: Blob; pages: number }> {
  const { PDFDocument } = await import('pdf-lib')
  const output = await PDFDocument.create()
  let totalPages = 0

  for (let index = 0; index < sources.length; index += 1) {
    const source = sources[index]

    try {
      const document = await PDFDocument.load(await source.file.arrayBuffer(), {
        updateMetadata: false,
      })
      const copied = await output.copyPages(document, source.pages)
      copied.forEach((page) => output.addPage(page))
      totalPages += copied.length
    } catch (error) {
      throw new MergeInputError(source.file.name, describeMergeFailure(error))
    }

    onStep?.(index + 1, sources.length)
    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  output.setProducer('ZeroPDF')
  output.setCreator('ZeroPDF · unir PDF')

  const bytes = await output.save()
  return {
    blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
    pages: totalPages,
  }
}

function describeReadFailure(error: unknown): PdfReadError {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name: unknown }).name)
      : ''

  if (name === 'PasswordException') {
    return new PdfReadError('Protegido con contraseña')
  }

  if (name === 'InvalidPDFException') {
    return new PdfReadError('No parece un PDF válido')
  }

  return new PdfReadError('No se pudo leer el archivo')
}

function describeMergeFailure(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : ''

  if (message.includes('encrypt') || message.includes('password')) {
    return 'Está protegido con contraseña.'
  }

  if (
    message.includes('parse') ||
    message.includes('invalid') ||
    message.includes('header')
  ) {
    return 'El archivo no parece un PDF válido.'
  }

  return 'No se pudo leer el archivo.'
}
