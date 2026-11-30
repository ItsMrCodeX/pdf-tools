export const MAX_BATCH_FILES = 100
export const MAX_BATCH_BYTES = 200 * 1024 * 1024
export const MAX_SINGLE_PDF_BYTES = 200 * 1024 * 1024

export const A4_WIDTH = 595.28
export const A4_HEIGHT = 841.89
export const IMAGE_MARGIN = 24

type NamedFile = {
  name: string
  type: string
}

export function isPdfFile(file: NamedFile): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

export function isJpegFile(file: NamedFile): boolean {
  return file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)
}

export function isPngFile(file: NamedFile): boolean {
  return file.type === 'image/png' || /\.png$/i.test(file.name)
}

export function isSupportedImage(file: NamedFile): boolean {
  return isJpegFile(file) || isPngFile(file)
}

export function pickFirstPdf<T extends NamedFile>(files: T[]): T | null {
  return files.find(isPdfFile) ?? null
}

export function fitsSinglePdf(file: Pick<File, 'size'>): boolean {
  return file.size <= MAX_SINGLE_PDF_BYTES
}

export function acceptWithinLimits<T extends { size: number }>(
  items: T[],
  currentCount: number,
  currentBytes: number,
): { accepted: T[]; skipped: number } {
  let count = currentCount
  let bytes = currentBytes
  let skipped = 0
  const accepted: T[] = []

  for (const item of items) {
    if (count >= MAX_BATCH_FILES || bytes + item.size > MAX_BATCH_BYTES) {
      skipped += 1
      continue
    }

    accepted.push(item)
    count += 1
    bytes += item.size
  }

  return { accepted, skipped }
}
