import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'

const scrollSpy = vi.fn()

describe('aplicación y navegación', () => {
  beforeEach(() => {
    window.location.hash = '#/'
    scrollSpy.mockClear()
    Object.defineProperty(window, 'scrollTo', {
      configurable: true,
      value: vi.fn(),
    })
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollSpy,
    })
  })

  it('cambia de ruta, actualiza el título y mantiene las preguntas', async () => {
    render(<App />)

    await waitFor(() => {
      expect(document.title).toBe('ZeroPDF · herramientas PDF gratis')
    })
    expect(
      screen.getByRole('heading', { level: 1, name: /Todo para tus PDF/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /Lo que casi todos preguntan/i }),
    ).toBeInTheDocument()

    act(() => {
      window.location.hash = '#/extraer-paginas'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    await waitFor(() => {
      expect(document.title).toBe('Extraer páginas · ZeroPDF')
    })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Extraer páginas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /Lo que casi todos preguntan/i }),
    ).toBeInTheDocument()

    act(() => {
      window.location.hash = '#/no-existe'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    await waitFor(() => {
      expect(document.title).toBe('ZeroPDF · herramientas PDF gratis')
    })
    expect(
      screen.getByRole('heading', { level: 1, name: /Todo para tus PDF/i }),
    ).toBeInTheDocument()
  })

  it('lleva el foco a las preguntas al pulsar el enlace', async () => {
    render(<App />)
    const trigger = screen.getByRole('button', { name: 'Preguntas' })

    fireEvent.click(trigger)

    const heading = screen.getByRole('heading', {
      name: /Lo que casi todos preguntan/i,
    })
    await waitFor(() => {
      expect(document.activeElement).toBe(heading)
    })
    expect(scrollSpy).toHaveBeenCalled()
  })

  it('mantiene las preguntas en las cuatro rutas', async () => {
    render(<App />)

    const routes = [
      { hash: '#/unir-pdf', heading: 'Unir PDF' },
      { hash: '#/extraer-paginas', heading: 'Extraer páginas' },
      { hash: '#/imagenes-a-pdf', heading: 'Imágenes a PDF' },
      { hash: '#/', heading: /Todo para tus PDF/i },
    ]

    for (const route of routes) {
      act(() => {
        window.location.hash = route.hash
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })

      await screen.findByRole('heading', {
        level: 1,
        name: route.heading,
      })
      expect(
        screen.getByRole('heading', { name: /Lo que casi todos preguntan/i }),
      ).toBeInTheDocument()
    }
  })
})
