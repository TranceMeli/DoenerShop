<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ALLERGEN_CODES } from '../../lib/allergens'

defineProps<{ legend: string }>()
const model = defineModel<string[]>({ required: true })
const { t } = useI18n()
</script>

<template>
  <fieldset class="space-y-2">
    <legend class="text-sm font-semibold">{{ legend }}</legend>
    <div class="flex flex-wrap gap-x-5 gap-y-2">
      <label v-for="code in ALLERGEN_CODES" :key="code" class="flex items-center gap-2">
        <input v-model="model" type="checkbox" :value="code" class="size-6 accent-primary" />
        {{ t(`allergen.${code}`) }}
      </label>
    </div>
  </fieldset>
</template>
