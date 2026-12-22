import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { MenuCategory, MenuIngredient } from '../api/types'
import {
  calcAllergens,
  calcCrimeScore,
  calcDiet,
  calcPrice,
  crimeLevel,
  missingRequired,
} from '../lib/pricing'
import { useMenuStore } from './menu'
import { useCartStore } from './cart'

export const useConfiguratorStore = defineStore('configurator', () => {
  const menu = useMenuStore()
  const cart = useCartStore()

  const selected = ref<number[]>([])
  const presetName = ref<string | null>(null)

  const price = computed(() => calcPrice(menu.categories, selected.value))
  const crimeScore = computed(() => calcCrimeScore(menu.categories, selected.value))
  const level = computed(() => crimeLevel(crimeScore.value))
  const diet = computed(() => calcDiet(menu.categories, selected.value))
  const allergens = computed(() => calcAllergens(menu.categories, selected.value))
  const missing = computed(() => missingRequired(menu.categories, selected.value))

  function reset(presetCode: string | null = null): void {
    const preset = presetCode ? menu.presets.find((p) => p.code === presetCode) : undefined
    selected.value = preset ? [...preset.defaultIngredientIds] : []
    presetName.value = preset?.name ?? null
  }

  function isSelected(ingredient: MenuIngredient): boolean {
    return selected.value.includes(ingredient.id)
  }

  function hasSelection(category: MenuCategory): boolean {
    return category.ingredients.some((i) => isSelected(i))
  }

  function toggle(category: MenuCategory, ingredient: MenuIngredient): void {
    if (ingredient.soldOut) return
    const ownIds = category.ingredients.map((i) => i.id)
    if (isSelected(ingredient)) {
      // a required single choice cannot be switched off by tapping it again
      if (category.selection === 'single' && category.required) return
      selected.value = selected.value.filter((id) => id !== ingredient.id)
      return
    }
    if (category.selection === 'single') {
      selected.value = [...selected.value.filter((id) => !ownIds.includes(id)), ingredient.id]
    } else {
      selected.value = [...selected.value, ingredient.id]
    }
  }

  function clearCategory(category: MenuCategory): void {
    if (category.required) return
    const ownIds = category.ingredients.map((i) => i.id)
    selected.value = selected.value.filter((id) => !ownIds.includes(id))
  }

  /** Puts the current configuration into the cart. Returns false while a required choice is missing. */
  function addToCart(): boolean {
    if (missing.value.length > 0) return false
    cart.add({
      kind: 'doener',
      name: presetName.value,
      productId: null,
      ingredientIds: [...selected.value],
      priceCents: price.value,
      crimeScore: crimeScore.value,
      crimeLevel: level.value,
      diet: diet.value,
    })
    return true
  }

  return {
    selected,
    presetName,
    price,
    crimeScore,
    level,
    diet,
    allergens,
    missing,
    reset,
    isSelected,
    hasSelection,
    toggle,
    clearCategory,
    addToCart,
  }
})
