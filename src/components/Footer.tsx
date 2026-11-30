import { TOOLS } from '../lib/catalog'
import { Brand } from './Brand'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer__top">
        <div className="footer__brand">
          <Brand className="brand--footer" />
          <p>Para papeles que no deberían darte trabajo.</p>
        </div>
        <nav className="footer__nav" aria-label="Pie de página">
          {TOOLS.map((tool) => (
            <a key={tool.id} href={tool.path}>
              {tool.title}
            </a>
          ))}
        </nav>
      </div>
      <div className="container footer__bottom">
        <span>© {YEAR} ZeroPDF</span>
        <span>Un proyecto pequeño para un problema muy concreto.</span>
      </div>
    </footer>
  )
}
