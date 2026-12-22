<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { RotateCcw } from 'lucide-vue-next'
import { useOrderStore } from '../../stores/order'
import { useFormat } from '../../composables/useFormat'
import { usePolling } from '../../composables/usePolling'
import { fetchDisplay } from '../../api/client'
import { nextProgress, type Progress } from '../../lib/orderProgress'
import ScoreCard from '../../components/ScoreCard.vue'
import OrderProgress from '../../components/OrderProgress.vue'

const { t } = useI18n()
const router = useRouter()
const order = useOrderStore()
const { money } = useFormat()

/** The score is a surprise at the end, the server calculated it per item */
const totalScore = computed(() =>
  (order.lastOrder?.items ?? []).reduce((sum, item) => sum + item.crimeScore, 0),
)

const progress = ref<Progress>('preparing')

// the status follows the public pickup display, if it cannot be reached the last state stays
usePolling(async () => {
  const number = order.lastOrder?.pickupNumber
  if (!number) return
  try {
    progress.value = nextProgress(progress.value, number, await fetchDisplay())
  } catch {
    // keep the last known state
  }
})

onMounted(() => {
  if (!order.lastOrder) void router.replace('/')
})

function newOrder(): void {
  order.reset()
  void router.push('/')
}
</script>

<template>
  <main v-if="order.lastOrder" class="flex flex-1 flex-col items-center gap-6 p-6 text-center">
    <h1 class="font-heading text-4xl font-bold">{{ t('confirmation.title') }}</h1>
    <p class="text-xl">{{ t('confirmation.yourNumber') }}</p>
    <p class="font-heading text-8xl font-bold text-primary" data-testid="pickup-number">
      {{ order.lastOrder.pickupNumber }}
    </p>
    <p class="text-2xl font-bold">{{ money(order.lastOrder.totalCents) }}</p>
    <p class="text-xl font-semibold" data-testid="payment-note">
      {{
        order.lastOrder.paymentStatus === 'PAID'
          ? t('confirmation.paid')
          : t('confirmation.payAtCounter')
      }}
    </p>
    <section
      class="w-full space-y-3 rounded-2xl border-2 border-divider bg-surface p-4 text-left"
      data-testid="bill"
    >
      <h2 class="font-heading text-xl font-bold">{{ t('confirmation.billTitle') }}</h2>
      <ul class="space-y-2">
        <li
          v-for="(item, index) in order.lastOrder.items"
          :key="index"
          class="flex flex-wrap items-center justify-between gap-2"
          data-testid="bill-line"
        >
          <span class="font-semibold">{{ item.name }}</span>
          <span>{{ money(item.priceCents) }}</span>
        </li>
      </ul>
    </section>
    <ScoreCard
      :score="totalScore"
      :lines="order.lastOrder.items.map((item) => ({ name: item.name, offenses: item.offenses }))"
    />
    <OrderProgress :state="progress" />
    <p class="text-text-muted">{{ t('confirmation.watchScreen') }}</p>
    <button
      type="button"
      class="inline-flex min-h-16 items-center gap-3 rounded-2xl bg-primary px-10 font-heading text-2xl font-bold text-on-primary"
      @click="newOrder"
    >
      <RotateCcw :size="28" aria-hidden="true" />
      {{ t('confirmation.newOrder') }}
    </button>
  </main>
</template>
