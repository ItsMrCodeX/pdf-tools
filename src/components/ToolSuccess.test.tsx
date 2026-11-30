import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ToolSuccess } from './ToolSuccess'

describe('resultado de una herramienta', () => {
  it('muestra el archivo, las páginas y el tamaño', () => {
    render(
      <ToolSuccess
        title="Listo. Tu PDF ya está unido."
        url="blob:prueba"
        fileName="acta-unido.pdf"
        pages={3}
        size={4096}
        onReset={() => undefined}
      />,
    )

    expect(screen.getByText('Listo. Tu PDF ya está unido.')).toBeInTheDocument()
    expect(screen.getByText('3 páginas · 4 KB')).toBeInTheDocument()
    expect(screen.getByText('acta-unido.pdf')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Descargar PDF' })).toHaveAttribute(
      'download',
      'acta-unido.pdf',
    )
  })

  it('permite empezar de nuevo', () => {
    const onReset = vi.fn()
    render(
      <ToolSuccess
        title="Listo."
        url="blob:prueba"
        fileName="imagenes.pdf"
        pages={2}
        size={2048}
        onReset={onReset}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Empezar con otros archivos/i }))
    expect(onReset).toHaveBeenCalledOnce()
  })
})
