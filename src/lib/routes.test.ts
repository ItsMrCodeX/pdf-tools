import { describe, expect, it } from 'vitest'
import { HOME_TITLE, routeFromHash, titleForRoute } from './routes'

describe('rutas del hub y las herramientas', () => {
  it('trata la portada vacía como inicio', () => {
    expect(routeFromHash('')).toBe('home')
    expect(routeFromHash('#')).toBe('home')
    expect(routeFromHash('#/')).toBe('home')
  })

  it('reconoce cada herramienta con o sin barra final', () => {
    expect(routeFromHash('#/unir-pdf')).toBe('merge')
    expect(routeFromHash('#/unir-pdf/')).toBe('merge')
    expect(routeFromHash('#/extraer-paginas')).toBe('extract')
    expect(routeFromHash('#/imagenes-a-pdf/')).toBe('images')
  })

  it('cae en el hub ante una ruta desconocida', () => {
    expect(routeFromHash('#/no-existe')).toBe('home')
    expect(routeFromHash('#/unir-pdf/algo')).toBe('home')
  })

  it('da un título propio a cada pantalla', () => {
    expect(titleForRoute('home')).toBe(HOME_TITLE)
    expect(titleForRoute('merge')).toBe('Unir PDF · ZeroPDF')
    expect(titleForRoute('extract')).toBe('Extraer páginas · ZeroPDF')
    expect(titleForRoute('images')).toBe('Imágenes a PDF · ZeroPDF')
  })
})
