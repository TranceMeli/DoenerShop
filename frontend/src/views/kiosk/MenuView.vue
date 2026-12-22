<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Plus, Sandwich, SlidersHorizontal } from 'lucide-vue-next'
import { useMenuStore } from '../../stores/menu'
import { useCartStore } from '../../stores/cart'
import { useConfiguratorStore } from '../../stores/configurator'
import { useFormat } from '../../composables/useFormat'
import type { MenuProduct } from '../../api/types'
import DietBadge from '../../components/DietBadge.vue'
import AllergenList from '../../components/AllergenList.vue'

const { t } = useI18n()
const router = useRouter()
const menu = useMenuStore()
const cart = useCartStore()
const configurator = useConfiguratorStore()
const { money } = useFormat()

onMounted(() => {
  if (!menu.menu) void menu.load()
})

function addPreset(product: MenuProduct): void {
  cart.add({
    kind: 'doener',
    name: product.name,
    productId: product.id,
    ingredientIds: [...product.defaultIngredientIds],
    priceCents: product.priceCents,
    crimeScore: product.crimeScore,
    crimeLevel: product.crimeLevel,
    diet: product.diet,
  })
}

function addDrink(product: MenuProduct): void {
  cart.add({
    kind: 'drink',
    name: product.name,
    productId: product.id,
    ingredientIds: [],
    priceCents: product.priceCents,
    crimeScore: 0,
    crimeLevel: 'INNOCENT',
    diet: product.diet,
  })
}

function customize(code: string | null): void {
  configurator.reset(code)
  void router.push('/configure')
}
</script>

<template>
  <main class="flex-1 space-y-8 p-6">
    <h1 class="font-heading text-4xl font-bold">{{ t('menu.title') }}</h1>

    <p v-if="menu.loading" role="status">{{ t('menu.loading') }}</p>
    <div v-else-if="menu.error" role="alert" class="space-y-3">
      <p>{{ t('menu.error') }}</p>
      <button
        type="button"
        class="min-h-14 rounded-xl bg-primary px-6 font-bold text-on-primary"
        @click="menu.load()"
      >
        {{ t('menu.retry') }}
      </button>
    </div>

    <template v-else-if="menu.menu">
      <section aria-labelledby="presets-title" class="space-y-4">
        <h2 id="presets-title" class="font-heading text-2xl font-bold">{{ t('menu.presets') }}</h2>
        <ul class="grid gap-4 md:grid-cols-2">
          <li
            v-for="product in menu.presets"
            :key="product.id"
            class="space-y-3 rounded-2xl border-2 border-divider bg-surface p-4"
            :data-testid="`preset-${product.code}`"
          >
            <img
              v-if="product.imagePath"
              :src="product.imagePath"
              alt=""
              loading="lazy"
              class="h-32 w-full rounded-xl object-cover"
            />
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-heading text-xl font-bold">{{ product.name }}</h3>
              <span class="text-xl font-bold">{{ money(product.priceCents) }}</span>
            </div>
            <p v-if="product.bestseller" class="text-sm font-semibold">
              {{ t('menu.bestseller') }}
            </p>
            <div class="flex flex-wrap gap-2">
              <DietBadge :diet="product.diet" />
            </div>
            <AllergenList :allergens="product.allergens" />
            <p v-if="product.soldOut" class="font-semibold">{{ t('menu.soldOut') }}</p>
            <div class="flex flex-wrap gap-3">
              <button
                type="button"
                class="inline-flex min-h-14 items-center gap-2 rounded-xl bg-primary px-5 font-bold text-on-primary disabled:opacity-50"
                :disabled="product.soldOut"
                @click="addPreset(product)"
              >
                <Plus :size="20" aria-hidden="true" />
                {{ t('menu.addToCart') }}
              </button>
              <button
                type="button"
                class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg px-5 font-bold disabled:opacity-50"
                :disabled="product.soldOut"
                @click="customize(product.code)"
              >
                <SlidersHorizontal :size="20" aria-hidden="true" />
                {{ t('menu.customize') }}
              </button>
            </div>
          </li>
        </ul>
        <button
          type="button"
          class="flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl border-2 border-primary bg-surface px-6 font-heading text-2xl font-bold text-primary"
          @click="customize(null)"
        >
          <Sandwich :size="28" aria-hidden="true" />
          {{ t('menu.custom') }}
        </button>
      </section>

      <section aria-labelledby="drinks-title" class="space-y-4">
        <h2 id="drinks-title" class="font-heading text-2xl font-bold">{{ t('menu.drinks') }}</h2>
        <ul class="grid gap-3 md:grid-cols-2">
          <li v-for="drink in menu.drinks" :key="drink.id">
            <button
              type="button"
              class="flex min-h-16 w-full items-center justify-between rounded-xl border-2 border-divider bg-surface px-4 text-left font-semibold disabled:opacity-50"
              :disabled="drink.soldOut"
              @click="addDrink(drink)"
            >
              <img
                v-if="drink.imagePath"
                :src="drink.imagePath"
                alt=""
                loading="lazy"
                class="size-12 shrink-0 rounded-lg object-cover"
              />
              <span class="flex-1"
                >{{ drink.name }}<span v-if="drink.soldOut"> ({{ t('menu.soldOut') }})</span></span
              >
              <span>{{ money(drink.priceCents) }}</span>
            </button>
            <AllergenList :allergens="drink.allergens" class="px-2 pt-1" />
          </li>
        </ul>
      </section>
    </template>
  </main>
</template>
