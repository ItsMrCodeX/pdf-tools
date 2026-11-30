import { describe, expect, it } from 'vitest'
import {
  selectedPagesInOrder,
  selectAllPages,
  togglePage,
} from './selection'

describe('selección de páginas para extraer', () => {
  it('empieza con todas las páginas marcadas', () => {
    expect([...selectAllPages(4)]).toEqual([0, 1, 2, 3])
  })

  it('marca y desmarca una página sin tocar las demás', () => {
    const initial = selectAllPages(3)
    const withoutSecond = togglePage(initial, 1)
    const withSecond = togglePage(withoutSecond, 1)

    expect([...withoutSecond]).toEqual([0, 2])
    expect(selectedPagesInOrder(withSecond)).toEqual([0, 1, 2])
  })

  it('devuelve los índices ordenados aunque se marquen al revés', () => {
    const selection = new Set([4, 0, 2])
    expect(selectedPagesInOrder(selection)).toEqual([0, 2, 4])
  })
})
