import { CheckIcon } from '../components/icons'
import { HowItWorks } from '../components/HowItWorks'
import { Hub } from '../components/Hub'

const claims = ['Gratis y sin cuenta', 'Sin marcas de agua', 'Sin instalar nada']

export function HomePage() {
  return (
    <>
      <section className="hero hero--home" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Suite PDF · gratis
            </p>
            <h1 id="hero-title">
              Todo para tus PDF.
              <br />
              <em>Y sin pagar nada.</em>
            </h1>
            <p className="hero__lede">
              Une archivos, extrae páginas y convierte imágenes en PDF. Sin
              cuentas, sin marcas de agua y sin instalar nada.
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
          <Hub />
        </div>
      </section>
      <HowItWorks />
    </>
  )
}
