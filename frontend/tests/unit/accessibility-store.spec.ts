import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useAccessibilityStore } from '../../src/stores/accessibility'

describe('accessibility store', () => {
  beforeEach(() => {
    document.documentElement.className = ''
    setActivePinia(createPinia())
  })

  it('starts with every option off', () => {
    const a11y = useAccessibilityStore()
    expect(a11y.largeText).toBe(false)
    expect(a11y.highContrast).toBe(false)
    expect(a11y.lowMode).toBe(false)
    expect(document.documentElement.classList.contains('large-text')).toBe(false)
  })

  it('switches the page classes with the toggles and back', async () => {
    const a11y = useAccessibilityStore()
    a11y.largeText = true
    a11y.highContrast = true
    await nextTick()
    expect(document.documentElement.classList.contains('large-text')).toBe(true)
    expect(document.documentElement.classList.contains('high-contrast')).toBe(true)

    a11y.largeText = false
    a11y.highContrast = false
    await nextTick()
    expect(document.documentElement.classList.contains('large-text')).toBe(false)
    expect(document.documentElement.classList.contains('high-contrast')).toBe(false)
  })

  it('keeps the options independent of each other', async () => {
    const a11y = useAccessibilityStore()
    a11y.highContrast = true
    await nextTick()
    expect(document.documentElement.classList.contains('large-text')).toBe(false)
  })
})
