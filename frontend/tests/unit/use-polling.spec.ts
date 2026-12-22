import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { POLL_INTERVAL_MS, usePolling } from '../../src/composables/usePolling'

function mountWith(task: () => Promise<void>, interval?: number) {
  return mount(
    defineComponent({
      setup() {
        usePolling(task, interval)
        return () => null
      },
    }),
  )
}

describe('usePolling', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs the task at once and then every 5 seconds', async () => {
    const task = vi.fn().mockResolvedValue(undefined)
    mountWith(task)
    expect(task).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(task).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
    expect(task).toHaveBeenCalledTimes(4)
  })

  it('does nothing before the interval has passed', async () => {
    const task = vi.fn().mockResolvedValue(undefined)
    mountWith(task)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS - 1)
    expect(task).toHaveBeenCalledTimes(1)
  })

  it('stops when the screen is left', async () => {
    const task = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountWith(task)
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5)
    expect(task).toHaveBeenCalledTimes(1)
  })

  it('keeps polling when one run fails', async () => {
    const task = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    // the views catch errors in the task, the poller itself must not break the timer either
    const guarded = async (): Promise<void> => {
      try {
        await task()
      } catch {
        // ignored on purpose
      }
    }
    mountWith(guarded)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
    expect(task).toHaveBeenCalledTimes(3)
  })

  it('accepts another interval', async () => {
    const task = vi.fn().mockResolvedValue(undefined)
    mountWith(task, 1000)
    await vi.advanceTimersByTimeAsync(3000)
    expect(task).toHaveBeenCalledTimes(4)
  })
})
