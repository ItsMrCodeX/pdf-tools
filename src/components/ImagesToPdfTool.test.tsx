import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ImagesToPdfTool } from './ImagesToPdfTool'
import { ImageInputError, imagesToPdf } from '../lib/pdf'
import { MAX_BATCH_BYTES } from '../lib/files'
import { downloadBlob } from '../lib/download'

vi.mock('../lib/pdf', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/pdf')>()
  return {
    ...actual,
    imagesToPdf: vi.fn(),
  }
})

vi.mock('../lib/download', () => ({
  downloadBlob: vi.fn(() => 'blob:resultado'),
}))

const mockImagesToPdf = vi.mocked(imagesToPdf)
const mockDownload = vi.mocked(downloadBlob)

function imageFile(name: string, type = 'image/jpeg') {
  return new File(['imagen'], name, { type })
}

function upload(files: File[]) {
  fireEvent.change(screen.getByLabelText('Elegir imágenes'), {
    target: { files },
  })
}

describe('herramienta Imágenes a PDF', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDownload.mockReturnValue('blob:resultado')
    let objectUrls = 0
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => {
        objectUrls += 1
        return `blob:preview-${objectUrls}`
      }),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('empieza vacía y no ofrece crear sin imágenes', () => {
    render(<ImagesToPdfTool />)

    expect(screen.getByText('Suelta tus imágenes aquí')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Crear PDF' }),
    ).not.toBeInTheDocument()
  })

  it('rechaza archivos que no son JPG ni PNG', async () => {
    render(<ImagesToPdfTool />)
    upload([new File(['texto'], 'notas.txt', { type: 'text/plain' })])

    expect(
      await screen.findByText(/Solo entran JPG y PNG/i),
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.image-row')).toHaveLength(0)
  })

  it('añade lo que cabe y avisa de lo que se queda fuera por tamaño', async () => {
    render(<ImagesToPdfTool />)
    const tooBig = {
      name: 'enorme.jpg',
      type: 'image/jpeg',
      size: MAX_BATCH_BYTES + 1,
    } as File

    upload([imageFile('ok.jpg'), tooBig])

    expect(await screen.findByText('1 imagen')).toBeInTheDocument()
    expect(
      screen.getByText(/Un archivo se quedó fuera/i),
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.image-row')).toHaveLength(1)
  })

  it('añade, reordena y quita imágenes', async () => {
    const { container } = render(<ImagesToPdfTool />)
    upload([
      imageFile('foto.jpg', 'image/jpeg'),
      imageFile('captura.png', 'image/png'),
    ])

    await screen.findByText('2 imágenes')
    const names = () =>
      [...container.querySelectorAll('.image-row__name')].map(
        (node) => node.textContent,
      )

    expect(names()).toEqual(['foto.jpg', 'captura.png'])

    fireEvent.click(
      screen.getByRole('button', { name: 'Mover foto.jpg hacia abajo' }),
    )
    expect(names()).toEqual(['captura.png', 'foto.jpg'])

    fireEvent.click(screen.getByRole('button', { name: 'Quitar captura.png' }))
    expect(names()).toEqual(['foto.jpg'])
  })

  it('bloquea los controles mientras crea el PDF y muestra el resultado', async () => {
    let finish: (value: { blob: Blob; pages: number }) => void = () => undefined
    mockImagesToPdf.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )

    render(<ImagesToPdfTool />)
    upload([imageFile('foto.jpg')])
    await screen.findByText('1 imagen')
    fireEvent.click(screen.getByRole('button', { name: 'Crear PDF' }))

    expect(
      screen.getByRole('button', { name: 'Añadir' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Vaciar' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Quitar foto.jpg' }),
    ).toBeDisabled()

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Creando PDF/ }),
      ).toBeDisabled()
    })

    finish({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      pages: 1,
    })

    expect(
      await screen.findByText('Listo. Tu PDF ya está creado.'),
    ).toBeInTheDocument()
    expect(mockDownload).toHaveBeenCalledOnce()

    upload([imageFile('tarde.jpg')])

    expect(
      screen.getByText('Listo. Tu PDF ya está creado.'),
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.image-row')).toHaveLength(0)
    expect(mockImagesToPdf).toHaveBeenCalledOnce()
  })

  it('conserva la lista y avisa si una imagen no se puede interpretar', async () => {
    mockImagesToPdf.mockRejectedValueOnce(
      new ImageInputError('rota.png', 'El archivo no es una imagen válida.'),
    )

    render(<ImagesToPdfTool />)
    upload([imageFile('rota.png', 'image/png')])
    await screen.findByText('1 imagen')
    fireEvent.click(screen.getByRole('button', { name: 'Crear PDF' }))

    expect(
      await screen.findByText(/No se pudo leer «rota\.png»/i),
    ).toBeInTheDocument()
    expect(screen.getByText('rota.png')).toBeInTheDocument()
    expect(
      screen.queryByText('Listo. Tu PDF ya está creado.'),
    ).not.toBeInTheDocument()

    mockImagesToPdf.mockResolvedValueOnce({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      pages: 1,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear PDF' }))

    expect(
      await screen.findByText('Listo. Tu PDF ya está creado.'),
    ).toBeInTheDocument()
    expect(mockDownload).toHaveBeenCalledOnce()
  })
})
