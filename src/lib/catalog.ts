export type ToolId = 'merge' | 'extract' | 'images'

export type ToolMeta = {
  id: ToolId
  path: string
  title: string
  category: string
  cardDescription: string
  pageDescription: string
  documentTitle: string
}

export const TOOLS: ToolMeta[] = [
  {
    id: 'merge',
    path: '#/unir-pdf',
    title: 'Unir PDF',
    category: 'Documentos',
    cardDescription:
      'Junta varios documentos en uno y decide el orden de las páginas.',
    pageDescription:
      'Junta varios documentos en uno. Ordena los archivos, quita las páginas que sobren y descarga el resultado.',
    documentTitle: 'Unir PDF · ZeroPDF',
  },
  {
    id: 'extract',
    path: '#/extraer-paginas',
    title: 'Extraer páginas',
    category: 'Páginas',
    cardDescription:
      'Quédate solo con las páginas que necesitas y descarga un PDF más corto.',
    pageDescription:
      'Marca las páginas que quieres conservar. Descarga un PDF nuevo con solo esas páginas, en su orden original.',
    documentTitle: 'Extraer páginas · ZeroPDF',
  },
  {
    id: 'images',
    path: '#/imagenes-a-pdf',
    title: 'Imágenes a PDF',
    category: 'Imágenes',
    cardDescription: 'Convierte fotos y capturas JPG o PNG en un documento.',
    pageDescription:
      'Convierte tus fotos JPG y PNG en un PDF. Cada imagen ocupará una página A4, centrada y sin recortes.',
    documentTitle: 'Imágenes a PDF · ZeroPDF',
  },
]

export const TOOL_BY_ID = Object.fromEntries(
  TOOLS.map((tool) => [tool.id, tool]),
) as Record<ToolId, ToolMeta>
