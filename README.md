# ZeroPDF

Herramientas para PDF, gratis y sin cuentas. La primera pieza une documentos: ordena los archivos, quita las páginas que sobren y descarga un único PDF.

De momento solo hace eso, unir. El resto de la suite irá llegando.

## Qué hace

- Acepta archivos arrastrados o elegidos desde el equipo.
- Muestra una miniatura de cada página y una vista previa ampliada al pulsarla.
- Permite reordenar arrastrando las tarjetas o con las flechas.
- Deja quitar páginas concretas antes de unir.
- Une los documentos y lanza la descarga automáticamente.
- Avisa si un archivo no es un PDF válido o si está protegido con contraseña.
- Admite hasta 100 archivos y 200 MB por tanda.

## Cómo funciona

Todo ocurre en el navegador. [pdf.js](https://mozilla.github.io/pdf.js/) se encarga de leer los documentos, contar las páginas y generar las miniaturas. [pdf-lib](https://pdf-lib.js.org/) copia solo las páginas elegidas en un documento nuevo y genera el archivo final.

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
    pdf.ts           lectura de PDF, miniaturas, vista previa y unión
    format.ts        formato de tamaños, páginas y nombres
  index.css          sistema visual completo
```

## Detalles

- Las librerías de PDF se cargan bajo demanda, así que la primera visita no arrastra todo su peso.
- Las miniaturas se generan en segundo plano. Puedes empezar a unir sin esperar a que terminen todas.
- La vista previa se renderiza a mayor tamaño al abrir una página, y se pide de nuevo al cambiar de página.
- La interfaz está en español y no usa dependencias de componentes.
- El estilo vive en un único archivo CSS con variables para color, tipografía y sombras.
