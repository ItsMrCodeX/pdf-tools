const steps = [
  {
    number: '01',
    title: 'Elige una herramienta',
    text: 'El hub reúne todo lo disponible. Abre la que necesites y vuelve cuando quieras.',
  },
  {
    number: '02',
    title: 'Suelta tus archivos',
    text: 'Arrastra los archivos o elígelos desde el equipo. Antes de descargar, revisa y ajusta lo que haga falta.',
  },
  {
    number: '03',
    title: 'Descarga y listo',
    text: 'El archivo se genera en el navegador y se descarga solo. Sin cuentas ni marcas de agua.',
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
