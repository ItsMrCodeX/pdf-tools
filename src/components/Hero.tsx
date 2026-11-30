import { CheckIcon } from './icons'
import { MergeTool } from './MergeTool'

const claims = [
  'Gratis y sin cuenta',
  'Sin marcas de agua',
  'Quita páginas sueltas',
]

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            Suite PDF · gratis
          </p>
          <h1 id="hero-title">
            Junta tus PDFs
            <br />
            <em>en un solo archivo.</em>
          </h1>
          <p className="hero__lede">
            Arrastra los archivos, ponlos en orden y quita las páginas que
            sobren. Tarda menos que explicarlo.
          </p>
          <ul className="hero__claims">
            {claims.map((claim) => (
              <li key={claim}>
                <CheckIcon size={14} />
                {claim}
              </li>
            ))}
          </ul>
        </div>
        <MergeTool />
      </div>
    </section>
  )
}
