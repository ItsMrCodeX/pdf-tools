export function selectAllPages(count: number): Set<number> {
  return new Set(Array.from({ length: count }, (_, index) => index))
}

export function togglePage(
  selected: ReadonlySet<number>,
  pageIndex: number,
): Set<number> {
  const next = new Set(selected)

  if (next.has(pageIndex)) {
    next.delete(pageIndex)
  } else {
    next.add(pageIndex)
  }

  return next
}

export function selectedPagesInOrder(
  selected: ReadonlySet<number>,
): number[] {
  return [...selected].sort((a, b) => a - b)
}
