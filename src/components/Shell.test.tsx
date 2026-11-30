import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Header } from './Header'
import { Footer } from './Footer'
import { ToolPage } from './ToolPage'

describe('cabecera', () => {
  it('vuelve al hub desde el logo y desde Herramientas', () => {
    render(<Header onOpenFaq={() => undefined} />)

    expect(
      screen.getByRole('link', { name: /ZeroPDF, volver al inicio/i }),
    ).toHaveAttribute('href', '#/')
    expect(screen.getByRole('link', { name: 'Herramientas' })).toHaveAttribute(
      'href',
      '#/',
    )
  })

  it('avisa cuando se pulsa Preguntas', () => {
    const onOpenFaq = vi.fn()
    render(<Header onOpenFaq={onOpenFaq} />)

    fireEvent.click(screen.getByRole('button', { name: 'Preguntas' }))
    expect(onOpenFaq).toHaveBeenCalledOnce()
  })
})

describe('pie de página', () => {
  it('enlaza las tres herramientas', () => {
    render(<Footer />)

    expect(screen.getByRole('link', { name: 'Unir PDF' })).toHaveAttribute(
      'href',
      '#/unir-pdf',
    )
    expect(
      screen.getByRole('link', { name: 'Extraer páginas' }),
    ).toHaveAttribute('href', '#/extraer-paginas')
    expect(
      screen.getByRole('link', { name: 'Imágenes a PDF' }),
    ).toHaveAttribute('href', '#/imagenes-a-pdf')
  })
})

describe('marco de herramienta', () => {
  it('muestra el enlace de vuelta y el contenido', () => {
    render(
      <ToolPage title="Extraer páginas" description="Elige lo que sobra.">
        <p>Contenido de la herramienta</p>
      </ToolPage>,
    )

    expect(
      screen.getByRole('link', { name: /Todas las herramientas/i }),
    ).toHaveAttribute('href', '#/')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Extraer páginas' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Contenido de la herramienta')).toBeInTheDocument()
  })
})
