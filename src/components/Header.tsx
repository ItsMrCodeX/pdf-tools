import { Brand } from './Brand'

export function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="site-nav" aria-label="Principal">
          <a href="#herramienta">Unir PDF</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
      </div>
    </header>
  )
}
