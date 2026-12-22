import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ScoreCard from '../../src/components/ScoreCard.vue'
import { i18n } from '../../src/i18n'

function card(score: number, lines: { name: string; offenses: unknown[] }[]) {
  return mount(ScoreCard, {
    props: { score, lines: lines as never },
    global: { plugins: [i18n] },
  })
}

describe('ScoreCard', () => {
  it('shows an innocent doener as acquitted without offenses', () => {
    const wrapper = card(0, [{ name: 'Döner Klassik', offenses: [] }])
    expect(wrapper.get('[data-testid="score-points"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="score-level"]').text()).toBe('Unbescholten')
    expect(wrapper.get('[data-testid="score-stamp"]').text()).toBe('Freispruch')
    expect(wrapper.find('[data-testid="score-none"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('AKTE GESCHLOSSEN')
  })

  it('lists the offenses with their points and names the level', () => {
    const wrapper = card(9, [
      {
        name: 'Eigener Döner',
        offenses: [
          { type: 'added', name: 'Ketchup', points: 3 },
          { type: 'added', name: 'Ananas', points: 3 },
          { type: 'empty', name: 'Soßen', points: 3 },
        ],
      },
    ])
    const rows = wrapper.findAll('[data-testid="offense"]')
    expect(rows).toHaveLength(3)
    expect(rows[0]!.text()).toContain('Mit Ketchup')
    expect(rows[0]!.text()).toContain('+3')
    expect(rows[2]!.text()).toContain('Ohne Soßen')
    expect(wrapper.get('[data-testid="score-level"]').text()).toBe('Schwerverbrecher')
    expect(wrapper.get('[data-testid="score-stamp"]').text()).toBe('Schuldig')
    expect(wrapper.get('[data-testid="score-step"]').text()).toBe('Stufe 4 von 5')
    expect(wrapper.text()).toContain('GESUCHT')
  })

  it('names the doener per offense list only when several doeners have offenses', () => {
    const one = card(2, [{ name: 'A', offenses: [{ type: 'omitted', name: 'Salat', points: 2 }] }])
    expect(one.text()).not.toContain('Offenses')
    expect(one.findAll('p').some((p) => p.text() === 'A')).toBe(false)

    const two = card(4, [
      { name: 'Erster', offenses: [{ type: 'omitted', name: 'Salat', points: 2 }] },
      { name: 'Zweiter', offenses: [{ type: 'omitted', name: 'Tomaten', points: 2 }] },
    ])
    expect(two.text()).toContain('Erster')
    expect(two.text()).toContain('Zweiter')
  })

  it('always says it is a joke', () => {
    expect(card(0, []).text()).toContain('Nur ein Scherz')
  })
})
