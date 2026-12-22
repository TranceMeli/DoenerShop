import { ref, watch } from 'vue'
import { defineStore } from 'pinia'

export const useAccessibilityStore = defineStore('accessibility', () => {
  const largeText = ref(false)
  const lowMode = ref(false)
  const highContrast = ref(false)

  watch(
    largeText,
    (on) => {
      document.documentElement.classList.toggle('large-text', on)
    },
    { immediate: true },
  )

  watch(
    highContrast,
    (on) => {
      document.documentElement.classList.toggle('high-contrast', on)
    },
    { immediate: true },
  )

  return { largeText, lowMode, highContrast }
})
