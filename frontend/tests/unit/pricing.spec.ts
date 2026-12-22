import { describe, expect, it } from 'vitest'
import {
  calcCrimeScore,
  calcDiet,
  calcPrice,
  crimeLevel,
  missingRequired,
} from '../../src/lib/pricing'
import type { Diet, MenuCategory, MenuIngredient } from '../../src/api/types'

function ing(id: number, over: Partial<MenuIngredient> = {}): MenuIngredient {
  return {
    id,
    code: `i${id}`,
    name: `I${id}`,
    priceCents: 0,
    soldOut: false,
    allergens: [],
    imagePath: null,
    diet: 'VEGAN' as Diet,
    classic: false,
    crimePoints: 0,
    ...over,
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
    ingredients: [ing(1, { priceCents: 650 })],
  },
  {
    id: 2,
    code: 'meat',
    name: 'Meat',
    type: 'meat',
    selection: 'single',
    required: false,
    sortOrder: 2,
    emptyCrimePoints: 8,
    ingredients: [ing(2, { priceCents: 150, diet: 'MEAT' }), ing(3, { priceCents: 100 })],
  },
  {
    id: 3,
    code: 'veg',
    name: 'Veg',
    type: 'vegetable',
    selection: 'multi',
    required: false,
    sortOrder: 3,
    emptyCrimePoints: 0,
    ingredients: [
      ing(4, { classic: true, crimePoints: 2 }),
      ing(5, { crimePoints: 3, priceCents: 80, diet: 'VEGETARIAN' }),
    ],
  },
]

describe('pricing', () => {
  it('sums ingredient prices', () => {
    expect(calcPrice(categories, [1, 2, 4])).toBe(800)
    expect(calcPrice(categories, [])).toBe(0)
  })

  it('scores a classic doener with 0', () => {
    expect(calcCrimeScore(categories, [1, 2, 4])).toBe(0)
  })

  it('adds points for a left out classic ingredient and an added unusual one', () => {
    expect(calcCrimeScore(categories, [1, 2, 5])).toBe(2 + 3)
  })

  it('adds the empty category points for no meat', () => {
    expect(calcCrimeScore(categories, [1, 4])).toBe(8)
  })

  it('maps scores to levels', () => {
    expect(crimeLevel(0)).toBe('INNOCENT')
    expect(crimeLevel(3)).toBe('SUSPICIOUS')
    expect(crimeLevel(7)).toBe('PETTY_CRIMINAL')
    expect(crimeLevel(12)).toBe('FELON')
    expect(crimeLevel(13)).toBe('GODFATHER')
  })

  it('combines diet by the least vegan part', () => {
    expect(calcDiet(categories, [1, 3, 4])).toBe('VEGAN')
    expect(calcDiet(categories, [1, 3, 5])).toBe('VEGETARIAN')
    expect(calcDiet(categories, [1, 2])).toBe('MEAT')
  })

  it('reports missing required categories', () => {
    expect(missingRequired(categories, [2])).toEqual(['bread'])
    expect(missingRequired(categories, [1])).toEqual([])
  })
})
