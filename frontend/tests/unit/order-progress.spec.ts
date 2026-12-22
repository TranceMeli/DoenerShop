import { describe, expect, it } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { nextProgress } from '../../src/lib/orderProgress'
import { useCartStore } from '../../src/stores/cart'

describe('nextProgress', () => {
  const none = { preparing: [], ready: [] }

  it('stays in preparation while the number is not on the display yet', () => {
    expect(nextProgress('preparing', 'A-01', none)).toBe('preparing')
  })

  it('follows the pickup display', () => {
    expect(nextProgress('preparing', 'A-01', { preparing: ['A-01'], ready: [] })).toBe('preparing')
    expect(nextProgress('preparing', 'A-01', { preparing: [], ready: ['A-01'] })).toBe('ready')
  })

  it('counts a number as handed out only after it was ready', () => {
    expect(nextProgress('ready', 'A-01', none)).toBe('done')
    expect(nextProgress('done', 'A-01', none)).toBe('done')
  })

  it('goes back when the kitchen undoes a step', () => {
    expect(nextProgress('ready', 'A-01', { preparing: ['A-01'], ready: [] })).toBe('preparing')
  })

  it('ignores other numbers', () => {
    expect(nextProgress('preparing', 'A-01', { preparing: ['A-02'], ready: ['A-03'] })).toBe(
      'preparing',
    )
  })
})

describe('cart duplicate', () => {
  it('adds an independent copy of a line', () => {
    setActivePinia(createPinia())
    const cart = useCartStore()
    cart.add({
      kind: 'doener',
      name: null,
      productId: null,
      ingredientIds: [1, 2],
      priceCents: 800,
      crimeScore: 3,
      crimeLevel: 'SUSPICIOUS',
      diet: 'MEAT',
    })

    cart.duplicate(cart.lines[0]!.uid)

    expect(cart.count).toBe(2)
    expect(cart.totalCents).toBe(1600)
    expect(cart.lines[1]!.uid).not.toBe(cart.lines[0]!.uid)
    cart.lines[1]!.ingredientIds.push(3)
    expect(cart.lines[0]!.ingredientIds).toEqual([1, 2])
  })
})
