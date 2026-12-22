import type { CrimeLevel, Diet, MenuCategory } from '../api/types'

/**
 * Client side preview of price, DoenerCrime score and diet. The server stays the authority and
 * recalculates everything when an order is placed. These functions mirror the backend rules.
 */

const DIET_RANK: Record<Diet, number> = { MEAT: 0, VEGETARIAN: 1, VEGAN: 2 }

export function calcPrice(categories: MenuCategory[], ids: number[]): number {
  const chosen = new Set(ids)
  let total = 0
  for (const category of categories) {
    for (const ingredient of category.ingredients) {
      if (chosen.has(ingredient.id)) total += ingredient.priceCents
    }
  }
  return total
}

export function calcCrimeScore(categories: MenuCategory[], ids: number[]): number {
  const chosen = new Set(ids)
  let score = 0
  for (const category of categories) {
    let anySelected = false
    for (const ingredient of category.ingredients) {
      const isChosen = chosen.has(ingredient.id)
      anySelected = anySelected || isChosen
      if (ingredient.classic !== isChosen) {
        // classic and left out, or not classic and added
        score += ingredient.crimePoints
      }
    }
    if (!anySelected) score += category.emptyCrimePoints
  }
  return score
}

export function crimeLevel(score: number): CrimeLevel {
  if (score <= 0) return 'INNOCENT'
  if (score <= 3) return 'SUSPICIOUS'
  if (score <= 7) return 'PETTY_CRIMINAL'
  if (score <= 12) return 'FELON'
  return 'GODFATHER'
}

/** A meal is only as vegan as its least vegan part. */
export function calcDiet(categories: MenuCategory[], ids: number[]): Diet {
  const chosen = new Set(ids)
  let rank = DIET_RANK.VEGAN
  for (const category of categories) {
    for (const ingredient of category.ingredients) {
      if (chosen.has(ingredient.id)) rank = Math.min(rank, DIET_RANK[ingredient.diet])
    }
  }
  return (Object.keys(DIET_RANK) as Diet[]).find((d) => DIET_RANK[d] === rank) ?? 'VEGAN'
}

/** Allergens of the chosen ingredients, each once, in the order of the menu. */
export function calcAllergens(categories: MenuCategory[], ids: number[]): string[] {
  const chosen = new Set(ids)
  const found = new Set<string>()
  for (const category of categories) {
    for (const ingredient of category.ingredients) {
      if (chosen.has(ingredient.id)) ingredient.allergens.forEach((a) => found.add(a))
    }
  }
  return [...found]
}

/** Codes of required categories that have no selection yet. */
export function missingRequired(categories: MenuCategory[], ids: number[]): string[] {
  const chosen = new Set(ids)
  return categories
    .filter((c) => c.required && !c.ingredients.some((i) => chosen.has(i.id)))
    .map((c) => c.code)
}

export function formatPrice(cents: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(cents / 100)
}
