<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Diet } from '../api/types'
import { Beef } from 'lucide-vue-next'
import LeafIcon from './LeafIcon.vue'

defineProps<{ diet: Diet }>()
const { t } = useI18n()
</script>

<template>
  <span
    class="inline-flex items-center gap-2 rounded-full border-2 border-border-strong px-3 py-1 text-sm font-semibold"
    :class="diet === 'MEAT' ? 'bg-bg' : 'bg-fresh'"
    :data-diet="diet"
  >
    <!-- one leaf for vegetarian, two leaves for vegan, a drumstick for meat -->
    <span aria-hidden="true" class="flex items-center" data-testid="diet-icon">
      <Beef v-if="diet === 'MEAT'" :size="20" :stroke-width="2.2" />
      <LeafIcon v-else />
      <LeafIcon v-if="diet === 'VEGAN'" class="-ml-1" />
    </span>
    {{ t(`diet.${diet}`) }}
  </span>
</template>
