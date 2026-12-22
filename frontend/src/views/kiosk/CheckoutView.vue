<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Banknote, Check, CreditCard, ShoppingBag, Utensils } from 'lucide-vue-next'
import { useCartStore } from '../../stores/cart'
import { useOrderStore } from '../../stores/order'
import { useFormat } from '../../composables/useFormat'
import type { PaymentMethod, ServiceType } from '../../api/types'

const { t } = useI18n()
const router = useRouter()
const cart = useCartStore()
const order = useOrderStore()
const { money } = useFormat()

const serviceType = ref<ServiceType | null>(null)
const method = ref<PaymentMethod | null>(null)

// Test tokens of the payment gateway. No card number is ever entered or sent.
const TOKEN_OK = 'tok_visa'
const TOKEN_DECLINE = 'tok_decline'

async function pay(token?: string): Promise<void> {
  if (!serviceType.value || !method.value) return
  if (await order.submit(serviceType.value, method.value, token)) {
    void router.push('/confirmation')
  }
}
</script>

<template>
  <main class="flex-1 space-y-6 p-6">
    <h1 class="font-heading text-4xl font-bold">{{ t('checkout.title') }}</h1>

    <p v-if="cart.count === 0" role="status">{{ t('review.empty') }}</p>
    <template v-else>
      <ul class="space-y-1" data-testid="checkout-lines">
        <li v-for="line in cart.lines" :key="line.uid" class="flex justify-between gap-3">
          <span>{{ line.name ?? t('review.customName') }}</span>
          <span>{{ money(line.priceCents) }}</span>
        </li>
      </ul>
      <p class="text-3xl font-bold">{{ t('review.total') }}: {{ money(cart.totalCents) }}</p>

      <section aria-labelledby="service-title" class="space-y-3">
        <h2 id="service-title" class="font-heading text-2xl font-bold">
          {{ t('checkout.service') }}
        </h2>
        <div class="grid gap-3 md:grid-cols-2">
          <button
            v-for="option in ['DINE_IN', 'TAKEAWAY'] as const"
            :key="option"
            type="button"
            class="flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 px-4 text-lg font-semibold"
            :class="
              serviceType === option ? 'border-success bg-selected-bg' : 'border-divider bg-surface'
            "
            :aria-pressed="serviceType === option"
            :data-testid="`service-${option}`"
            @click="serviceType = option"
          >
            <Check v-if="serviceType === option" :size="20" aria-hidden="true" />
            <component
              :is="option === 'DINE_IN' ? Utensils : ShoppingBag"
              :size="20"
              aria-hidden="true"
            />
            {{ t(`checkout.serviceType.${option}`) }}
          </button>
        </div>
      </section>

      <section aria-labelledby="method-title" class="space-y-3">
        <h2 id="method-title" class="font-heading text-2xl font-bold">
          {{ t('checkout.method') }}
        </h2>
        <div class="grid gap-3 md:grid-cols-2">
          <button
            v-for="option in ['CARD', 'CASH'] as const"
            :key="option"
            type="button"
            class="flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 px-4 text-lg font-semibold"
            :class="
              method === option ? 'border-success bg-selected-bg' : 'border-divider bg-surface'
            "
            :aria-pressed="method === option"
            :data-testid="`method-${option}`"
            @click="method = option"
          >
            <Check v-if="method === option" :size="20" aria-hidden="true" />
            <component
              :is="option === 'CARD' ? CreditCard : Banknote"
              :size="20"
              aria-hidden="true"
            />
            {{ t(`checkout.methodType.${option}`) }}
          </button>
        </div>
      </section>

      <p
        v-if="order.error"
        role="alert"
        class="rounded-xl border-2 border-primary p-4 font-semibold"
        data-testid="checkout-error"
      >
        {{ t(`checkout.error.${order.error}`) }}
      </p>

      <section
        v-if="method === 'CARD'"
        class="space-y-3 rounded-2xl border-2 border-divider bg-surface p-4"
      >
        <p class="font-semibold">{{ t('checkout.testMode') }}</p>
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            class="min-h-14 rounded-xl bg-primary px-6 font-bold text-on-primary disabled:opacity-50"
            :disabled="!serviceType || order.submitting"
            data-testid="pay-card"
            @click="pay(TOKEN_OK)"
          >
            {{ t('checkout.payCard') }}
          </button>
          <button
            type="button"
            class="min-h-14 rounded-xl border-2 border-border-strong bg-bg px-5 font-bold disabled:opacity-50"
            :disabled="!serviceType || order.submitting"
            @click="pay(TOKEN_DECLINE)"
          >
            {{ t('checkout.payDecline') }}
          </button>
        </div>
      </section>

      <section
        v-if="method === 'CASH'"
        class="space-y-3 rounded-2xl border-2 border-divider bg-surface p-4"
      >
        <p class="font-semibold">{{ t('checkout.cashHint') }}</p>
        <button
          type="button"
          class="min-h-14 rounded-xl bg-primary px-6 font-bold text-on-primary disabled:opacity-50"
          :disabled="!serviceType || order.submitting"
          data-testid="pay-cash"
          @click="pay()"
        >
          {{ t('checkout.placeOrder') }}
        </button>
      </section>
    </template>

    <router-link
      to="/review"
      class="inline-flex min-h-14 items-center rounded-xl border-2 border-border-strong bg-surface px-5 font-bold"
    >
      {{ t('checkout.back') }}
    </router-link>
  </main>
</template>
