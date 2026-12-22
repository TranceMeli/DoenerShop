import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { calcAllergens } from '../../src/lib/pricing'
import AllergenList from '../../src/components/AllergenList.vue'
import { i18n } from '../../src/i18n'
import type { MenuCategory, MenuIngredient } from '../../src/api/types'

function ing(id: number, allergens: string[]): MenuIngredient {
  return {
    id,
    code: `i${id}`,
    name: `I${id}`,
    priceCents: 0,
    soldOut: false,
    allergens,
    imagePath: null,
    diet: 'VEGAN',
    classic: false,
    crimePoints: 0,
  }
}

const categories: MenuCategory[] = [
  {
    id: 1,
    code: 'bread',
    name: 'Bread',
    type: 'bread',
    selection: 'single',
    required: true,
    sortOrder: 1,
    emptyCrimePoints: 0,
    ingredients: [ing(1, ['GLUTEN']), ing(2, ['GLUTEN', 'SESAME'])],
  },
  {
    id: 2,
    code: 'sauce',
    name: 'Sauce',
    type: 'sauce',
    selection: 'multi',
    required: false,
    sortOrder: 2,
    emptyCrimePoints: 0,
    ingredients: [ing(3, ['MILK']), ing(4, [])],
  },
]

describe('calcAllergens', () => {
  it('collects the allergens of the chosen ingredients once, in menu order', () => {
    expect(calcAllergens(categories, [2, 3, 4])).toEqual(['GLUTEN', 'SESAME', 'MILK'])
  })

  it('ignores ingredients that are not chosen and returns nothing for an empty choice', () => {
    expect(calcAllergens(categories, [4])).toEqual([])
    expect(calcAllergens(categories, [])).toEqual([])
  })
})

describe('AllergenList', () => {
  it('names the allergens in the current language', () => {
    const wrapper = mount(AllergenList, {
      props: { allergens: ['GLUTEN', 'MILK'] },
      global: { plugins: [i18n] },
    })
    expect(wrapper.get('[data-testid="allergens"]').text()).toBe('Allergene: Gluten, Milch')
  })

  it('renders nothing when there are no allergens', () => {
    const wrapper = mount(AllergenList, {
      props: { allergens: [] },
      global: { plugins: [i18n] },
    })
    expect(wrapper.find('[data-testid="allergens"]').exists()).toBe(false)
  })
})
