import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ConfigureView from '../../src/views/kiosk/ConfigureView.vue'
import { i18n } from '../../src/i18n'
import { useMenuStore } from '../../src/stores/menu'

describe('ConfigureView', () => {
  it('blocks Next until a required choice is made and shows the live price', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useMenuStore().menu = {
      categories: [
        {
          id: 1,
          code: 'bread',
          name: 'Brot',
          type: 'bread',
          selection: 'single',
          required: true,
          sortOrder: 1,
          emptyCrimePoints: 0,
          ingredients: [
            {
              id: 1,
              code: 'tasche',
              name: 'Tasche',
              priceCents: 650,
              soldOut: false,
              allergens: [],
              imagePath: null,
              diet: 'VEGAN',
              classic: false,
              crimePoints: 0,
            },
          ],
        },
      ],
      products: [],
      drinks: [],
    }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div />' } }],
    })
    const wrapper = mount(ConfigureView, { global: { plugins: [pinia, router, i18n] } })

    expect(wrapper.get('[data-testid="next"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-testid="ingredient-tasche"]').trigger('click')
    expect(wrapper.get('[data-testid="next"]').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[data-testid="live-price"]').text()).toContain('6,50')
  })
})
