/** Euro amount typed by a person to integer cents, or null when it is not a valid price. */
export function eurosToCents(input: string | number): number | null {
  if (typeof input === 'string' && input.trim() === '') return null
  const value = typeof input === 'number' ? input : Number(input.trim().replace(',', '.'))
  if (!Number.isFinite(value) || value < 0 || value > 1000) return null
  return Math.round(value * 100)
}

export function centsToEuros(cents: number): number {
  return cents / 100
}
