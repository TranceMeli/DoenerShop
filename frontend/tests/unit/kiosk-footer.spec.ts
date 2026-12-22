import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'
import KioskFooter from '../../src/components/KioskFooter.vue'
import { i18n } from '../../src/i18n'
import { useAccessibilityStore } from '../../src/stores/accessibility'
import { button, freshPinia, mountView } from './support/view'

enableAutoUnmount(afterEach)

const speak = vi.fn()
const cancel = vi.fn()

beforeEach(() => {
  speak.mockClear()
  cancel.mockClear()
  vi.stubGlobal('speechSynthesis', { speak, cancel })
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = ''
      onend: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor(readonly text: string) {}
    },
  )
  document.body.innerHTML = '<main>Was darf es sein?</main>'
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('kiosk footer', () => {
  it('toggles the accessibility options', async () => {
    const wrapper = await mountView(KioskFooter, freshPinia())
    const a11y = useAccessibilityStore()

    await button(wrapper, 'Große Schrift').trigger('click')
    await button(wrapper, 'Hoher Kontrast').trigger('click')
    await button(wrapper, 'Tiefer').trigger('click')

    expect([a11y.largeText, a11y.highContrast, a11y.lowMode]).toEqual([true, true, true])
  })

  it('switches the language', async () => {
    const wrapper = await mountView(KioskFooter, freshPinia())

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'en')!
      .trigger('click')

    expect(i18n.global.locale.value).toBe('en')
  })

  it('reads the page aloud in the chosen language and stops on the second press', async () => {
    const wrapper = await mountView(KioskFooter, freshPinia())
    const read = wrapper.find('[data-testid="read-aloud"]')

    await read.trigger('click')
    expect(speak).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'Was darf es sein?', lang: 'de' }),
    )
    expect(read.attributes('aria-pressed')).toBe('true')

    await read.trigger('click')
    expect(cancel).toHaveBeenCalled()
    expect(read.attributes('aria-pressed')).toBe('false')
  })

  it('releases the button when the reading has ended', async () => {
    const wrapper = await mountView(KioskFooter, freshPinia())
    const read = wrapper.find('[data-testid="read-aloud"]')
    await read.trigger('click')

    speak.mock.calls[0]![0].onend()
    await wrapper.vm.$nextTick()

    expect(read.attributes('aria-pressed')).toBe('false')
  })
})
