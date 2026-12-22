import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import DietBadge from '../../src/components/DietBadge.vue'
import { i18n } from '../../src/i18n'

function badge(diet: 'MEAT' | 'VEGETARIAN' | 'VEGAN') {
  return mount(DietBadge, { props: { diet }, global: { plugins: [i18n] } })
}

describe('DietBadge', () => {
  it('shows one leaf for vegetarian', () => {
    const wrapper = badge('VEGETARIAN')
    expect(wrapper.findAll('svg.lucide-leaf')).toHaveLength(1)
    expect(wrapper.text()).toContain('Vegetarisch')
  })

  it('shows two leaves for vegan', () => {
    const wrapper = badge('VEGAN')
    expect(wrapper.findAll('svg.lucide-leaf')).toHaveLength(2)
    expect(wrapper.text()).toContain('Vegan')
  })

  it('shows no leaf for meat', () => {
    const wrapper = badge('MEAT')
    expect(wrapper.findAll('svg.lucide-leaf')).toHaveLength(0)
    expect(wrapper.text()).toContain('Mit Fleisch')
  })

  it('hides the icon from screen readers, the text carries the meaning', () => {
    const icon = badge('VEGAN').get('[data-testid="diet-icon"]')
    expect(icon.attributes('aria-hidden')).toBe('true')
  })
})
