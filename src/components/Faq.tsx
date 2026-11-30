const questions = [
  {
    question: '¿Cuántos PDF puedo unir de una vez?',
    answer:
      'Hasta 100 archivos y 200 MB en total por tanda. Si necesitas más, une un primer grupo, guarda el resultado y úsalo como primer archivo de la siguiente. Funciona igual de bien.',
  },
  {
    question: '¿Puedo cambiar el orden de los archivos?',
    answer:
      'Sí. Arrastra cada tarjeta o usa las flechas de la derecha. El orden de la lista se respeta al unir: el primero de arriba será la primera página del documento final.',
  },
  {
    question: '¿Puedo quitar una página concreta?',
    answer:
      'Sí. Pulsa una miniatura para verla en grande y quítala desde ahí, o usa la × de la propia miniatura. El resto se une en el mismo orden. Si quitas todas las páginas de un archivo, el archivo desaparece de la lista.',
  },
  {
    question: '¿El PDF pierde calidad al unirlo?',
    answer:
      'No. Las páginas se copian tal cual, sin recomprimir imágenes ni tocar la resolución. Lo que entra es lo que sale, solo que en un único archivo.',
  },
  {
    question: '¿Qué pasa con los PDF protegidos con contraseña?',
    answer:
      'No se pueden abrir tal cual. Quita la protección desde la aplicación con la que los creaste, guarda una copia sin contraseña y vuelve a arrastrarla aquí.',
  },
  {
    question: '¿Los archivos se suben a algún sitio?',
    answer:
      'No. Todo el trabajo ocurre en tu navegador: los documentos no viajan a un servidor ni se guardan en él. Cuando cierras la pestaña, se acaba la historia.',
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
            <h2 id="faq-title">Lo que casi todos preguntan.</h2>
            <p>
              Si algo no encaja, suele estar aquí. Y si no, prueba con dos
              archivos: se entiende en un momento.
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
