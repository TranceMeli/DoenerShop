import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchMenu } from '../api/client'
import type { Menu } from '../api/types'

export const useMenuStore = defineStore('menu', () => {
  const menu = ref<Menu | null>(null)
  const loading = ref(false)
  const error = ref(false)

  const categories = computed(() => menu.value?.categories ?? [])
  const presets = computed(() => menu.value?.products ?? [])
  const drinks = computed(() => menu.value?.drinks ?? [])

  async function load(): Promise<void> {
    loading.value = true
    error.value = false
    try {
      menu.value = await fetchMenu()
    } catch {
      error.value = true
    } finally {
      loading.value = false
    }
  }

  return { menu, loading, error, categories, presets, drinks, load }
})
