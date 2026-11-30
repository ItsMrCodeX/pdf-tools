// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  PDFArray,
  PDFDocument,
  PDFRawStream,
  decodePDFRawStream,
} from 'pdf-lib'
import {
  ImageInputError,
  extractPdfPages,
  imagesToPdf,
  mergePdfs,
  pdfReadErrorMessage,
} from './pdf'
import {
  corruptImageFile,
  jpegFile,
  landscapePngFile,
  pngFile,
  portraitJpegFile,
  testPdf,
} from '../test/fixtures'

async function pagesOf(blob: Blob) {
  const pdf = await PDFDocument.load(await blob.arrayBuffer())
  return pdf.getPages().map((page) => Math.round(page.getWidth()))
}

type ImageBox = {
  x: number
  y: number
  width: number
  height: number
}

async function imageBoxesOf(blob: Blob): Promise<ImageBox[]> {
  const pdf = await PDFDocument.load(await blob.arrayBuffer())
  const boxes: ImageBox[] = []

  for (const page of pdf.getPages()) {
    let content = ''
    const contents = page.node.Contents()
    const refs = contents instanceof PDFArray ? contents.asArray() : []

    for (const ref of refs) {
      const stream = pdf.context.lookup(ref)
      if (stream instanceof PDFRawStream) {
        content += new TextDecoder().decode(
          decodePDFRawStream(stream).decode(),
        )
      }
    }

    const translate = content.match(/1 0 0 1 ([-\d.]+) ([-\d.]+) cm/)
    const matrices = [
      ...content.matchAll(/([-\d.]+) 0 0 ([-\d.]+) 0 0 cm/g),
    ]
    matrices.sort(
      (a, b) =>
        Math.abs(Number(b[1]) * Number(b[2])) -
        Math.abs(Number(a[1]) * Number(a[2])),
    )
    const scale = matrices[0]

    if (!translate || !scale) {
      throw new Error('No se encontró la imagen en la página')
    }

    boxes.push({
      x: Number(translate[1]),
      y: Number(translate[2]),
      width: Number(scale[1]),
      height: Number(scale[2]),
    })
  }

  return boxes
}

describe('unir archivos', () => {
  it('respeta el orden de archivos y de páginas elegido', async () => {
    const first = await testPdf([500, 510], 'primero.pdf')
    const second = await testPdf([600, 610, 620], 'segundo.pdf')

    const { blob, pages } = await mergePdfs([
      { file: first, pages: [1, 0] },
      { file: second, pages: [2] },
    ])

    expect(pages).toBe(3)
    expect(await pagesOf(blob)).toEqual([510, 500, 620])
    expect(blob.type).toBe('application/pdf')
  })
})

describe('extraer páginas', () => {
  it('ordena, limpia y conserva el orden original', async () => {
    const source = await testPdf([500, 510, 520], 'acta.pdf')

    const { blob, pages } = await extractPdfPages(source, [2, 0, 2, 99])

    expect(pages).toBe(2)
    expect(await pagesOf(blob)).toEqual([500, 520])
  })

  it('devuelve un PDF válido con una sola página', async () => {
    const source = await testPdf([500, 510], 'acta.pdf')

    const { blob, pages } = await extractPdfPages(source, [1])

    expect(pages).toBe(1)
    expect(await pagesOf(blob)).toEqual([510])
  })
})

describe('imágenes a PDF', () => {
  it('crea una página A4 por imagen en el orden recibido', async () => {
    const { blob, pages } = await imagesToPdf([
      pngFile('primera.png'),
      jpegFile('segunda.jpg'),
    ])

    const pdf = await PDFDocument.load(await blob.arrayBuffer())
    const dimensions = pdf.getPages().map((page) => ({
      width: Math.round(page.getWidth()),
      height: Math.round(page.getHeight()),
    }))

    expect(pages).toBe(2)
    expect(dimensions).toEqual([
      { width: 595, height: 842 },
      { width: 595, height: 842 },
    ])
  })

  it('falla con el nombre de la imagen si el contenido no es válido', async () => {
    await expect(imagesToPdf([corruptImageFile('rota.png')])).rejects.toThrow(
      /rota\.png/,
    )

    try {
      await imagesToPdf([corruptImageFile('rota.png')])
    } catch (error) {
      expect(error).toBeInstanceOf(ImageInputError)
    }
  })

  it('respeta el orden y ajusta imágenes apaisadas y verticales sin recortar', async () => {
    const { blob } = await imagesToPdf([
      landscapePngFile('apaisada.png'),
      portraitJpegFile('vertical.jpg'),
    ])
    const boxes = await imageBoxesOf(blob)
    const pageWidth = 595.28
    const pageHeight = 841.89
    const margin = 24

    expect(boxes).toHaveLength(2)
    const [landscape, portrait] = boxes

    expect(landscape.width).toBeCloseTo(547.28, 1)
    expect(landscape.height).toBeCloseTo(273.64, 1)
    expect(landscape.x).toBeCloseTo(margin, 1)
    expect(landscape.y).toBeCloseTo((pageHeight - landscape.height) / 2, 1)

    expect(portrait.width).toBeCloseTo(396.94, 1)
    expect(portrait.height).toBeCloseTo(793.89, 1)
    expect(portrait.y).toBeCloseTo(margin, 1)
    expect(portrait.x).toBeCloseTo((pageWidth - portrait.width) / 2, 1)

    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(margin - 0.1)
      expect(box.y).toBeGreaterThanOrEqual(margin - 0.1)
      expect(box.x + box.width).toBeLessThanOrEqual(
        pageWidth - margin + 0.1,
      )
      expect(box.y + box.height).toBeLessThanOrEqual(
        pageHeight - margin + 0.1,
      )
    }
  })
})

describe('mensajes de lectura de PDF', () => {
  it('traduce los errores conocidos', () => {
    expect(pdfReadErrorMessage({ name: 'PasswordException' })).toBe(
      'Protegido con contraseña',
    )
    expect(pdfReadErrorMessage({ name: 'InvalidPDFException' })).toBe(
      'No parece un PDF válido',
    )
    expect(pdfReadErrorMessage(new Error('desconocido'))).toBe(
      'No se pudo leer el archivo',
    )
  })
})
