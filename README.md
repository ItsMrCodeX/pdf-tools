# fajo

Un combinador de PDF sencillo y sin ruido. Arrastra tus archivos, ponlos en orden y descarga un único documento.

Es la primera pieza de una caja de herramientas más grande. De momento, solo hace una cosa: unir PDF.

## Qué hace

- Acepta archivos arrastrados o elegidos desde el equipo.
- Muestra la primera página, el número de páginas y el peso de cada PDF.
- Permite reordenar arrastrando las tarjetas o con las flechas.
- Une los documentos y lanza la descarga automáticamente.
- Avisa si un archivo no es un PDF válido o si está protegido con contraseña.
- Admite hasta 100 archivos y 200 MB por tanda.

## Cómo funciona

Todo ocurre en el navegador. [pdf.js](https://mozilla.github.io/pdf.js/) se encarga de leer la primera página para las miniaturas y de contar las páginas. [pdf-lib](https://pdf-lib.js.org/) copia las páginas en un documento nuevo y genera el archivo final.

No hay backend ni base de datos. Los documentos no salen del equipo.

## Arrancar el proyecto

Hace falta Node 22 o superior.

```bash
npm install
npm run dev
```

Para comprobar la versión de producción:

```bash
npm run build
npm run preview
```

## Estructura

```
src/
  components/
    MergeTool.tsx    lógica y estados del combinador
    icons.tsx        iconos y la ilustración del área de carga
    ...
  lib/
    pdf.ts           lectura de PDF, miniaturas y unión
    format.ts        formato de tamaños, páginas y nombres
  index.css          sistema visual completo
```

## Detalles

- Las librerías de PDF se cargan bajo demanda, así que la primera visita no arrastra todo su peso.
- La interfaz está en español y no usa dependencias de componentes.
- El estilo vive en un único archivo CSS con variables para color, tipografía y sombras.
