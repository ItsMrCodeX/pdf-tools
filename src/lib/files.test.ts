import { describe, expect, it } from 'vitest'
import {
  MAX_BATCH_BYTES,
  MAX_BATCH_FILES,
  MAX_SINGLE_PDF_BYTES,
  acceptWithinLimits,
  fitsSinglePdf,
  isJpegFile,
  isPdfFile,
  isPngFile,
  pickFirstPdf,
} from './files'

type FakeFile = { name: string; type: string; size: number }

function fake(name: string, type: string, size = 10): FakeFile {
  return { name, type, size }
}

describe('tipos de archivo', () => {
  it('reconoce PDFs por tipo o extensión', () => {
    expect(isPdfFile(fake('acta.pdf', ''))).toBe(true)
    expect(isPdfFile(fake('ACTA.PDF', 'application/octet-stream'))).toBe(true)
    expect(isPdfFile(fake('contrato', 'application/pdf'))).toBe(true)
    expect(isPdfFile(fake('foto.png', 'image/png'))).toBe(false)
  })

  it('trata .jpg y .jpeg como JPG', () => {
    expect(isJpegFile(fake('foto.jpg', ''))).toBe(true)
    expect(isJpegFile(fake('foto.jpeg', ''))).toBe(true)
    expect(isJpegFile(fake('foto.JPEG', 'application/octet-stream'))).toBe(true)
    expect(isJpegFile(fake('foto.png', 'image/png'))).toBe(false)
  })

  it('reconoce PNG por tipo o extensión', () => {
    expect(isPngFile(fake('captura.png', ''))).toBe(true)
    expect(isPngFile(fake('captura', 'image/png'))).toBe(true)
    expect(isPngFile(fake('foto.webp', 'image/webp'))).toBe(false)
  })
})

describe('reparto de lotes', () => {
  it('acepta todos los archivos mientras quepan', () => {
    const result = acceptWithinLimits(
      [fake('a.pdf', 'application/pdf', 10), fake('b.pdf', 'application/pdf', 20)],
      0,
      0,
    )

    expect(result.accepted.map((file) => file.name)).toEqual(['a.pdf', 'b.pdf'])
    expect(result.skipped).toBe(0)
  })

  it('corta por número de archivos', () => {
    const items = [fake('a.pdf', 'application/pdf'), fake('b.pdf', 'application/pdf')]
    const result = acceptWithinLimits(items, MAX_BATCH_FILES - 1, 0)

    expect(result.accepted.map((file) => file.name)).toEqual(['a.pdf'])
    expect(result.skipped).toBe(1)
  })

  it('corta por peso total', () => {
    const items = [
      fake('a.pdf', 'application/pdf', MAX_BATCH_BYTES - 100),
      fake('b.pdf', 'application/pdf', 200),
    ]
    const result = acceptWithinLimits(items, 0, 0)

    expect(result.accepted.map((file) => file.name)).toEqual(['a.pdf'])
    expect(result.skipped).toBe(1)
  })

  it('usa el tamaño acumulado que ya existe', () => {
    const result = acceptWithinLimits(
      [fake('a.pdf', 'application/pdf', 100)],
      0,
      MAX_BATCH_BYTES - 50,
    )

    expect(result.accepted).toHaveLength(0)
    expect(result.skipped).toBe(1)
  })
})

describe('selección de un solo PDF', () => {
  it('elige el primer PDF aunque haya otros archivos delante', () => {
    const files = [
      fake('nota.txt', 'text/plain'),
      fake('foto.jpg', 'image/jpeg'),
      fake('acta.pdf', 'application/pdf'),
      fake('otro.pdf', 'application/pdf'),
    ]

    expect(pickFirstPdf(files)?.name).toBe('acta.pdf')
  })

  it('devuelve null si no hay ningún PDF', () => {
    expect(pickFirstPdf([fake('nota.txt', 'text/plain')])).toBeNull()
  })

  it('rechaza un PDF que supera el límite de 200 MB', () => {
    expect(fitsSinglePdf({ size: MAX_SINGLE_PDF_BYTES })).toBe(true)
    expect(fitsSinglePdf({ size: MAX_SINGLE_PDF_BYTES + 1 })).toBe(false)
  })
})
