import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AuthError,
  OrderError,
  fetchAdminCatalog,
  fetchKitchenOrders,
  fetchMenu,
  login,
  placeOrder,
  uploadImage,
} from '../../src/api/client'

function answer(status: number, body: unknown = {}): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const payload = { serviceType: 'TAKEAWAY', paymentMethod: 'CASH', items: [] } as never

describe('api client', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('fails loudly when the menu cannot be loaded', async () => {
    answer(500)
    await expect(fetchMenu()).rejects.toThrow('500')
  })

  it('turns the answers of an order into clear error kinds', async () => {
    answer(402)
    await expect(placeOrder(payload)).rejects.toMatchObject({ kind: 'payment_declined' })
    answer(422)
    await expect(placeOrder(payload)).rejects.toMatchObject({ kind: 'invalid', status: 422 })
    answer(500)
    await expect(placeOrder(payload)).rejects.toMatchObject({ kind: 'invalid', status: 500 })
  })

  it('reports a network failure while ordering as its own kind', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const error = await placeOrder(payload).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(OrderError)
    expect(error).toMatchObject({ kind: 'network', status: 0 })
  })

  it('sends the order as JSON and returns the answer', async () => {
    const fetchMock = answer(201, { pickupNumber: 'A-01' })
    const order = await placeOrder(payload)
    expect(order).toMatchObject({ pickupNumber: 'A-01' })
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/orders')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(payload)
  })

  it('treats a wrong password as an auth error and other failures as plain errors', async () => {
    answer(401)
    await expect(login('a', 'b')).rejects.toBeInstanceOf(AuthError)
    answer(429)
    const error = await login('a', 'b').catch((e: unknown) => e)
    expect(error).not.toBeInstanceOf(AuthError)
    expect(error).toBeInstanceOf(Error)
  })

  it('sends the bearer token with staff requests', async () => {
    const fetchMock = answer(200, [])
    await fetchKitchenOrders('abc')
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc')
  })

  it('maps a refused or expired token to an auth error', async () => {
    for (const status of [401, 403]) {
      answer(status)
      await expect(fetchAdminCatalog('abc')).rejects.toBeInstanceOf(AuthError)
      await expect(fetchKitchenOrders('abc')).rejects.toBeInstanceOf(AuthError)
    }
  })

  it('keeps server errors apart from auth errors', async () => {
    answer(500)
    const error = await fetchKitchenOrders('abc').catch((e: unknown) => e)
    expect(error).not.toBeInstanceOf(AuthError)
  })

  it('lets the browser set the content type of an upload', async () => {
    const fetchMock = answer(200, { imagePath: '/uploads/x.png' })
    await uploadImage('abc', 'ingredients', 1, new File(['x'], 'x.png', { type: 'image/png' }))
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.body).toBeInstanceOf(FormData)
    expect(init.headers).not.toHaveProperty('Content-Type')
  })
})
