<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, Circle, CircleDot } from 'lucide-vue-next'
import { PROGRESS_INDEX, PROGRESS_STEPS, type Progress } from '../lib/orderProgress'

const props = defineProps<{ state: Progress }>()
const { t } = useI18n()
const current = computed(() => PROGRESS_INDEX[props.state])

// done, now, still to come: three different shapes, not only different colours
function symbol(index: number) {
  if (index < current.value) return Check
  return index === current.value ? CircleDot : Circle
}
</script>

<template>
  <section class="w-full space-y-3 rounded-2xl border-2 border-divider bg-surface p-4 text-left">
    <h2 class="font-heading text-xl font-bold">{{ t('confirmation.progressTitle') }}</h2>
    <ol class="space-y-2" data-testid="progress">
      <li
        v-for="(step, index) in PROGRESS_STEPS"
        :key="step"
        class="flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-lg"
        :class="
          index === current ? 'border-success bg-selected-bg font-bold' : 'border-divider bg-bg'
        "
        :aria-current="index === current ? 'step' : undefined"
        :data-testid="`progress-${step}`"
      >
        <component :is="symbol(index)" :size="24" aria-hidden="true" />
        {{ t(`confirmation.progress.${step}`) }}
      </li>
    </ol>
    <p role="status" class="font-semibold" data-testid="progress-status">
      {{ t(`confirmation.progressStatus.${state}`) }}
    </p>
  </section>
</template>
