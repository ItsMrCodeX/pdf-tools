import { describe, expect, it } from 'vitest'
import { TOOLS } from './catalog'

describe('catálogo de herramientas', () => {
  it('tiene las tres herramientas disponibles', () => {
    expect(TOOLS).toHaveLength(3)
    expect(TOOLS.map((tool) => tool.title)).toEqual([
      'Unir PDF',
      'Extraer páginas',
      'Imágenes a PDF',
    ])
  })

  it('no repite rutas ni identificadores', () => {
    expect(new Set(TOOLS.map((tool) => tool.id)).size).toBe(TOOLS.length)
    expect(new Set(TOOLS.map((tool) => tool.path)).size).toBe(TOOLS.length)
  })

  it('cada tarjeta tiene texto propio', () => {
    TOOLS.forEach((tool) => {
      expect(tool.category.length).toBeGreaterThan(0)
      expect(tool.cardDescription.length).toBeGreaterThan(20)
      expect(tool.pageDescription.length).toBeGreaterThan(30)
      expect(tool.documentTitle).toContain('ZeroPDF')
    })
  })
})
