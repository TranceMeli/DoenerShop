<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ArrowRight } from 'lucide-vue-next'

const { t } = useI18n()
</script>

<template>
  <main class="flex flex-1 flex-col items-center justify-center gap-8 p-8 text-center">
    <h1 class="font-heading text-6xl font-bold text-primary">{{ t('app.title') }}</h1>
    <p class="text-2xl text-text-muted">{{ t('start.tagline') }}</p>
    <router-link
      to="/menu"
      class="flex min-h-20 items-center gap-3 rounded-2xl bg-primary px-12 font-heading text-3xl font-bold text-on-primary"
    >
      {{ t('start.cta') }}
      <ArrowRight :size="32" aria-hidden="true" />
    </router-link>
  </main>
</template>
