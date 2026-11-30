import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { HomePage } from '../pages/HomePage'

describe('portada', () => {
  it('muestra las tres herramientas y no el combinador embebido', () => {
    render(<HomePage />)

    expect(
      screen.getByRole('heading', { level: 1, name: /Todo para tus PDF/i }),
    ).toBeInTheDocument()

    expect(screen.getByRole('link', { name: /Unir PDF/i })).toHaveAttribute(
      'href',
      '#/unir-pdf',
    )
    expect(
      screen.getByRole('link', { name: /Extraer páginas/i }),
    ).toHaveAttribute('href', '#/extraer-paginas')
    expect(
      screen.getByRole('link', { name: /Imágenes a PDF/i }),
    ).toHaveAttribute('href', '#/imagenes-a-pdf')

    expect(screen.queryByText(/Suelta tus PDFs aquí/i)).not.toBeInTheDocument()
  })

  it('explica que la suite es gratis', () => {
    render(<HomePage />)

    expect(screen.getByText(/Suite PDF · gratis/i)).toBeInTheDocument()
    expect(screen.getByText(/sin pagar nada/i)).toBeInTheDocument()
  })
})
