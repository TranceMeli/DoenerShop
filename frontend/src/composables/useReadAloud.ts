import { ref } from 'vue'

/**
 * Reads text aloud with the speech synthesis of the browser. The button is only offered when the
 * browser has it. No audio data leaves the device.
 */
export function useReadAloud() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const speaking = ref(false)

  function stop(): void {
    if (!supported) return
    window.speechSynthesis.cancel()
    speaking.value = false
  }

  function speak(text: string, lang: string): void {
    if (!supported || text.trim() === '') return
    stop()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.onend = () => (speaking.value = false)
    utterance.onerror = () => (speaking.value = false)
    speaking.value = true
    window.speechSynthesis.speak(utterance)
  }

  return { supported, speaking, speak, stop }
}
