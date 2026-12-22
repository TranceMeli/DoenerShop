<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Fingerprint, Siren } from 'lucide-vue-next'
import type { CrimeLevel, Offense } from '../api/types'
import { crimeLevel } from '../lib/pricing'

/**
 * The DoenerCrime score card: a wanted poster on top, the police file with the offenses below.
 * It is a joke and says so. The text carries all information, the meter is only decoration.
 */
const props = defineProps<{
  score: number
  /** The offenses per order line, so that a card with several doeners stays readable */
  lines: { name: string; offenses: Offense[] }[]
}>()

const { t } = useI18n()

const LEVELS: CrimeLevel[] = ['INNOCENT', 'SUSPICIOUS', 'PETTY_CRIMINAL', 'FELON', 'GODFATHER']
const level = computed(() => crimeLevel(props.score))
const levelNumber = computed(() => LEVELS.indexOf(level.value) + 1)
const guilty = computed(() => props.score > 0)
const scoredLines = computed(() => props.lines.filter((line) => line.offenses.length > 0))
</script>

<template>
  <section
    class="w-full overflow-hidden rounded-2xl border-4 border-double border-border-strong bg-surface text-center"
    :aria-label="t('crime.card.label')"
    data-testid="score-card"
  >
    <header
      class="flex items-center justify-center gap-3 bg-text px-4 py-3 font-heading text-2xl font-bold tracking-widest text-bg"
    >
      <Siren :size="28" aria-hidden="true" />
      {{ guilty ? t('crime.card.wanted') : t('crime.card.closed') }}
      <Siren :size="28" aria-hidden="true" />
    </header>

    <div class="space-y-2 p-4">
      <p class="text-sm font-semibold uppercase tracking-widest text-text-muted">
        {{ guilty ? t('crime.card.reason') : t('crime.card.noCharge') }}
      </p>
      <p class="font-heading text-7xl font-bold leading-none" data-testid="score-points">
        {{ score }}
      </p>
      <p>{{ t('crime.card.points') }}</p>
      <p class="font-heading text-3xl font-bold" data-testid="score-level">
        {{ t(`crime.level.${level}`) }}
      </p>
      <p
        class="inline-block -rotate-3 rounded-lg border-4 border-primary px-4 py-1 font-heading text-xl font-bold uppercase tracking-wider text-primary"
        data-testid="score-stamp"
      >
        {{ guilty ? t('crime.card.guilty') : t('crime.card.acquitted') }}
      </p>
      <p class="font-semibold">{{ t(`crime.joke.${level}`) }}</p>
    </div>

    <div class="space-y-3 border-t-2 border-dashed border-border-strong bg-bg p-4 text-left">
      <h2 class="flex items-center gap-2 font-heading text-xl font-bold">
        <Fingerprint :size="24" aria-hidden="true" />
        {{ t('crime.card.offenses') }}
      </h2>
      <p v-if="scoredLines.length === 0" data-testid="score-none">
        {{ t('crime.card.none') }}
      </p>
      <div v-for="(line, index) in scoredLines" :key="index" class="space-y-1">
        <p v-if="scoredLines.length > 1" class="text-sm font-semibold text-text-muted">
          {{ line.name }}
        </p>
        <ul>
          <li
            v-for="(offense, i) in line.offenses"
            :key="i"
            class="flex justify-between gap-3 border-b border-divider py-1"
            data-testid="offense"
          >
            <span>{{ t(`crime.offense.${offense.type}`, { name: offense.name }) }}</span>
            <span class="font-bold">+{{ offense.points }}</span>
          </li>
        </ul>
      </div>

      <div>
        <div class="flex gap-2" aria-hidden="true">
          <span
            v-for="n in 5"
            :key="n"
            class="h-3 flex-1 rounded-full border-2 border-border-strong"
            :class="n <= (guilty ? levelNumber : 0) ? 'bg-primary' : 'bg-bg'"
          />
        </div>
        <p class="mt-1 text-sm text-text-muted" data-testid="score-step">
          {{ t('crime.card.step', { n: levelNumber }) }}
        </p>
      </div>
      <p class="text-sm text-text-muted">{{ t('crime.card.disclaimer') }}</p>
    </div>
  </section>
</template>
