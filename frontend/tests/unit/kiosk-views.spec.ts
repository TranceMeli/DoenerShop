import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import type { Pinia } from 'pinia'
import CheckoutView from '../../src/views/kiosk/CheckoutView.vue'
import ConfirmationView from '../../src/views/kiosk/ConfirmationView.vue'
import MenuView from '../../src/views/kiosk/MenuView.vue'
import ReviewView from '../../src/views/kiosk/ReviewView.vue'
import { router } from '../../src/router'
import { useCartStore } from '../../src/stores/cart'
import { useConfiguratorStore } from '../../src/stores/configurator'
import { useOrderStore } from '../../src/stores/order'
import type { Order } from '../../src/api/types'
import { demoMenu } from './support/menu'
import { button, fakeApi, freshPinia, mountView } from './support/view'

enableAutoUnmount(afterEach)

function order(paymentStatus: Order['paymentStatus'] = 'PENDING'): Order {
  return {
    id: 1,
    pickupNumber: 'A-07',
    status: 'NEW',
    serviceType: 'TAKEAWAY',
    paymentMethod: 'CASH',
    paymentStatus,
    totalCents: 1070,
    items: [
      { name: 'Döner Klassik', priceCents: 850, crimeScore: 0, offenses: [] },
      { name: 'Ayran', priceCents: 220, crimeScore: 0, offenses: [] },
    ],
  }
}

function fillCart(): void {
  useCartStore().add({
    kind: 'drink',
    name: 'Ayran',
    productId: 20,
    ingredientIds: [],
    priceCents: 220,
    crimeScore: 0,
    crimeLevel: 'INNOCENT',
    diet: 'VEGETARIAN',
  })
}

let pinia: Pinia
beforeEach(() => {
  pinia = freshPinia()
})
afterEach(() => vi.unstubAllGlobals())

describe('menu view', () => {
  it('adds a preset and a drink to the cart', async () => {
    fakeApi({ 'GET /api/menu': { body: demoMenu() } })
    const wrapper = await mountView(MenuView, pinia, '/menu')

    await button(wrapper, 'In den Warenkorb').trigger('click')
    await button(wrapper, 'Ayran').trigger('click')

    expect(useCartStore().lines.map((l) => l.name)).toEqual(['Döner Klassik', 'Ayran'])
    expect(useCartStore().totalCents).toBe(1070)
  })

  it('does not let sold out items be ordered', async () => {
    fakeApi({ 'GET /api/menu': { body: demoMenu() } })
    const wrapper = await mountView(MenuView, pinia, '/menu')

    expect(wrapper.find('[data-testid="preset-teller"] button').attributes('disabled')).toBe('')
    expect(button(wrapper, 'Cola').attributes('disabled')).toBe('')
  })

  it('opens the configurator with the ingredients of the preset', async () => {
    fakeApi({ 'GET /api/menu': { body: demoMenu() } })
    const wrapper = await mountView(MenuView, pinia, '/menu')

    await button(wrapper, 'Anpassen').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/configure'))

    expect(useConfiguratorStore().selected).toEqual([1])
  })

  it('offers a retry when the menu cannot be loaded', async () => {
    let up = false
    fakeApi({ 'GET /api/menu': () => (up ? { body: demoMenu() } : { status: 503 }) })
    const wrapper = await mountView(MenuView, pinia, '/menu')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)

    up = true
    await button(wrapper, 'Erneut versuchen').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="preset-klassik"]').exists()).toBe(true)
  })
})

describe('review view', () => {
  it('repeats, removes and clears items', async () => {
    fillCart()
    const wrapper = await mountView(ReviewView, pinia, '/review')

    await wrapper.find('[data-testid="again"]').trigger('click')
    expect(wrapper.findAll('[data-testid="cart-line"]')).toHaveLength(2)

    await button(wrapper, 'Entfernen').trigger('click')
    expect(wrapper.findAll('[data-testid="cart-line"]')).toHaveLength(1)

    await button(wrapper, 'Alles entfernen').trigger('click')
    expect(useCartStore().count).toBe(0)
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })
})

describe('checkout view', () => {
  it('pays in cash and moves on to the confirmation', async () => {
    fillCart()
    const calls = fakeApi({ 'POST /api/orders': { status: 201, body: order() } })
    const wrapper = await mountView(CheckoutView, pinia, '/checkout')

    await wrapper.find('[data-testid="service-DINE_IN"]').trigger('click')
    await wrapper.find('[data-testid="method-CASH"]').trigger('click')
    await wrapper.find('[data-testid="pay-cash"]').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/confirmation'))

    expect(calls[0]!.body).toMatchObject({ serviceType: 'DINE_IN', paymentMethod: 'CASH' })
  })

  it('sends the decline token and shows the refusal', async () => {
    fillCart()
    const calls = fakeApi({ 'POST /api/orders': { status: 402 } })
    const wrapper = await mountView(CheckoutView, pinia, '/checkout')

    await wrapper.find('[data-testid="service-TAKEAWAY"]').trigger('click')
    await wrapper.find('[data-testid="method-CARD"]').trigger('click')
    await button(wrapper, 'Ablehnung').trigger('click')
    await flushPromises()

    expect(calls[0]!.body).toMatchObject({ paymentToken: 'tok_decline' })
    expect(wrapper.find('[data-testid="checkout-error"]').text()).toContain('abgelehnt')
    expect(useCartStore().count).toBe(1)
  })

  it('cannot pay before the service type is chosen', async () => {
    fillCart()
    const wrapper = await mountView(CheckoutView, pinia, '/checkout')

    await wrapper.find('[data-testid="method-CARD"]').trigger('click')

    expect(wrapper.find('[data-testid="pay-card"]').attributes('disabled')).toBe('')
  })

  it('says that there is nothing to pay with an empty cart', async () => {
    const wrapper = await mountView(CheckoutView, pinia, '/checkout')
    expect(wrapper.find('[data-testid="checkout-lines"]').exists()).toBe(false)
  })
})

describe('confirmation view', () => {
  it('shows number, bill and the progress from the pickup display', async () => {
    useOrderStore().lastOrder = order()
    fakeApi({ 'GET /api/display': { body: { preparing: [], ready: ['A-07'] } } })
    const wrapper = await mountView(ConfirmationView, pinia, '/confirmation')

    expect(wrapper.find('[data-testid="pickup-number"]').text()).toBe('A-07')
    expect(wrapper.findAll('[data-testid="bill-line"]')).toHaveLength(2)
    expect(wrapper.find('[data-testid="progress-ready"]').attributes('aria-current')).toBe('step')
    expect(wrapper.find('[data-testid="payment-note"]').text()).toContain('Kasse')
  })

  it('keeps the last state when the display cannot be reached', async () => {
    useOrderStore().lastOrder = order('PAID')
    fakeApi({ 'GET /api/display': { status: 500 } })
    const wrapper = await mountView(ConfirmationView, pinia, '/confirmation')

    expect(wrapper.find('[data-testid="progress-preparing"]').attributes('aria-current')).toBe(
      'step',
    )
  })

  it('starts over with a new order', async () => {
    useOrderStore().lastOrder = order()
    fakeApi({ 'GET /api/display': { body: { preparing: [], ready: [] } } })
    const wrapper = await mountView(ConfirmationView, pinia, '/confirmation')

    await button(wrapper, 'Neue Bestellung').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'))

    expect(useOrderStore().lastOrder).toBeNull()
  })

  it('sends a visitor without an order to the start page', async () => {
    await mountView(ConfirmationView, pinia, '/confirmation')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'))
  })
})
