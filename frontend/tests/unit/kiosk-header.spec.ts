import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import KioskHeader from '../../src/components/KioskHeader.vue'
import { i18n } from '../../src/i18n'

const Empty = { template: '<div />' }

async function headerAt(name: string, path: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['start', 'menu', 'configure', 'review', 'checkout', 'confirmation'].map((n) => ({
      path: n === 'start' ? '/' : `/${n}`,
      name: n,
      component: Empty,
    })),
  })
  await router.push(path)
  await router.isReady()
  return mount(KioskHeader, { global: { plugins: [pinia, router, i18n] } })
}

describe('KioskHeader', () => {
  it('is not shown on the start page, where there is nowhere to go', async () => {
    const wrapper = await headerAt('start', '/')
    expect(wrapper.find('header').exists()).toBe(false)
  })

  beforeEach(() => {
    i18n.global.locale.value = 'de'
  })

  it.each([
    ['/menu', '/'],
    ['/configure', '/menu'],
    ['/review', '/menu'],
    ['/checkout', '/review'],
  ])('goes back from %s to %s', async (path, target) => {
    const wrapper = await headerAt('x', path)
    expect(wrapper.get('[data-testid="nav-back"]').attributes('href')).toBe(target)
    expect(wrapper.get('[data-testid="nav-home"]').attributes('href')).toBe('/')
  })

  it('offers only the home button after the order', async () => {
    const wrapper = await headerAt('x', '/confirmation')
    expect(wrapper.find('[data-testid="nav-back"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="nav-home"]').exists()).toBe(true)
  })
})
