<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ALargeSmall, ArrowDownToLine, Contrast, Volume2 } from 'lucide-vue-next'
import { useAccessibilityStore } from '../stores/accessibility'
import { useReadAloud } from '../composables/useReadAloud'

const { t, locale } = useI18n()
const a11y = useAccessibilityStore()
const languages = ['de', 'en', 'tr'] as const
const reader = useReadAloud()

function toggleReading(): void {
  if (reader.speaking.value) {
    reader.stop()
    return
  }
  const main = document.querySelector('main')
  reader.speak(main?.textContent ?? '', locale.value)
}
</script>

<template>
  <footer class="border-t-2 border-divider bg-surface p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap gap-3" role="group" :aria-label="t('a11y.title')">
        <button
          type="button"
          class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg aria-pressed:border-pressed aria-pressed:bg-pressed aria-pressed:text-on-primary aria-pressed:before:content-['✓_'] px-4 font-semibold"
          :aria-pressed="a11y.largeText"
          @click="a11y.largeText = !a11y.largeText"
        >
          <ALargeSmall :size="20" aria-hidden="true" />
          {{ t('a11y.largeText') }}
        </button>
        <button
          type="button"
          class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg aria-pressed:border-pressed aria-pressed:bg-pressed aria-pressed:text-on-primary aria-pressed:before:content-['✓_'] px-4 font-semibold"
          :aria-pressed="a11y.highContrast"
          @click="a11y.highContrast = !a11y.highContrast"
        >
          <Contrast :size="20" aria-hidden="true" />
          {{ t('a11y.highContrast') }}
        </button>
        <button
          v-if="reader.supported"
          type="button"
          class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg aria-pressed:border-pressed aria-pressed:bg-pressed aria-pressed:text-on-primary aria-pressed:before:content-['✓_'] px-4 font-semibold"
          :aria-pressed="reader.speaking.value"
          data-testid="read-aloud"
          @click="toggleReading"
        >
          <Volume2 :size="20" aria-hidden="true" />
          {{ t('a11y.readAloud') }}
        </button>
        <button
          type="button"
          class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg aria-pressed:border-pressed aria-pressed:bg-pressed aria-pressed:text-on-primary aria-pressed:before:content-['✓_'] px-4 font-semibold"
          :aria-pressed="a11y.lowMode"
          @click="a11y.lowMode = !a11y.lowMode"
        >
          <ArrowDownToLine :size="20" aria-hidden="true" />
          {{ t('a11y.lowMode') }}
        </button>
      </div>
      <div class="flex gap-2" role="group" :aria-label="t('a11y.language')">
        <button
          v-for="lang in languages"
          :key="lang"
          type="button"
          class="min-h-14 min-w-14 rounded-xl border-2 border-border-strong bg-bg aria-pressed:border-pressed aria-pressed:bg-pressed aria-pressed:text-on-primary aria-pressed:before:content-['✓_'] px-3 font-semibold uppercase"
          :aria-pressed="locale === lang"
          @click="locale = lang"
        >
          {{ lang }}
        </button>
      </div>
    </div>
  </footer>
</template>
