import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, type VueWrapper } from '@vue/test-utils'
import type { Pinia } from 'pinia'
import AdminView from '../../src/views/admin/AdminView.vue'
import { router } from '../../src/router'
import { useAuthStore } from '../../src/stores/auth'
import type { AdminCatalog } from '../../src/api/types'
import { button, fakeApi, freshPinia, mountView, type Call } from './support/view'

enableAutoUnmount(afterEach)

const tasche = {
  id: 5,
  code: 'tasche',
  name: 'Tasche',
  priceCents: 700,
  active: true,
  soldOut: false,
  classic: false,
  crimePoints: 0,
  diet: 'VEGAN' as const,
  allergens: [],
  imagePath: null,
}
const product = {
  basePriceCents: 0,
  active: true,
  soldOut: false,
  bestseller: false,
  imagePath: null,
}

function catalog(): AdminCatalog {
  return {
    categories: [
      { id: 1, code: 'bread', name: 'Brot', emptyCrimePoints: 0, ingredients: [{ ...tasche }] },
    ],
    products: [
      { ...product, id: 10, code: 'klassik', name: 'Döner Klassik', type: 'doener' },
      { ...product, id: 20, code: 'ayran', name: 'Ayran', type: 'drink', basePriceCents: 220 },
    ],
  }
}

const stats = {
  ordersByStatus: { NEW: 2 },
  paidRevenueCents: 1700,
  topItems: [{ name: 'Ayran', count: 3 }],
  maxCrimeScore: 8,
}

let pinia: Pinia
let calls: Call[]
beforeEach(() => {
  pinia = freshPinia()
  const auth = useAuthStore()
  auth.token = 't'
  auth.roles = ['ROLE_ADMIN']
  calls = fakeApi({
    'GET /api/admin/catalog': { body: catalog() },
    'GET /api/admin/stats': { body: stats },
    'PATCH /api/admin/ingredients/5': { body: tasche },
    'PATCH /api/admin/products/10': { body: catalog().products[0] },
    'PATCH /api/admin/products/20': { body: catalog().products[1] },
    'PATCH /api/admin/categories/1': { body: catalog().categories[0] },
    'DELETE /api/admin/ingredients/5': { status: 204 },
  })
})
afterEach(() => vi.unstubAllGlobals())

const open = () => mountView(AdminView, pinia, '/admin')
const sent = () => calls.filter((c) => c.method !== 'GET').map((c) => c.body)

async function change(wrapper: VueWrapper, label: string, value: string | boolean): Promise<void> {
  await wrapper.find(`input[aria-label="${label}"]`).setValue(value)
  await flushPromises()
}

describe('admin view', () => {
  it('saves prices in cents, points and flags of an ingredient', async () => {
    const wrapper = await open()

    await change(wrapper, 'Tasche: Preis in Euro', '7.50')
    await change(wrapper, 'Tasche: Crime-Punkte', '4')
    for (const box of wrapper.findAll('input[type="checkbox"]')) {
      await box.setValue(!(box.element as HTMLInputElement).checked)
    }
    await flushPromises()

    expect(sent()).toEqual([
      { priceCents: 750 },
      { crimePoints: 4 },
      { classic: true },
      { soldOut: true },
      { active: false },
    ])
  })

  it('does not send invalid numbers and reloads the stored values', async () => {
    const wrapper = await open()
    const before = calls.length

    await change(wrapper, 'Tasche: Crime-Punkte', '99')

    expect(sent()).toEqual([])
    expect(calls.length).toBeGreaterThan(before)
  })

  it('saves the points for leaving out a category', async () => {
    const wrapper = await open()

    await wrapper.find('label input[type="number"]').setValue('6')
    await flushPromises()

    expect(sent()).toEqual([{ emptyCrimePoints: 6 }])
  })

  it('deletes an ingredient only after the second press', async () => {
    const wrapper = await open()

    await wrapper.find('[data-testid="delete"]').trigger('click')
    await button(wrapper, 'Abbrechen').trigger('click')
    expect(sent()).toEqual([])

    await wrapper.find('[data-testid="delete"]').trigger('click')
    await wrapper.find('[data-testid="delete-confirm"]').trigger('click')
    await flushPromises()

    expect(calls.some((c) => c.method === 'DELETE')).toBe(true)
    expect(wrapper.find('[data-testid="ingredient-tasche"]').exists()).toBe(false)
  })

  it('edits the allergens of an ingredient', async () => {
    const wrapper = await open()

    await wrapper.find('[data-testid="allergens-toggle"]').trigger('click')
    await wrapper.find('[data-testid="allergens-tasche"] input').setValue(true)
    await flushPromises()

    expect((sent()[0] as { allergens: string[] }).allergens).toHaveLength(1)
  })

  it('edits products, the price only for drinks', async () => {
    const wrapper = await open()
    await wrapper.find('[data-testid="tab-products"]').trigger('click')

    expect(wrapper.find('input[aria-label="Döner Klassik: Preis in Euro"]').exists()).toBe(false)
    await change(wrapper, 'Ayran: Preis in Euro', '2.40')
    for (const box of wrapper.findAll('input[type="checkbox"]').slice(0, 3)) {
      await box.setValue(!(box.element as HTMLInputElement).checked)
    }
    await flushPromises()

    expect(sent()).toEqual([
      { basePriceCents: 240 },
      { bestseller: true },
      { soldOut: true },
      { active: false },
    ])
  })

  it('shows the statistics', async () => {
    const wrapper = await open()
    await wrapper.find('[data-testid="tab-stats"]').trigger('click')

    expect(wrapper.find('[data-testid="revenue"]').text()).toContain('17,00')
    expect(wrapper.text()).toContain('Ayran (3)')
  })

  it('returns to the login on logout', async () => {
    const wrapper = await open()

    await button(wrapper, 'Abmelden').trigger('click')

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/kitchen/login'))
  })
})
