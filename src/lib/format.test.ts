import { describe, expect, it } from 'vitest'
import {
  IMAGES_OUTPUT_NAME,
  buildExtractedName,
  buildOutputName,
  formatPages,
} from './format'

describe('formato de páginas y nombres', () => {
  it('usa singular y plural al contar páginas', () => {
    expect(formatPages(1)).toBe('1 página')
    expect(formatPages(8)).toBe('8 páginas')
  })

  it('limpia los caracteres que no valen en un nombre de archivo', () => {
    expect(buildOutputName('factura: mayo/2026.pdf')).toBe(
      'factura mayo 2026-unido.pdf',
    )
    expect(buildOutputName('.pdf')).toBe('documento-unido.pdf')
  })

  it('nombra la extracción a partir del PDF de origen', () => {
    expect(buildExtractedName('acta: mayo.pdf')).toBe('acta mayo-paginas.pdf')
    expect(buildExtractedName('.pdf')).toBe('documento-paginas.pdf')
  })

  it('recorta el nombre base a 64 caracteres', () => {
    const longName = `${'a'.repeat(80)}.pdf`
    const result = buildExtractedName(longName)

    expect(result).toBe(`${'a'.repeat(64)}-paginas.pdf`)
  })

  it('usa un nombre fijo para el PDF de imágenes', () => {
    expect(IMAGES_OUTPUT_NAME).toBe('imagenes.pdf')
  })
})
