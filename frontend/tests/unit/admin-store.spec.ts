import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../../src/stores/auth'
import { useAdminStore } from '../../src/stores/admin'
import type { AdminCatalog } from '../../src/api/types'

function catalog(): AdminCatalog {
  return {
    categories: [
      {
        id: 1,
        code: 'bread',
        name: 'Brot',
        emptyCrimePoints: 0,
        ingredients: [
          {
            id: 5,
            code: 'tasche',
            name: 'Tasche',
            priceCents: 650,
            active: true,
            soldOut: false,
            classic: false,
            crimePoints: 0,
            diet: 'VEGAN',
            allergens: [],
            imagePath: null,
          },
        ],
      },
    ],
    products: [],
  }
}

const stats = { ordersByStatus: {}, paidRevenueCents: 0, topItems: [], maxCrimeScore: 0 }

function respond(body: unknown, status = 200): object {
  return { ok: status < 400, status, json: () => Promise.resolve(body) }
}

describe('admin store', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
    useAuthStore().token = 'admin-token'
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sends only the changed field with the bearer token and takes over the server answer', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respond(catalog()))
      .mockResolvedValueOnce(respond(stats))
      .mockResolvedValueOnce(
        respond({ ...catalog().categories[0]!.ingredients[0], priceCents: 700 }),
      )
    vi.stubGlobal('fetch', fetchMock)
    const admin = useAdminStore()
    await admin.load()
    const ingredient = admin.catalog!.categories[0]!.ingredients[0]!

    await admin.updateIngredient(ingredient, { priceCents: 700 })

    const [url, init] = fetchMock.mock.calls[2]!
    expect(url).toBe('/api/admin/ingredients/5')
    expect(init.method).toBe('PATCH')
    expect(init.headers.Authorization).toBe('Bearer admin-token')
    expect(JSON.parse(init.body)).toEqual({ priceCents: 700 })
    expect(ingredient.priceCents).toBe(700)
  })

  it('reloads the catalog when a save fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respond(catalog()))
      .mockResolvedValueOnce(respond(stats))
      .mockResolvedValueOnce(respond({ code: 'invalid_configuration' }, 422))
      .mockResolvedValueOnce(respond(catalog()))
      .mockResolvedValueOnce(respond(stats))
    vi.stubGlobal('fetch', fetchMock)
    const admin = useAdminStore()
    await admin.load()
    const ingredient = admin.catalog!.categories[0]!.ingredients[0]!
    ingredient.priceCents = 1

    await admin.updateIngredient(ingredient, { priceCents: 1 })

    expect(fetchMock).toHaveBeenCalledTimes(5)
    expect(admin.catalog!.categories[0]!.ingredients[0]!.priceCents).toBe(650)
  })

  it('creates an ingredient and adds it to its category', async () => {
    const created = {
      ...catalog().categories[0]!.ingredients[0]!,
      id: 9,
      code: 'rotkohl',
      name: 'Rotkohl',
    }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respond(catalog()))
      .mockResolvedValueOnce(respond(stats))
      .mockResolvedValueOnce(respond(created, 201))
    vi.stubGlobal('fetch', fetchMock)
    const admin = useAdminStore()
    await admin.load()
    const category = admin.catalog!.categories[0]!

    const ok = await admin.addIngredient(category, {
      name: 'Rotkohl',
      priceCents: 50,
      diet: 'VEGAN',
      crimePoints: 0,
      classic: false,
      allergens: [],
    })

    const [url, init] = fetchMock.mock.calls[2]!
    expect(url).toBe('/api/admin/categories/1/ingredients')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body).diet).toBe('VEGAN')
    expect(ok).toBe(true)
    expect(category.ingredients.map((i) => i.code)).toEqual(['tasche', 'rotkohl'])
  })

  it('removes a deleted ingredient from the list', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respond(catalog()))
      .mockResolvedValueOnce(respond(stats))
      .mockResolvedValueOnce({ ok: true, status: 204, json: () => Promise.reject(new Error()) })
    vi.stubGlobal('fetch', fetchMock)
    const admin = useAdminStore()
    await admin.load()
    const category = admin.catalog!.categories[0]!

    await admin.removeIngredient(category, category.ingredients[0]!)

    expect(fetchMock.mock.calls[2]![1].method).toBe('DELETE')
    expect(category.ingredients).toEqual([])
  })

  it('keeps an ingredient that is still in use and shows the reason', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(respond(catalog()))
        .mockResolvedValueOnce(respond(stats))
        .mockResolvedValueOnce(respond({ code: 'conflict', reason: 'used_by_preset' }, 409)),
    )
    const admin = useAdminStore()
    await admin.load()
    const category = admin.catalog!.categories[0]!

    await admin.removeIngredient(category, category.ingredients[0]!)

    expect(category.ingredients).toHaveLength(1)
    expect(admin.notice).toBe('admin.conflict.used_by_preset')
    expect(admin.error).toBe(false)
  })

  it('uploads an image as a form without forcing a JSON content type', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respond(catalog()))
      .mockResolvedValueOnce(respond(stats))
      .mockResolvedValueOnce(
        respond({ ...catalog().categories[0]!.ingredients[0]!, imagePath: '/uploads/a.png' }),
      )
    vi.stubGlobal('fetch', fetchMock)
    const admin = useAdminStore()
    await admin.load()
    const ingredient = admin.catalog!.categories[0]!.ingredients[0]!

    await admin.setImage('ingredients', ingredient, new File(['x'], 'a.png', { type: 'image/png' }))

    const [url, init] = fetchMock.mock.calls[2]!
    expect(url).toBe('/api/admin/ingredients/5/image')
    expect(init.body).toBeInstanceOf(FormData)
    expect(init.body.get('image')).toBeInstanceOf(File)
    expect(init.headers['Content-Type']).toBeUndefined()
    expect(init.headers.Authorization).toBe('Bearer admin-token')
    expect(ingredient.imagePath).toBe('/uploads/a.png')
  })

  it('shows the reason when an image is rejected', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(respond(catalog()))
        .mockResolvedValueOnce(respond(stats))
        .mockResolvedValueOnce(
          respond({ violations: [{ code: 'image_too_large', field: 'image' }] }, 422),
        ),
    )
    const admin = useAdminStore()
    await admin.load()
    const ingredient = admin.catalog!.categories[0]!.ingredients[0]!

    await admin.setImage('ingredients', ingredient, new File(['x'], 'a.png'))

    expect(admin.notice).toBe('admin.upload.image_too_large')
    expect(ingredient.imagePath).toBeNull()
  })

  it('logs out when the server refuses the token', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respond({}, 403)))
    const auth = useAuthStore()

    await useAdminStore().load()

    expect(auth.loggedIn).toBe(false)
  })
})
