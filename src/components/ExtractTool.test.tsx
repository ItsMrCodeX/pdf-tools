import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ExtractTool } from './ExtractTool'
import { PdfReadError, extractPdfPages, readPdfInfo, renderPdfThumbnails } from '../lib/pdf'
import { MAX_SINGLE_PDF_BYTES } from '../lib/files'
import { downloadBlob } from '../lib/download'

vi.mock('../lib/pdf', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/pdf')>()
  return {
    ...actual,
    readPdfInfo: vi.fn(),
    renderPdfThumbnails: vi.fn(),
    extractPdfPages: vi.fn(),
  }
})

vi.mock('../lib/download', () => ({
  downloadBlob: vi.fn(() => 'blob:resultado'),
}))

const mockRead = vi.mocked(readPdfInfo)
const mockThumbs = vi.mocked(renderPdfThumbnails)
const mockExtract = vi.mocked(extractPdfPages)
const mockDownload = vi.mocked(downloadBlob)

function pdfFile(name = 'acta.pdf') {
  return new File(['contenido'], name, { type: 'application/pdf' })
}

function upload(files: File[]) {
  fireEvent.change(screen.getByLabelText('Elegir un PDF'), {
    target: { files },
  })
}

async function loadThreePages() {
  upload([pdfFile()])
  await screen.findByRole('button', { name: 'Página 3' })
}

describe('herramienta Extraer páginas', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRead.mockResolvedValue(3)
    mockThumbs.mockResolvedValue(undefined)
    mockDownload.mockReturnValue('blob:resultado')
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('empieza vacía y no ofrece extraer', () => {
    render(<ExtractTool />)

    expect(screen.getByText('Suelta un PDF aquí')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Extraer/ }),
    ).not.toBeInTheDocument()
  })

  it('rechaza un PDF que supera 200 MB con un aviso', async () => {
    render(<ExtractTool />)
    const tooBig = {
      name: 'enorme.pdf',
      type: 'application/pdf',
      size: MAX_SINGLE_PDF_BYTES + 1,
    } as File

    upload([tooBig])

    expect(
      await screen.findByText(/El PDF supera los 200 MB/),
    ).toBeInTheDocument()
    expect(mockRead).not.toHaveBeenCalled()
  })

  it('marca todo al cargar y permite quitar la selección', async () => {
    render(<ExtractTool />)
    await loadThreePages()

    const pages = screen.getAllByRole('button', { name: /^Página \d$/ })
    expect(pages).toHaveLength(3)
    pages.forEach((page) => expect(page).toHaveAttribute('aria-pressed', 'true'))

    fireEvent.click(pages[1])
    expect(pages[1]).toHaveAttribute('aria-pressed', 'false')
    expect(pages[0]).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(pages[1])
    expect(pages[1]).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Ninguna' }))
    pages.forEach((page) => expect(page).toHaveAttribute('aria-pressed', 'false'))
    expect(
      screen.getByRole('button', { name: 'Extraer páginas' }),
    ).toBeDisabled()
    expect(
      screen.getByText('Marca al menos una página para extraer.'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Todas' }))
    pages.forEach((page) => expect(page).toHaveAttribute('aria-pressed', 'true'))
  })

  it('avisa si se sueltan varios archivos y usa el primer PDF', async () => {
    render(<ExtractTool />)
    upload([pdfFile('primero.pdf'), pdfFile('segundo.pdf')])
    await screen.findByRole('button', { name: 'Página 1' })

    expect(
      screen.getByText(/Solo se procesa un PDF a la vez/i),
    ).toBeInTheDocument()
    expect(screen.getByText('primero.pdf')).toBeInTheDocument()
  })

  it('muestra el error con el nombre del archivo y permite elegir otro', async () => {
    mockRead.mockRejectedValueOnce(new PdfReadError('No parece un PDF válido'))
    render(<ExtractTool />)
    upload([pdfFile('roto.pdf')])

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('No se pudo abrir el PDF')).toBeInTheDocument()
    expect(within(alert).getByText('roto.pdf')).toBeInTheDocument()
    expect(within(alert).getByText('No parece un PDF válido')).toBeInTheDocument()
    expect(
      within(alert).getByRole('button', { name: 'Elegir otro PDF' }),
    ).toBeInTheDocument()
  })

  it('si el primer PDF falla no prueba el segundo y conserva el aviso', async () => {
    mockRead.mockRejectedValueOnce(new PdfReadError('No parece un PDF válido'))
    render(<ExtractTool />)
    upload([pdfFile('roto.pdf'), pdfFile('bueno.pdf')])

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('roto.pdf')).toBeInTheDocument()
    expect(
      screen.getByText(/Solo se procesa un PDF a la vez/i),
    ).toBeInTheDocument()
    expect(
      screen.queryAllByRole('button', { name: /^Página \d$/ }),
    ).toHaveLength(0)
    expect(mockRead).toHaveBeenCalledOnce()
  })

  it('permite reintentar el mismo PDF tras un fallo', async () => {
    mockRead
      .mockRejectedValueOnce(new PdfReadError('No parece un PDF válido'))
      .mockResolvedValueOnce(2)
    render(<ExtractTool />)
    upload([pdfFile('roto.pdf')])

    const alert = await screen.findByRole('alert')
    fireEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByRole('button', { name: 'Página 2' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(mockRead).toHaveBeenCalledTimes(2)
  })

  it('bloquea la selección y el archivo mientras extrae, y muestra el resultado', async () => {
    let finish: (value: { blob: Blob; pages: number }) => void = () => undefined
    mockExtract.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )

    render(<ExtractTool />)
    await loadThreePages()
    fireEvent.click(screen.getByRole('button', { name: /^Extraer/ }))

    expect(
      screen.getByRole('button', { name: 'Cambiar PDF' }),
    ).toBeDisabled()
    screen
      .getAllByRole('button', { name: /^Página \d$/ })
      .forEach((page) => expect(page).toBeDisabled())

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Extrayendo/ })).toBeDisabled()
    })

    finish({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      pages: 3,
    })

    expect(
      await screen.findByText('Listo. Aquí tienes tus páginas.'),
    ).toBeInTheDocument()
    expect(mockDownload).toHaveBeenCalledOnce()

    upload([pdfFile('tarde.pdf')])

    expect(
      screen.getByText('Listo. Aquí tienes tus páginas.'),
    ).toBeInTheDocument()
    expect(
      screen.queryAllByRole('button', { name: /^Página \d$/ }),
    ).toHaveLength(0)
    expect(mockRead).toHaveBeenCalledOnce()
  })
})
