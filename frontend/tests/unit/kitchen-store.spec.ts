import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../../src/stores/auth'
import { NEXT_STATUS, PREVIOUS_STATUS, useKitchenStore } from '../../src/stores/kitchen'

function order(id: number, status: string): object {
  return {
    id,
    pickupNumber: `A-0${id}`,
    status,
    serviceType: 'TAKEAWAY',
    paymentMethod: 'CASH',
    paymentStatus: 'PENDING',
    totalCents: 100,
    createdAt: '2026-12-15T12:00:00+00:00',
    items: [],
  }
}

describe('kitchen store', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => vi.unstubAllGlobals())

  it('walks forward and has an undo step back, also after HANDED_OUT', () => {
    expect(NEXT_STATUS.NEW).toBe('IN_PROGRESS')
    expect(NEXT_STATUS.READY).toBe('HANDED_OUT')
    expect(PREVIOUS_STATUS.HANDED_OUT).toBe('READY')
    expect(PREVIOUS_STATUS.NEW).toBeUndefined()
  })

  it('groups orders by status and sends the bearer token', async () => {
    const auth = useAuthStore()
    auth.token = 'secret-token'
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve([order(1, 'NEW'), order(2, 'READY')]),
    })
    vi.stubGlobal('fetch', fetchMock)
    const kitchen = useKitchenStore()

    await kitchen.load()

    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe('Bearer secret-token')
    expect(kitchen.columns.NEW).toHaveLength(1)
    expect(kitchen.columns.READY).toHaveLength(1)
    expect(kitchen.columns.IN_PROGRESS).toHaveLength(0)
  })

  it('logs out when the server says the token is no longer valid', async () => {
    const auth = useAuthStore()
    auth.token = 'expired'
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({}) }),
    )

    await useKitchenStore().load()

    expect(auth.loggedIn).toBe(false)
  })

  it('flags an error when the network fails', async () => {
    useAuthStore().token = 'ok'
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const kitchen = useKitchenStore()

    await kitchen.load()

    expect(kitchen.error).toBe(true)
  })
})
