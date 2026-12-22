<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ allergens: string[] }>()
const { t } = useI18n()
const names = computed(() => props.allergens.map((code) => t(`allergen.${code}`)).join(', '))
</script>

<template>
  <p v-if="allergens.length > 0" class="text-sm" data-testid="allergens">
    <span class="font-semibold">{{ t('allergen.label') }}:</span> {{ names }}
  </p>
</template>
