const steps = [
  {
    number: '01',
    title: 'Suelta los archivos',
    text: 'Arrastra tus PDF a la zona de arriba o búscalos en el equipo. Da igual si son dos o veinte.',
  },
  {
    number: '02',
    title: 'Ordena a tu gusto',
    text: 'Cambia el orden de los archivos con las flechas o arrastrando. Si sobra alguna página, quítala con la × de su miniatura.',
  },
  {
    number: '03',
    title: 'Descarga el resultado',
    text: 'Pulsa «Unir PDFs» y el archivo se descarga solo. Sin portadas añadidas ni marcas de agua.',
  },
]

export function HowItWorks() {
  return (
    <section className="how" id="como-funciona" aria-labelledby="how-title">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Cómo funciona
            </p>
            <h2 id="how-title">Solo son tres pasos.</h2>
          </div>
          <p className="section-head__aside">
            La primera vez se tarda menos de un minuto. Después, aún menos.
          </p>
        </div>

        <ol className="steps">
          {steps.map((step) => (
            <li className="step" key={step.number}>
              <span className="step__number" aria-hidden="true">
                {step.number}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
