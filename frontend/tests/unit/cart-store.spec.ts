import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCartStore, type CartLine } from '../../src/stores/cart'

const base: Omit<CartLine, 'uid'> = {
  kind: 'doener',
  name: 'Döner Klassik',
  productId: 1,
  ingredientIds: [1, 2, 3],
  priceCents: 850,
  crimeScore: 0,
  crimeLevel: 'INNOCENT',
  diet: 'MEAT',
}

describe('cart store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('starts empty with a total of zero', () => {
    const cart = useCartStore()
    expect(cart.count).toBe(0)
    expect(cart.totalCents).toBe(0)
  })

  it('adds up the prices in cents without rounding errors', () => {
    const cart = useCartStore()
    cart.add({ ...base, priceCents: 850 })
    cart.add({ ...base, priceCents: 220 })
    cart.add({ ...base, priceCents: 10 })
    expect(cart.count).toBe(3)
    expect(cart.totalCents).toBe(1080)
  })

  it('gives every line its own id, also after removing lines', () => {
    const cart = useCartStore()
    cart.add(base)
    cart.add(base)
    const [first, second] = cart.lines
    cart.remove(first!.uid)
    cart.add(base)
    const ids = cart.lines.map((l) => l.uid)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(second!.uid)
    expect(ids).not.toContain(first!.uid)
  })

  it('removes only the chosen line', () => {
    const cart = useCartStore()
    cart.add({ ...base, name: 'A' })
    cart.add({ ...base, name: 'B' })
    cart.remove(cart.lines[0]!.uid)
    expect(cart.lines.map((l) => l.name)).toEqual(['B'])
  })

  it('ignores an unknown id when removing or repeating', () => {
    const cart = useCartStore()
    cart.add(base)
    cart.remove(999)
    cart.duplicate(999)
    expect(cart.count).toBe(1)
  })

  it('repeats a line with its own copy of the ingredients', () => {
    const cart = useCartStore()
    cart.add(base)
    cart.duplicate(cart.lines[0]!.uid)
    expect(cart.count).toBe(2)
    expect(cart.totalCents).toBe(1700)
    cart.lines[1]!.ingredientIds.push(99)
    expect(cart.lines[0]!.ingredientIds).toEqual([1, 2, 3])
  })

  it('clears everything', () => {
    const cart = useCartStore()
    cart.add(base)
    cart.add(base)
    cart.clear()
    expect(cart.count).toBe(0)
    expect(cart.totalCents).toBe(0)
  })
})
