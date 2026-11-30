import { TOOLS } from '../lib/catalog'
import { ArrowRightIcon } from './icons'
import { ToolArt } from './HubArt'

export function Hub() {
  return (
    <section className="hub" aria-labelledby="hub-title">
      <h2 className="visually-hidden" id="hub-title">
        Herramientas disponibles
      </h2>
      <div className="hub__grid">
        {TOOLS.map((tool, index) => (
          <a
            className="hub-card"
            href={tool.path}
            key={tool.id}
            aria-label={`Abrir ${tool.title}`}
          >
            <span className="hub-card__top">
              <ToolArt id={tool.id} className="hub-card__art" />
              <span className="hub-card__index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
            </span>
            <span className="hub-card__category">{tool.category}</span>
            <span className="hub-card__title">{tool.title}</span>
            <span className="hub-card__description">{tool.cardDescription}</span>
            <span className="hub-card__cta">
              Abrir herramienta
              <ArrowRightIcon size={16} />
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
