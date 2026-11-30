import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export type PdfProbe = {
  pages: number
  thumb: string | null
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

function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsLoader) {
    pdfjsLoader = import('pdfjs-dist').then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
      return pdfjs
    })
  }
  return pdfjsLoader
}

export async function probePdf(file: File): Promise<PdfProbe> {
  const pdfjs = await loadPdfjs()
  const data = new Uint8Array(await file.arrayBuffer())
  const task = pdfjs.getDocument({ data })

  try {
    const doc = await task.promise
    let thumb: string | null = null
    try {
      thumb = await renderFirstPage(doc)
    } catch {
      thumb = null
    }
    return { pages: doc.numPages, thumb }
  } catch (error) {
    throw describeReadFailure(error)
  } finally {
    await task.destroy().catch(() => undefined)
  }
}

async function renderFirstPage(doc: PDFDocumentProxy): Promise<string | null> {
  const page = await doc.getPage(1)

  try {
    const base = page.getViewport({ scale: 1 })
    if (!base.width || !base.height) return null

    const scale = Math.min(180 / base.width, 240 / base.height, 2)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))

    await page.render({
      canvas,
      viewport,
      background: '#ffffff',
    }).promise

    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    page.cleanup()
  }
}

export async function mergePdfs(
  files: File[],
  onStep?: (done: number, total: number) => void,
): Promise<{ blob: Blob; pages: number }> {
  const { PDFDocument } = await import('pdf-lib')
  const output = await PDFDocument.create()
  let totalPages = 0

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index]

    try {
      const source = await PDFDocument.load(await file.arrayBuffer(), {
        updateMetadata: false,
      })
      const copied = await output.copyPages(source, source.getPageIndices())
      copied.forEach((page) => output.addPage(page))
      totalPages += copied.length
    } catch (error) {
      throw new MergeInputError(file.name, describeMergeFailure(error))
    }

    onStep?.(index + 1, files.length)
    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  output.setProducer('fajo')
  output.setCreator('fajo · unir PDF')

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
