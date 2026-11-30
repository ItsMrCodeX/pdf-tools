import { Brand } from './Brand'

export function Header({ onOpenFaq }: { onOpenFaq: () => void }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="site-nav" aria-label="Principal">
          <a className="site-nav__tools" href="#/">
            Herramientas
          </a>
          <button
            className="site-nav__faq"
            type="button"
            onClick={onOpenFaq}
          >
            Preguntas
          </button>
        </nav>
      </div>
    </header>
  )
}
