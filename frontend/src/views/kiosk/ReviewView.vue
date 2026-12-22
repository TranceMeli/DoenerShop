<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ArrowRight, Copy, Trash2, X } from 'lucide-vue-next'
import { useCartStore } from '../../stores/cart'
import { useFormat } from '../../composables/useFormat'
import DietBadge from '../../components/DietBadge.vue'

const { t } = useI18n()
const cart = useCartStore()
const { money } = useFormat()
</script>

<template>
  <main class="flex-1 space-y-6 p-6">
    <h1 class="font-heading text-4xl font-bold">{{ t('review.title') }}</h1>

    <p v-if="cart.count === 0" role="status">{{ t('review.empty') }}</p>
    <ul v-else class="space-y-3">
      <li
        v-for="line in cart.lines"
        :key="line.uid"
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-divider bg-surface p-4"
        data-testid="cart-line"
      >
        <div class="space-y-2">
          <p class="text-xl font-bold">{{ line.name ?? t('review.customName') }}</p>
          <div class="flex flex-wrap gap-2">
            <DietBadge :diet="line.diet" />
          </div>
        </div>
        <div class="flex items-center gap-4">
          <span class="text-xl font-bold">{{ money(line.priceCents) }}</span>
          <button
            type="button"
            class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg px-4 font-semibold"
            data-testid="again"
            @click="cart.duplicate(line.uid)"
          >
            <Copy :size="20" aria-hidden="true" />
            {{ t('review.again') }}
          </button>
          <button
            type="button"
            class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-bg px-4 font-semibold"
            @click="cart.remove(line.uid)"
          >
            <X :size="20" aria-hidden="true" />
            {{ t('review.remove') }}
          </button>
        </div>
      </li>
    </ul>

    <p v-if="cart.count > 0" class="text-3xl font-bold" data-testid="cart-total">
      {{ t('review.total') }}: {{ money(cart.totalCents) }}
    </p>

    <div class="flex flex-wrap gap-3">
      <router-link
        to="/menu"
        class="flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-surface px-5 font-bold"
      >
        <ArrowLeft :size="20" aria-hidden="true" />
        {{ t('review.back') }}
      </router-link>
      <router-link
        v-if="cart.count > 0"
        to="/checkout"
        class="flex min-h-14 items-center gap-2 rounded-xl bg-primary px-6 font-bold text-on-primary"
      >
        {{ t('review.toCheckout') }}
        <ArrowRight :size="20" aria-hidden="true" />
      </router-link>
      <button
        v-if="cart.count > 0"
        type="button"
        class="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-border-strong bg-surface px-5 font-bold"
        @click="cart.clear()"
      >
        <Trash2 :size="20" aria-hidden="true" />
        {{ t('review.clear') }}
      </button>
    </div>
  </main>
</template>
