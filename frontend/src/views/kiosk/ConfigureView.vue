<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ArrowRight, ShoppingCart } from 'lucide-vue-next'
import { useMenuStore } from '../../stores/menu'
import { useConfiguratorStore } from '../../stores/configurator'
import { useFormat } from '../../composables/useFormat'
import DietBadge from '../../components/DietBadge.vue'
import AllergenList from '../../components/AllergenList.vue'

const { t } = useI18n()
const router = useRouter()
const menu = useMenuStore()
const configurator = useConfiguratorStore()
const { money } = useFormat()

const step = ref(0)
const categories = computed(() => menu.categories)
const category = computed(() => categories.value[step.value])
const isLast = computed(() => step.value === categories.value.length - 1)
const canContinue = computed(
  () => !category.value || !category.value.required || configurator.hasSelection(category.value),
)

if (!menu.menu) void menu.load()

function next(): void {
  if (!canContinue.value) return
  if (isLast.value) {
    if (configurator.addToCart()) void router.push('/menu')
    return
  }
  step.value += 1
}
</script>

<template>
  <main class="flex flex-1 flex-col gap-6 p-6">
    <p v-if="!category" role="status">{{ t('menu.loading') }}</p>
    <template v-else>
      <header class="space-y-1">
        <p class="font-semibold text-text-muted">
          {{ t('configure.step', { current: step + 1, total: categories.length }) }}
        </p>
        <h1 class="font-heading text-4xl font-bold">{{ category.name }}</h1>
        <p class="text-text-muted">
          {{ category.required ? t('configure.required') : t('configure.optional') }},
          {{ category.selection === 'single' ? t('configure.single') : t('configure.multi') }}
        </p>
      </header>

      <ul class="grid gap-3 md:grid-cols-2">
        <li v-if="!category.required">
          <button
            type="button"
            class="flex min-h-16 w-full items-center rounded-xl border-2 px-4 text-left font-semibold"
            :class="
              configurator.hasSelection(category)
                ? 'border-divider bg-surface'
                : 'border-success bg-selected-bg'
            "
            :aria-pressed="!configurator.hasSelection(category)"
            @click="configurator.clearCategory(category)"
          >
            {{ t('configure.none') }}
          </button>
        </li>
        <li v-for="ingredient in category.ingredients" :key="ingredient.id">
          <button
            type="button"
            class="flex min-h-16 w-full items-center justify-between gap-2 rounded-xl border-2 px-4 text-left font-semibold disabled:opacity-50"
            :class="
              configurator.isSelected(ingredient)
                ? 'border-success bg-selected-bg'
                : 'border-divider bg-surface'
            "
            :aria-pressed="configurator.isSelected(ingredient)"
            :disabled="ingredient.soldOut"
            :data-testid="`ingredient-${ingredient.code}`"
            @click="configurator.toggle(category, ingredient)"
          >
            <img
              v-if="ingredient.imagePath"
              :src="ingredient.imagePath"
              alt=""
              loading="lazy"
              class="size-12 shrink-0 rounded-lg object-cover"
            />
            <span class="flex-1">
              <span v-if="configurator.isSelected(ingredient)" aria-hidden="true">✓ </span
              >{{ ingredient.name }}
              <span v-if="ingredient.soldOut" class="block text-sm">{{ t('menu.soldOut') }}</span>
            </span>
            <span v-if="ingredient.priceCents > 0">+{{ money(ingredient.priceCents) }}</span>
          </button>
        </li>
      </ul>

      <section
        class="mt-auto space-y-3 rounded-2xl border-2 border-divider bg-surface p-4"
        :aria-label="t('configure.summary')"
        aria-live="polite"
      >
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-2xl font-bold" data-testid="live-price">{{
            money(configurator.price)
          }}</span>
          <DietBadge :diet="configurator.diet" />
        </div>
        <AllergenList :allergens="configurator.allergens" />
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg px-5 font-bold"
            @click="step > 0 ? (step -= 1) : router.push('/menu')"
          >
            <ArrowLeft :size="20" aria-hidden="true" />
            {{ step > 0 ? t('configure.back') : t('configure.cancel') }}
          </button>
          <button
            type="button"
            class="inline-flex min-h-14 items-center gap-2 rounded-xl bg-primary px-6 font-bold text-on-primary disabled:opacity-50"
            :disabled="!canContinue"
            data-testid="next"
            @click="next"
          >
            {{ isLast ? t('configure.addToCart') : t('configure.next') }}
            <component :is="isLast ? ShoppingCart : ArrowRight" :size="20" aria-hidden="true" />
          </button>
        </div>
      </section>
    </template>
  </main>
</template>
