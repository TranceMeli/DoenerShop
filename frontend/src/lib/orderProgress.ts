import type { DisplayData } from '../api/types'

/** Where an order stands. "Received" is always true once the confirmation page is shown. */
export type Progress = 'preparing' | 'ready' | 'done'

export const PROGRESS_STEPS = ['received', 'preparing', 'ready'] as const

/** Index of the step that is happening now, past the last step means everything is done. */
export const PROGRESS_INDEX: Record<Progress, number> = { preparing: 1, ready: 2, done: 3 }

/**
 * Works out where an order stands from the public pickup display. The display lists new orders
 * and orders in work together as "preparing", so those two cannot be told apart here. A number
 * that is not listed counts as handed out only after it was ready, otherwise the order stays in
 * preparation (for example after a short network gap).
 */
export function nextProgress(current: Progress, number: string, data: DisplayData): Progress {
  if (data.ready.includes(number)) return 'ready'
  if (data.preparing.includes(number)) return 'preparing'
  return current === 'ready' || current === 'done' ? 'done' : 'preparing'
}
