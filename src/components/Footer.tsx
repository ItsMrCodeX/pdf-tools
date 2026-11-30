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
          <a href="#herramienta">Unir PDF</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
      </div>
      <div className="container footer__bottom">
        <span>© {YEAR} ZeroPDF</span>
        <span>Un proyecto pequeño para un problema muy concreto.</span>
      </div>
    </footer>
  )
}
