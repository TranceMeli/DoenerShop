import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CrimeLevel, Diet } from '../api/types'

export interface CartLine {
  uid: number
  kind: 'doener' | 'drink'
  name: string | null // null means a custom doener, the view translates it
  productId: number | null
  ingredientIds: number[]
  priceCents: number
  crimeScore: number
  crimeLevel: CrimeLevel
  diet: Diet
}

export const useCartStore = defineStore('cart', () => {
  const lines = ref<CartLine[]>([])
  let nextUid = 1

  const totalCents = computed(() => lines.value.reduce((sum, l) => sum + l.priceCents, 0))
  const count = computed(() => lines.value.length)

  function add(line: Omit<CartLine, 'uid'>): void {
    lines.value.push({ ...line, uid: nextUid++ })
  }

  /** Adds the same item once more, so that guests do not have to configure it again. */
  function duplicate(uid: number): void {
    const line = lines.value.find((l) => l.uid === uid)
    if (line) add({ ...line, ingredientIds: [...line.ingredientIds] })
  }

  function remove(uid: number): void {
    lines.value = lines.value.filter((l) => l.uid !== uid)
  }

  function clear(): void {
    lines.value = []
  }

  return { lines, totalCents, count, add, duplicate, remove, clear }
})
