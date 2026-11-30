import type { ReactNode } from 'react'

export function ToolPage({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="tool-page">
      <div className="container tool-page__inner">
        <a className="back-link" href="#/">
          <span aria-hidden="true">←</span> Todas las herramientas
        </a>
        <div className="tool-page__head">
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            Herramienta PDF · gratis
          </p>
          <h1>{title}</h1>
          <p className="tool-page__lede">{description}</p>
        </div>
        {children}
      </div>
    </section>
  )
}
