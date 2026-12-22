import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(__dirname, '../../src/styles/tokens.css'), 'utf8')

function token(name: string, source: string = css): string {
  const match = source.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!match) throw new Error(`Token ${name} not found`)
  return match[1]
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('design token contrast', () => {
  const textPairs: [string, string][] = [
    ['color-text', 'color-bg'],
    ['color-text', 'color-surface'],
    ['color-text-muted', 'color-bg'],
    ['color-text-muted', 'color-surface'],
    ['color-primary', 'color-bg'],
    ['color-on-primary', 'color-primary'],
    ['color-success', 'color-selected-bg'],
    ['color-text', 'color-fresh'],
    ['color-on-primary', 'color-pressed'],
    ['color-text-muted', 'color-divider'],
    ['kitchen-new', 'kitchen-surface'],
    ['kitchen-progress', 'kitchen-surface'],
    ['kitchen-ready', 'kitchen-surface'],
    ['kitchen-muted', 'kitchen-surface'],
  ]

  it.each(textPairs)('%s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it('strong border on background reaches 3:1', () => {
    expect(contrast(token('color-border-strong'), token('color-bg'))).toBeGreaterThanOrEqual(3)
  })
})

describe('high contrast tokens', () => {
  const block = css.slice(css.indexOf('html.high-contrast'))

  it.each([
    ['color-text', 'color-bg'],
    ['color-text-muted', 'color-surface'],
    ['color-primary', 'color-bg'],
    ['color-on-primary', 'color-primary'],
    ['color-success', 'color-selected-bg'],
    ['color-text', 'color-selected-bg'],
  ])('%s on %s reaches 7:1', (fg, bg) => {
    expect(contrast(token(fg, block), token(bg, block))).toBeGreaterThanOrEqual(7)
  })

  it('border and divider reach 7:1 on the background', () => {
    expect(
      contrast(token('color-border-strong', block), token('color-bg', block)),
    ).toBeGreaterThanOrEqual(7)
    expect(
      contrast(token('color-divider', block), token('color-bg', block)),
    ).toBeGreaterThanOrEqual(7)
  })
})
