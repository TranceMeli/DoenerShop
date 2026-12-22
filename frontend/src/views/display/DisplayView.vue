<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchDisplay } from '../../api/client'
import type { DisplayData } from '../../api/types'
import { usePolling } from '../../composables/usePolling'

const { t } = useI18n()
const data = ref<DisplayData>({ preparing: [], ready: [] })
const offline = ref(false)

usePolling(async () => {
  try {
    data.value = await fetchDisplay()
    offline.value = false
  } catch {
    offline.value = true
  }
})
</script>

<template>
  <main class="grid min-h-screen gap-6 p-6 md:grid-cols-2">
    <p v-if="offline" role="alert" class="font-semibold md:col-span-2">
      {{ t('display.offline') }}
    </p>
    <section aria-labelledby="preparing-title" class="space-y-4 rounded-2xl bg-surface p-6">
      <h1 id="preparing-title" class="font-heading text-3xl font-bold">
        {{ t('display.preparing') }}
      </h1>
      <ul class="flex flex-wrap gap-4" data-testid="preparing">
        <li v-for="number in data.preparing" :key="number" class="font-heading text-5xl font-bold">
          {{ number }}
        </li>
      </ul>
    </section>
    <section
      aria-labelledby="ready-title"
      class="space-y-4 rounded-2xl border-4 border-success bg-selected-bg p-6"
    >
      <h2 id="ready-title" class="font-heading text-3xl font-bold">{{ t('display.ready') }}</h2>
      <ul class="flex flex-wrap gap-4" data-testid="ready">
        <li v-for="number in data.ready" :key="number" class="font-heading text-6xl font-bold">
          {{ number }}
        </li>
      </ul>
    </section>
  </main>
</template>
