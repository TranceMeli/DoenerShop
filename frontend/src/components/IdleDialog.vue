<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useIdleTimeout } from '../composables/useIdleTimeout'
import { useOrderStore } from '../stores/order'

const props = withDefaults(defineProps<{ idleMs?: number; warnMs?: number }>(), {
  idleMs: 60_000,
  warnMs: 15_000,
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const order = useOrderStore()

// Nothing to protect on the start page
const enabled = computed(() => route.meta.area === 'kiosk' && route.name !== 'start')

function restart(): void {
  order.reset()
  void router.push('/')
}

const { warning, secondsLeft, keepAlive } = useIdleTimeout({
  idleMs: props.idleMs,
  warnMs: props.warnMs,
  enabled,
  onTimeout: restart,
})

const continueButton = ref<HTMLButtonElement | null>(null)
watch(warning, async (open) => {
  if (open) {
    await nextTick()
    continueButton.value?.focus()
  }
})
</script>

<template>
  <div
    v-if="warning"
    class="fixed inset-0 z-50 flex items-center justify-center bg-text/70 p-6"
    data-testid="idle-overlay"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="idle-title"
      aria-describedby="idle-text"
      class="w-full max-w-lg space-y-5 rounded-2xl border-4 border-primary bg-bg p-6"
    >
      <h2 id="idle-title" class="font-heading text-3xl font-bold">{{ t('idle.title') }}</h2>
      <p id="idle-text" class="text-xl" data-testid="idle-text">
        {{ t('idle.text', { seconds: secondsLeft }) }}
      </p>
      <div class="flex flex-wrap gap-3">
        <button
          ref="continueButton"
          type="button"
          class="min-h-16 rounded-xl bg-primary px-6 text-lg font-bold text-on-primary"
          data-testid="idle-continue"
          @click="keepAlive"
        >
          {{ t('idle.continue') }}
        </button>
        <button
          type="button"
          class="min-h-16 rounded-xl border-2 border-border-strong bg-surface px-6 text-lg font-bold"
          data-testid="idle-restart"
          @click="restart"
        >
          {{ t('idle.restart') }}
        </button>
      </div>
    </div>
  </div>
</template>
