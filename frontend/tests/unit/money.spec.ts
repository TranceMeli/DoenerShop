import { describe, expect, it } from 'vitest'
import { centsToEuros, eurosToCents } from '../../src/lib/money'

describe('money helpers', () => {
  it('converts typed euros to integer cents without float drift', () => {
    expect(eurosToCents('6.50')).toBe(650)
    expect(eurosToCents('6,5')).toBe(650)
    expect(eurosToCents(0.1 + 0.2)).toBe(30)
    expect(eurosToCents('0')).toBe(0)
  })

  it('rejects values that are not a valid price', () => {
    expect(eurosToCents('')).toBeNull()
    expect(eurosToCents('abc')).toBeNull()
    expect(eurosToCents('-1')).toBeNull()
    expect(eurosToCents('5000')).toBeNull()
  })

  it('converts cents back to euros', () => {
    expect(centsToEuros(650)).toBe(6.5)
  })
})
