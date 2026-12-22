import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import type { Pinia } from 'pinia'
import DisplayView from '../../src/views/display/DisplayView.vue'
import KitchenLoginView from '../../src/views/kitchen/KitchenLoginView.vue'
import KitchenView from '../../src/views/kitchen/KitchenView.vue'
import { router } from '../../src/router'
import { useAuthStore } from '../../src/stores/auth'
import type { KitchenOrder } from '../../src/api/types'
import { button, fakeApi, freshPinia, mountView } from './support/view'

enableAutoUnmount(afterEach)

const waiting: KitchenOrder = {
  id: 3,
  pickupNumber: 'A-03',
  status: 'IN_PROGRESS',
  serviceType: 'TAKEAWAY',
  paymentMethod: 'CASH',
  paymentStatus: 'PENDING',
  totalCents: 850,
  createdAt: '2026-01-01T12:00:00+00:00',
  items: [{ name: 'Döner Klassik', crimeScore: 0, ingredients: ['Tasche', 'Kalb'] }],
}

let pinia: Pinia
beforeEach(() => {
  pinia = freshPinia()
})
afterEach(() => vi.unstubAllGlobals())

function signIn(): void {
  const auth = useAuthStore()
  auth.token = 't'
  auth.roles = ['ROLE_KITCHEN']
}

describe('kitchen login', () => {
  async function submit(status: number) {
    fakeApi({
      'POST /api/auth/login': { status, body: { token: 't', roles: ['ROLE_KITCHEN'] } },
    })
    const wrapper = await mountView(KitchenLoginView, pinia, '/kitchen/login')
    await wrapper.find('input[type="email"]').setValue('kitchen@example.test')
    await wrapper.find('input[type="password"]').setValue('x')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    return wrapper
  }

  it('goes to the board after a successful login', async () => {
    await submit(200)
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/kitchen'))
  })

  it('tells a wrong password apart from a broken server', async () => {
    const wrong = await submit(401)
    expect(wrong.find('[role="alert"]').text()).toContain('falsch')

    const broken = await submit(500)
    expect(broken.find('[role="alert"]').text()).toContain('fehlgeschlagen')
  })
})

describe('kitchen board', () => {
  it('shows the order and moves it forward, back and to cancelled', async () => {
    signIn()
    const calls = fakeApi({
      'GET /api/kitchen/orders': { body: [waiting] },
      'POST /api/kitchen/orders/3/status': { body: waiting },
    })
    const wrapper = await mountView(KitchenView, pinia, '/kitchen')
    expect(wrapper.find('[data-testid="order-A-03"]').text()).toContain('Tasche, Kalb')

    await wrapper.find('[data-testid="next-A-03"]').trigger('click')
    await wrapper.find('[data-testid="undo-A-03"]').trigger('click')
    await button(wrapper, 'Stornieren').trigger('click')
    await flushPromises()

    expect(calls.filter((c) => c.method === 'POST').map((c) => c.body)).toEqual([
      { status: 'READY' },
      { status: 'NEW' },
      { status: 'CANCELLED' },
    ])
  })

  it('warns when the orders cannot be refreshed', async () => {
    signIn()
    fakeApi({ 'GET /api/kitchen/orders': { status: 500 } })
    const wrapper = await mountView(KitchenView, pinia, '/kitchen')

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })

  it('returns to the login on logout', async () => {
    signIn()
    fakeApi({ 'GET /api/kitchen/orders': { body: [] } })
    const wrapper = await mountView(KitchenView, pinia, '/kitchen')

    await button(wrapper, 'Abmelden').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/kitchen/login'))

    expect(useAuthStore().loggedIn).toBe(false)
  })
})

describe('pickup display', () => {
  it('lists the numbers in preparation and ready', async () => {
    fakeApi({ 'GET /api/display': { body: { preparing: ['A-01'], ready: ['A-02'] } } })
    const wrapper = await mountView(DisplayView, pinia, '/display')

    expect(wrapper.find('[data-testid="preparing"]').text()).toBe('A-01')
    expect(wrapper.find('[data-testid="ready"]').text()).toBe('A-02')
  })

  it('says when it is offline', async () => {
    fakeApi({ 'GET /api/display': { status: 500 } })
    const wrapper = await mountView(DisplayView, pinia, '/display')

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })
})
