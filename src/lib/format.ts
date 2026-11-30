const decimalFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
})

const integerFormatter = new Intl.NumberFormat('es-ES')

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${decimalFormatter.format(bytes / (1024 * 1024))} MB`
}

export function formatPages(pages: number): string {
  return `${integerFormatter.format(pages)} ${pages === 1 ? 'página' : 'páginas'}`
}

export function formatCount(count: number): string {
  return integerFormatter.format(count)
}

export function formatFiles(count: number): string {
  return `${integerFormatter.format(count)} ${count === 1 ? 'archivo' : 'archivos'}`
}

export function formatPageSelection(kept: number, total: number): string {
  if (kept === total) return formatPages(total)
  return `${integerFormatter.format(kept)} de ${formatPages(total)}`
}

export function formatRemovedPages(count: number): string {
  return `${integerFormatter.format(count)} ${count === 1 ? 'quitada' : 'quitadas'}`
}

export function buildOutputName(firstFileName: string): string {
  return buildName(firstFileName, 'unido')
}

export function buildExtractedName(sourceFileName: string): string {
  return buildName(sourceFileName, 'paginas')
}

export const IMAGES_OUTPUT_NAME = 'imagenes.pdf'

function buildName(sourceFileName: string, suffix: string): string {
  const base = sourceFileName
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64)
    .trim()

  return `${base || 'documento'}-${suffix}.pdf`
}
