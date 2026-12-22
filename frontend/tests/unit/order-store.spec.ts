import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCartStore } from '../../src/stores/cart'
import { useOrderStore } from '../../src/stores/order'

function addLines(): void {
  const cart = useCartStore()
  cart.add({
    kind: 'doener',
    name: null,
    productId: 12,
    ingredientIds: [1, 2],
    priceCents: 800,
    crimeScore: 0,
    crimeLevel: 'INNOCENT',
    diet: 'MEAT',
  })
  cart.add({
    kind: 'drink',
    name: 'Ayran',
    productId: 19,
    ingredientIds: [],
    priceCents: 180,
    crimeScore: 0,
    crimeLevel: 'INNOCENT',
    diet: 'VEGETARIAN',
  })
}

function mockFetch(status: number, body: unknown): ReturnType<typeof vi.fn> {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('order store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => vi.unstubAllGlobals())

  it('sends only ids and never prices, then clears the cart', async () => {
    addLines()
    const fetchMock = mockFetch(201, {
      id: 1,
      pickupNumber: 'A-01',
      paymentStatus: 'PAID',
      totalCents: 980,
      items: [],
    })
    const order = useOrderStore()

    expect(await order.submit('TAKEAWAY', 'CARD', 'tok_visa')).toBe(true)

    const sent = JSON.parse(fetchMock.mock.calls[0]![1].body as string)
    expect(sent).toEqual({
      serviceType: 'TAKEAWAY',
      paymentMethod: 'CARD',
      paymentToken: 'tok_visa',
      items: [
        { type: 'doener', productId: 12, ingredientIds: [1, 2] },
        { type: 'drink', productId: 19 },
      ],
    })
    expect(order.lastOrder?.pickupNumber).toBe('A-01')
    expect(useCartStore().count).toBe(0)
  })

  it('keeps the cart and reports a declined payment', async () => {
    addLines()
    mockFetch(402, { code: 'payment_failed' })
    const order = useOrderStore()

    expect(await order.submit('DINE_IN', 'CARD', 'tok_decline')).toBe(false)
    expect(order.error).toBe('payment_declined')
    expect(useCartStore().count).toBe(2)
  })

  it('reports a network failure', async () => {
    addLines()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const order = useOrderStore()

    expect(await order.submit('DINE_IN', 'CASH')).toBe(false)
    expect(order.error).toBe('network')
  })
})
