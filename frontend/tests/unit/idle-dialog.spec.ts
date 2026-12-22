import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import IdleDialog from '../../src/components/IdleDialog.vue'
import { i18n } from '../../src/i18n'
import { useCartStore } from '../../src/stores/cart'

async function setup(path = '/menu') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const empty = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'start', component: empty, meta: { area: 'kiosk' } },
      { path: '/menu', name: 'menu', component: empty, meta: { area: 'kiosk' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(IdleDialog, {
    props: { idleMs: 1000, warnMs: 3000 },
    global: { plugins: [pinia, router, i18n] },
    attachTo: document.body,
  })
  return { wrapper, router }
}

describe('IdleDialog', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('warns after the idle time and resets the order after the countdown', async () => {
    const { wrapper, router } = await setup()
    useCartStore().add({
      kind: 'drink',
      name: 'Ayran',
      productId: 1,
      ingredientIds: [],
      priceCents: 180,
      crimeScore: 0,
      crimeLevel: 'INNOCENT',
      diet: 'VEGETARIAN',
    })
    expect(wrapper.find('[data-testid="idle-overlay"]').exists()).toBe(false)

    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.find('[data-testid="idle-overlay"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="idle-text"]').text()).toContain('3')

    await vi.advanceTimersByTimeAsync(3000)
    await router.isReady()
    expect(wrapper.find('[data-testid="idle-overlay"]').exists()).toBe(false)
    expect(useCartStore().count).toBe(0)
    expect(router.currentRoute.value.name).toBe('start')
    wrapper.unmount()
  })

  it('keeps the session when the guest confirms', async () => {
    const { wrapper, router } = await setup()
    await vi.advanceTimersByTimeAsync(1000)
    await wrapper.get('[data-testid="idle-continue"]').trigger('click')

    expect(wrapper.find('[data-testid="idle-overlay"]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(500)
    expect(router.currentRoute.value.name).toBe('menu')
    wrapper.unmount()
  })

  it('does nothing on the start page', async () => {
    const { wrapper } = await setup('/')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(wrapper.find('[data-testid="idle-overlay"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
