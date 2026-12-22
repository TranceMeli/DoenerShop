import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMenuStore } from '../../src/stores/menu'
import { useConfiguratorStore } from '../../src/stores/configurator'
import { useCartStore } from '../../src/stores/cart'
import type { Menu } from '../../src/api/types'

const menu: Menu = {
  categories: [
    {
      id: 1,
      code: 'bread',
      name: 'Bread',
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
        {
          id: 2,
          code: 'teller',
          name: 'Teller',
          priceCents: 900,
          soldOut: false,
          allergens: [],
          imagePath: null,
          diet: 'VEGAN',
          classic: false,
          crimePoints: 0,
        },
        {
          id: 3,
          code: 'weg',
          name: 'Weg',
          priceCents: 100,
          soldOut: true,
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

describe('configurator store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useMenuStore().menu = menu
  })

  it('replaces the choice of a single category', () => {
    const store = useConfiguratorStore()
    const category = menu.categories[0]!
    store.toggle(category, category.ingredients[0]!)
    store.toggle(category, category.ingredients[1]!)
    expect(store.selected).toEqual([2])
    expect(store.price).toBe(900)
  })

  it('keeps a required single choice when tapped again', () => {
    const store = useConfiguratorStore()
    const category = menu.categories[0]!
    store.toggle(category, category.ingredients[0]!)
    store.toggle(category, category.ingredients[0]!)
    expect(store.selected).toEqual([1])
  })

  it('ignores sold out ingredients', () => {
    const store = useConfiguratorStore()
    const category = menu.categories[0]!
    store.toggle(category, category.ingredients[2]!)
    expect(store.selected).toEqual([])
  })

  it('refuses the cart while a required choice is missing, then adds the line', () => {
    const store = useConfiguratorStore()
    const cart = useCartStore()
    expect(store.addToCart()).toBe(false)
    store.toggle(menu.categories[0]!, menu.categories[0]!.ingredients[0]!)
    expect(store.addToCart()).toBe(true)
    expect(cart.count).toBe(1)
    expect(cart.totalCents).toBe(650)
  })
})
