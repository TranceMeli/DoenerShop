<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, House } from 'lucide-vue-next'

const { t } = useI18n()
const route = useRoute()

/**
 * "Back" goes one step up in the ordering flow instead of through the browser history, so it
 * always lands on a sensible page. The confirmation page has none, the order is finished there.
 */
const BACK_TARGET: Record<string, string> = {
  menu: '/',
  configure: '/menu',
  review: '/menu',
  checkout: '/review',
}

const backTo = computed(() => BACK_TARGET[String(route.name)])
const showHome = computed(() => route.name !== 'start')
const button =
  'flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg px-4 font-semibold'
</script>

<template>
  <header v-if="backTo || showHome" class="border-b-2 border-divider bg-surface p-4">
    <nav class="flex items-center justify-between gap-3" :aria-label="t('nav.label')">
      <div class="flex gap-3">
        <router-link v-if="backTo" :to="backTo" :class="button" data-testid="nav-back">
          <ArrowLeft :size="20" aria-hidden="true" />
          {{ t('nav.back') }}
        </router-link>
        <router-link v-if="showHome" to="/" :class="button" data-testid="nav-home">
          <House :size="20" aria-hidden="true" />
          {{ t('nav.home') }}
        </router-link>
      </div>
    </nav>
  </header>
</template>
