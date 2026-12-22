import type { Menu } from '../../../src/api/types'

const ingredient = (id: number, code: string, name: string, priceCents: number) => ({
  id,
  code,
  name,
  priceCents,
  soldOut: false,
  allergens: [],
  imagePath: null,
  diet: 'VEGAN' as const,
  classic: false,
  crimePoints: 0,
})

const product = (id: number, code: string, name: string, priceCents: number) => ({
  id,
  code,
  name,
  type: 'doener' as const,
  priceCents,
  bestseller: false,
  soldOut: false,
  allergens: [],
  imagePath: null,
  defaultIngredientIds: [1],
  diet: 'MEAT' as const,
  crimeScore: 0,
  crimeLevel: 'INNOCENT' as const,
})

export function demoMenu(): Menu {
  return {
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
        ingredients: [ingredient(1, 'tasche', 'Tasche', 700)],
      },
    ],
    products: [
      { ...product(10, 'klassik', 'Döner Klassik', 850), bestseller: true, imagePath: '/k.svg' },
      { ...product(11, 'teller', 'Döner Teller', 1050), soldOut: true },
    ],
    drinks: [
      { ...product(20, 'ayran', 'Ayran', 220), type: 'drink', imagePath: '/a.svg' },
      { ...product(21, 'cola', 'Cola', 250), type: 'drink', soldOut: true },
    ],
  }
}
