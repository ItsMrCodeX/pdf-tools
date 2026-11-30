const questions = [
  {
    question: '¿ZeroPDF es gratis?',
    answer:
      'Sí. Las tres herramientas son gratis y no piden cuenta. Tampoco añaden marcas de agua.',
  },
  {
    question: '¿Qué herramientas hay ahora?',
    answer:
      'Unir PDF, Extraer páginas e Imágenes a PDF. La portada muestra las que están disponibles; las que lleguen después aparecerán ahí.',
  },
  {
    question: '¿Los archivos se suben a algún sitio?',
    answer:
      'No. Se procesan en el navegador y no viajan a un servidor. Al cerrar la pestaña, desaparecen.',
  },
  {
    question: '¿Qué límites tienen?',
    answer:
      'Unir PDF e Imágenes a PDF aceptan hasta 100 archivos y 200 MB por tanda. Extraer páginas trabaja con un PDF de hasta 200 MB.',
  },
  {
    question: '¿Puedo ordenar o quitar contenido?',
    answer:
      'En Unir PDF puedes ordenar archivos, abrir la vista previa de una página y quitar las que sobren. En Extraer páginas eliges cuáles se quedan. En Imágenes a PDF puedes reordenar y quitar fotos antes de crear el documento.',
  },
  {
    question: '¿Qué pasa con los PDF protegidos?',
    answer:
      'No se pueden abrir tal cual. Quita la contraseña desde el programa con el que los creaste y vuelve a intentarlo.',
  },
]

export function Faq() {
  return (
    <section className="faq" id="preguntas" aria-labelledby="faq-title">
      <div className="container">
        <div className="faq__panel">
          <div className="faq__intro">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Preguntas
            </p>
            <h2 id="faq-title" tabIndex={-1}>
              Lo que casi todos preguntan.
            </h2>
            <p>
              Si algo no encaja, suele estar aquí. Y si no, abre una herramienta
              y pruébala: se entiende en un momento.
            </p>
          </div>

          <div className="faq__list">
            {questions.map((item) => (
              <details key={item.question}>
                <summary>
                  <span>{item.question}</span>
                  <span className="faq__plus" aria-hidden="true" />
                </summary>
                <p className="faq__answer">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
