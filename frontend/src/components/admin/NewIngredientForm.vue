<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { eurosToCents } from '../../lib/money'
import AllergenPicker from './AllergenPicker.vue'
import type { Diet, NewIngredient } from '../../api/types'

const props = defineProps<{
  categoryName: string
  save: (data: NewIngredient) => Promise<boolean>
}>()

const { t } = useI18n()
const open = ref(false)
const name = ref('')
const price = ref('')
const points = ref(0)
// no default: the diet is a promise to guests with allergies or diets, so it is chosen on purpose
const diet = ref<Diet | ''>('')
const classic = ref(false)
const allergens = ref<string[]>([])

const cents = computed(() => eurosToCents(price.value))
const valid = computed(
  () =>
    name.value.trim() !== '' &&
    cents.value !== null &&
    diet.value !== '' &&
    Number.isInteger(points.value) &&
    points.value >= 0 &&
    points.value <= 50,
)

function reset(): void {
  name.value = ''
  price.value = ''
  points.value = 0
  diet.value = ''
  classic.value = false
  allergens.value = []
}

async function submit(): Promise<void> {
  if (!valid.value || cents.value === null || diet.value === '') return
  const created = await props.save({
    name: name.value.trim(),
    priceCents: cents.value,
    diet: diet.value,
    crimePoints: points.value,
    classic: classic.value,
    allergens: allergens.value,
  })
  if (created) {
    reset()
    open.value = false
  }
}

const field = 'min-h-14 w-full rounded-xl border-2 border-border-strong bg-bg px-3 text-base'
</script>

<template>
  <div>
    <button
      v-if="!open"
      type="button"
      class="min-h-14 rounded-xl border-2 border-primary bg-surface px-5 font-bold text-primary"
      data-testid="add-ingredient"
      @click="open = true"
    >
      {{ t('admin.add') }}<span class="sr-only">: {{ categoryName }}</span>
    </button>
    <form
      v-else
      class="grid gap-3 rounded-2xl border-2 border-divider bg-surface p-4 md:grid-cols-2"
      data-testid="new-ingredient-form"
      @submit.prevent="submit"
    >
      <h3 class="font-heading text-lg font-bold md:col-span-2">
        {{ t('admin.add') }}: {{ categoryName }}
      </h3>
      <label class="space-y-1 text-sm font-semibold">
        {{ t('admin.col.name') }}
        <input
          v-model="name"
          type="text"
          maxlength="100"
          required
          :class="field"
          data-testid="new-name"
        />
      </label>
      <label class="space-y-1 text-sm font-semibold">
        {{ t('admin.col.price') }}
        <input
          v-model="price"
          type="number"
          min="0"
          step="0.05"
          required
          :class="field"
          data-testid="new-price"
        />
      </label>
      <label class="space-y-1 text-sm font-semibold">
        {{ t('admin.col.points') }}
        <input v-model.number="points" type="number" min="0" max="50" :class="field" />
      </label>
      <label class="space-y-1 text-sm font-semibold">
        {{ t('admin.col.diet') }}
        <select v-model="diet" required :class="field" data-testid="new-diet">
          <option value="" disabled>{{ t('admin.form.chooseDiet') }}</option>
          <option value="MEAT">{{ t('diet.MEAT') }}</option>
          <option value="VEGETARIAN">{{ t('diet.VEGETARIAN') }}</option>
          <option value="VEGAN">{{ t('diet.VEGAN') }}</option>
        </select>
      </label>
      <label class="flex items-center gap-3 text-sm font-semibold md:col-span-2">
        <input v-model="classic" type="checkbox" class="size-7 accent-primary" />
        {{ t('admin.col.classic') }}
      </label>
      <div class="space-y-2 md:col-span-2">
        <AllergenPicker v-model="allergens" :legend="t('admin.form.allergens')" />
        <p class="text-sm text-text-muted">{{ t('admin.form.allergenHint') }}</p>
      </div>
      <div class="flex flex-wrap gap-3 md:col-span-2">
        <button
          type="submit"
          class="min-h-14 rounded-xl bg-primary px-5 font-bold text-on-primary disabled:opacity-50"
          :disabled="!valid"
          data-testid="new-save"
        >
          {{ t('admin.form.save') }}
        </button>
        <button
          type="button"
          class="min-h-14 rounded-xl border-2 border-border-strong bg-bg px-5 font-bold"
          @click="open = false"
        >
          {{ t('admin.form.cancel') }}
        </button>
      </div>
    </form>
  </div>
</template>
