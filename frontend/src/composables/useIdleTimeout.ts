import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue'

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart'] as const

interface IdleOptions {
  /** Time without input before the warning appears. */
  idleMs: number
  /** Time the warning is shown before the session is reset. */
  warnMs: number
  enabled: Ref<boolean>
  onTimeout: () => void
}

/**
 * Detects a kiosk that was left alone. After `idleMs` without input a warning is shown, after
 * `warnMs` more the session is reset. Input while the warning is open does not dismiss it, the
 * guest has to confirm with the button so that a stray touch cannot keep an abandoned order alive.
 */
export function useIdleTimeout(options: IdleOptions) {
  const warning = ref(false)
  const secondsLeft = ref(Math.ceil(options.warnMs / 1000))
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let countdown: ReturnType<typeof setInterval> | undefined

  function clearTimers(): void {
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    if (countdown !== undefined) clearInterval(countdown)
    idleTimer = undefined
    countdown = undefined
  }

  function startIdle(): void {
    clearTimers()
    warning.value = false
    if (!options.enabled.value) return
    idleTimer = setTimeout(startWarning, options.idleMs)
  }

  function startWarning(): void {
    warning.value = true
    secondsLeft.value = Math.ceil(options.warnMs / 1000)
    countdown = setInterval(() => {
      secondsLeft.value -= 1
      if (secondsLeft.value <= 0) {
        clearTimers()
        warning.value = false
        options.onTimeout()
      }
    }, 1000)
  }

  function onActivity(): void {
    if (!warning.value) startIdle()
  }

  /** The guest confirmed that they are still there. */
  function keepAlive(): void {
    startIdle()
  }

  onMounted(() => {
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
    startIdle()
  })
  onUnmounted(() => {
    ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity))
    clearTimers()
  })
  watch(options.enabled, startIdle)

  return { warning, secondsLeft, keepAlive }
}
