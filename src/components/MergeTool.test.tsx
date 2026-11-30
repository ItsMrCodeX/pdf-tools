import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MergeTool } from './MergeTool'
import { mergePdfs, readPdfInfo, renderPdfThumbnails } from '../lib/pdf'
import { MAX_BATCH_BYTES } from '../lib/files'
import { downloadBlob } from '../lib/download'

vi.mock('../lib/pdf', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/pdf')>()
  return {
    ...actual,
    readPdfInfo: vi.fn(),
    renderPdfThumbnails: vi.fn(),
    mergePdfs: vi.fn(),
  }
})

vi.mock('../lib/download', () => ({
  downloadBlob: vi.fn(() => 'blob:merge'),
}))

const mockRead = vi.mocked(readPdfInfo)
const mockThumbs = vi.mocked(renderPdfThumbnails)
const mockMerge = vi.mocked(mergePdfs)
const mockDownload = vi.mocked(downloadBlob)

function pdfFile(name = 'acta.pdf') {
  return new File(['contenido'], name, { type: 'application/pdf' })
}

function upload(files: File[]) {
  fireEvent.change(screen.getByLabelText('Elegir archivos PDF'), {
    target: { files },
  })
}

describe('herramienta Unir PDF', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockThumbs.mockResolvedValue(undefined)
    mockDownload.mockReturnValue('blob:merge')
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('empieza vacía y no ofrece unir', () => {
    render(<MergeTool />)

    expect(screen.getByText('Suelta tus PDFs aquí')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Unir/ }),
    ).not.toBeInTheDocument()
  })

  it('añade lo que cabe y avisa de lo que se queda fuera por tamaño', async () => {
    mockRead.mockResolvedValueOnce(1)
    render(<MergeTool />)
    const tooBig = {
      name: 'enorme.pdf',
      type: 'application/pdf',
      size: MAX_BATCH_BYTES + 1,
    } as File

    upload([pdfFile('ok.pdf'), tooBig])

    await waitFor(() => {
      expect(document.querySelector('.doc__meta')?.textContent).toContain(
        '1 página',
      )
    })
    expect(
      screen.getByText(/Un archivo se quedó fuera/i),
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.doc')).toHaveLength(1)
    expect(mockRead).toHaveBeenCalledOnce()
  })

  it('bloquea los controles mientras lee y mientras une', async () => {
    let finishRead: (pages: number) => void = () => undefined
    let finishMerge: (value: { blob: Blob; pages: number }) => void =
      () => undefined

    mockRead.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishRead = resolve
        }),
    )

    render(<MergeTool />)
    upload([pdfFile()])

    await screen.findByText('Leyendo PDF…')
    expect(screen.getByRole('button', { name: 'Añadir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Vaciar' })).toBeDisabled()

    await act(async () => {
      finishRead(2)
    })

    await waitFor(() => {
      expect(document.querySelector('.doc__meta')?.textContent).toContain(
        '2 páginas',
      )
    })
    mockMerge.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishMerge = resolve
        }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Unir 1 PDF' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Uniendo/ })).toBeDisabled()
    })
    expect(screen.getByRole('button', { name: 'Añadir' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Ver página 1 de acta.pdf' }),
    ).toBeDisabled()

    await act(async () => {
      finishMerge({
        blob: new Blob(['pdf'], { type: 'application/pdf' }),
        pages: 2,
      })
    })

    expect(
      await screen.findByText('Listo. Tu PDF ya está unido.'),
    ).toBeInTheDocument()
    expect(mockDownload).toHaveBeenCalledOnce()
  })

  it('no añade archivos a escondidas después del éxito', async () => {
    mockRead.mockResolvedValueOnce(1)
    mockMerge.mockResolvedValueOnce({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      pages: 1,
    })

    render(<MergeTool />)
    upload([pdfFile()])
    await waitFor(() => {
      expect(document.querySelector('.doc__meta')?.textContent).toContain(
        '1 página',
      )
    })
    fireEvent.click(screen.getByRole('button', { name: 'Unir 1 PDF' }))
    await screen.findByText('Listo. Tu PDF ya está unido.')

    upload([pdfFile('tarde.pdf')])

    expect(
      screen.getByText('Listo. Tu PDF ya está unido.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('tarde.pdf')).not.toBeInTheDocument()
    expect(mockRead).toHaveBeenCalledOnce()

    const tool = document.querySelector('.tool')
    expect(tool).not.toBeNull()
    fireEvent.drop(tool as Element, {
      dataTransfer: {
        files: [pdfFile('soltado.pdf')],
        types: ['Files'],
      },
    })

    expect(
      screen.getByText('Listo. Tu PDF ya está unido.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('soltado.pdf')).not.toBeInTheDocument()
    expect(mockRead).toHaveBeenCalledOnce()
  })

  it('muestra el fallo de unión, conserva los archivos y permite reintentar', async () => {
    mockRead.mockResolvedValueOnce(1)
    mockMerge
      .mockRejectedValueOnce(new Error('fallo de prueba'))
      .mockResolvedValueOnce({
        blob: new Blob(['pdf'], { type: 'application/pdf' }),
        pages: 1,
      })

    render(<MergeTool />)
    upload([pdfFile()])
    await waitFor(() => {
      expect(document.querySelector('.doc__meta')?.textContent).toContain(
        '1 página',
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Unir 1 PDF' }))

    expect(
      await screen.findByText(/La unión no salió bien/i),
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.doc')).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Unir 1 PDF' }))

    expect(
      await screen.findByText('Listo. Tu PDF ya está unido.'),
    ).toBeInTheDocument()
    expect(mockDownload).toHaveBeenCalledOnce()
    expect(mockMerge).toHaveBeenCalledTimes(2)
  })
})
