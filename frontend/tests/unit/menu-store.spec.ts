import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMenuStore } from '../../src/stores/menu'

const menu = { categories: [{ code: 'bread' }], products: [{ code: 'klassik' }], drinks: [] }

describe('menu store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => vi.unstubAllGlobals())

  it('is empty before loading', () => {
    const store = useMenuStore()
    expect(store.categories).toEqual([])
    expect(store.presets).toEqual([])
    expect(store.drinks).toEqual([])
  })

  it('loads the menu', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(menu) }),
    )
    const store = useMenuStore()
    await store.load()
    expect(store.presets).toHaveLength(1)
    expect(store.error).toBe(false)
    expect(store.loading).toBe(false)
  })

  it('shows an error when the server is down and recovers on retry', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const store = useMenuStore()
    await store.load()
    expect(store.error).toBe(true)
    expect(store.loading).toBe(false)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(menu) }),
    )
    await store.load()
    expect(store.error).toBe(false)
    expect(store.categories).toHaveLength(1)
  })

  it('treats a server error like a missing menu', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 503, json: () => Promise.resolve({}) }),
    )
    const store = useMenuStore()
    await store.load()
    expect(store.error).toBe(true)
    expect(store.presets).toEqual([])
  })
})
