<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ShoppingCart } from 'lucide-vue-next'
import { useCartStore } from '../stores/cart'
import { useFormat } from '../composables/useFormat'

const { t } = useI18n()
const route = useRoute()
const cart = useCartStore()
const { money } = useFormat()
// The template is a bar at the bottom edge that takes its own space, so it never covers the
// choices above it. The button sits on its right side, from the start page to the checkout.
</script>

<template>
  <div
    v-if="route.name !== 'confirmation'"
    class="sticky bottom-0 z-30 flex justify-end border-t-2 border-divider bg-surface p-3"
  >
    <router-link
      to="/review"
      class="flex min-h-16 items-center gap-3 rounded-2xl px-6 text-lg font-bold"
      :class="
        cart.count > 0
          ? 'bg-primary text-on-primary'
          : 'border-2 border-border-strong bg-bg text-text'
      "
      data-testid="nav-cart"
    >
      <ShoppingCart :size="24" aria-hidden="true" />
      {{ t('menu.toReview') }} ({{ cart.count }}) {{ money(cart.totalCents) }}
    </router-link>
  </div>
</template>
