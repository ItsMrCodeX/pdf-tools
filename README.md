# ZeroPDF

Suite de herramientas PDF gratuitas que funcionan en el navegador. La portada reúne todo lo disponible y cada herramienta tiene su propia dirección.

Ahora mismo hay tres:

- **Unir PDF**: combina varios documentos, ordena los archivos y quita páginas sueltas.
- **Extraer páginas**: marca lo que quieres conservar y descarga un PDF más corto.
- **Imágenes a PDF**: convierte JPG y PNG en un documento con una imagen por página.

## Qué hace

- Acepta archivos arrastrados o elegidos desde el equipo.
- Muestra miniaturas y, en Unir, una vista previa ampliada de cada página.
- Deja ordenar, quitar y ajustar antes de descargar.
- Avisa si un archivo no es válido, está protegido o se pasa de los límites.
- Admite hasta 100 archivos y 200 MB por tanda en Unir e Imágenes. Extraer trabaja con un PDF de hasta 200 MB.

## Cómo funciona

Todo ocurre en el navegador. [pdf.js](https://mozilla.github.io/pdf.js/) lee los documentos, cuenta las páginas y genera las miniaturas. [pdf-lib](https://pdf-lib.js.org/) copia páginas e incrusta imágenes para construir el archivo final.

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

La suite de tests:

```bash
npm test
```

## Rutas

- `#/`: hub de herramientas.
- `#/unir-pdf`
- `#/extraer-paginas`
- `#/imagenes-a-pdf`

El fragmento permite abrir y recargar cada herramienta en un alojamiento estático.

## Estructura

```
src/
  pages/             portada y página de cada herramienta
  components/        cabecera, hub y herramientas
  lib/               operaciones PDF, rutas, catálogo, límites y formato
  hooks/             navegación por fragmento
  test/              fixtures y setup de pruebas
  index.css          sistema visual completo
```

## Detalles

- Las librerías de PDF se cargan bajo demanda, así que la primera visita no arrastra todo su peso.
- Las miniaturas se generan en segundo plano. En Extraer puedes marcar y descargar sin esperar a que terminen todas.
- La vista previa de Unir se renderiza a mayor tamaño al abrir una página.
- La interfaz está en español y no usa dependencias de componentes.
- El estilo vive en un único archivo CSS con variables para color, tipografía y sombras.
