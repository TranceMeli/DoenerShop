import { onMounted, onUnmounted } from 'vue'

export const POLL_INTERVAL_MS = 5000

/**
 * Runs a task now and then every 5 seconds. This is the fallback for live updates, a Mercure
 * subscription can replace it later without changing the views.
 */
export function usePolling(task: () => Promise<void>, intervalMs = POLL_INTERVAL_MS): void {
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    void task()
    timer = setInterval(() => void task(), intervalMs)
  })
  onUnmounted(() => {
    if (timer !== undefined) clearInterval(timer)
  })
}
