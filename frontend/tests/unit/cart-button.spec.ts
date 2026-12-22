import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import CartButton from '../../src/components/CartButton.vue'
import { i18n } from '../../src/i18n'

const Empty = { template: '<div />' }

async function buttonAt(name: string, path: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['start', 'menu', 'confirmation'].map((n) => ({
      path: n === 'start' ? '/' : `/${n}`,
      name: n,
      component: Empty,
    })),
  })
  await router.push(path)
  await router.isReady()
  return mount(CartButton, { global: { plugins: [pinia, router, i18n] } })
}

describe('CartButton', () => {
  it('sits in a bar at the bottom edge and shows the empty cart on the start page', async () => {
    const wrapper = await buttonAt('start', '/')
    const link = wrapper.get('[data-testid="nav-cart"]')
    // the bar takes its own space, so it can never cover the choices above it
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sticky', 'bottom-0', 'justify-end']))
    expect(wrapper.classes()).not.toContain('fixed')
    expect(link.text()).toContain('Warenkorb (0)')
  })

  it('is hidden after the order is placed', async () => {
    const wrapper = await buttonAt('confirmation', '/confirmation')
    expect(wrapper.find('[data-testid="nav-cart"]').exists()).toBe(false)
  })
})
