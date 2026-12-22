<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePolling } from '../../composables/usePolling'
import { useAuthStore } from '../../stores/auth'
import { NEXT_STATUS, PREVIOUS_STATUS, useKitchenStore } from '../../stores/kitchen'
import type { BoardStatus } from '../../stores/kitchen'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()
const kitchen = useKitchenStore()

usePolling(async () => {
  await kitchen.load()
  if (!auth.loggedIn) await router.push('/kitchen/login')
})

const columnOrder: BoardStatus[] = ['NEW', 'IN_PROGRESS', 'READY', 'HANDED_OUT']

function logout(): void {
  auth.logout()
  void router.push('/kitchen/login')
}
</script>

<template>
  <main class="min-h-screen space-y-4 p-4">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-heading text-3xl font-bold">{{ t('kitchen.title') }}</h1>
      <router-link
        v-if="auth.isAdmin"
        to="/admin"
        class="flex min-h-14 items-center rounded-xl border-2 border-kitchen-border px-5 font-semibold"
      >
        {{ t('admin.title') }}
      </router-link>
      <button
        type="button"
        class="min-h-14 rounded-xl border-2 border-kitchen-border px-5 font-semibold"
        @click="logout"
      >
        {{ t('kitchen.logout') }}
      </button>
    </header>
    <p
      v-if="kitchen.error"
      role="alert"
      class="rounded-xl border-2 border-kitchen-new p-3 font-semibold"
    >
      {{ t('kitchen.error') }}
    </p>

    <div class="grid gap-4 lg:grid-cols-4">
      <section
        v-for="status in columnOrder"
        :key="status"
        :aria-labelledby="`col-${status}`"
        class="space-y-3 rounded-2xl bg-kitchen-surface p-3"
      >
        <h2 :id="`col-${status}`" class="font-heading text-xl font-bold">
          {{ t(`kitchen.status.${status}`) }} ({{ kitchen.columns[status].length }})
        </h2>
        <ul class="space-y-3">
          <li
            v-for="order in kitchen.columns[status]"
            :key="order.id"
            class="space-y-2 rounded-xl border-2 border-kitchen-border bg-kitchen-bg p-3"
            :data-testid="`order-${order.pickupNumber}`"
          >
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-heading text-3xl font-bold whitespace-nowrap">
                {{ order.pickupNumber }}
              </p>
              <p class="text-sm text-kitchen-muted">
                {{ t(`kitchen.service.${order.serviceType}`) }}
              </p>
            </div>
            <ul class="space-y-1 text-sm">
              <li v-for="(item, index) in order.items" :key="index">
                <span class="font-semibold">{{ item.name }}</span>
                <span v-if="item.ingredients.length" class="text-kitchen-muted">
                  : {{ item.ingredients.join(', ') }}</span
                >
              </li>
            </ul>
            <p
              v-if="order.paymentStatus !== 'PAID'"
              class="text-sm font-semibold text-kitchen-progress"
            >
              {{ t('kitchen.payAtCounter') }}
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-if="NEXT_STATUS[order.status]"
                type="button"
                class="min-h-14 rounded-xl bg-kitchen-new px-4 font-bold text-kitchen-bg"
                :data-testid="`next-${order.pickupNumber}`"
                @click="kitchen.setStatus(order.id, NEXT_STATUS[order.status]!)"
              >
                {{ t(`kitchen.action.${order.status}`) }}
              </button>
              <button
                v-if="PREVIOUS_STATUS[order.status]"
                type="button"
                class="min-h-14 rounded-xl border-2 border-kitchen-border px-4 font-semibold"
                :data-testid="`undo-${order.pickupNumber}`"
                @click="kitchen.setStatus(order.id, PREVIOUS_STATUS[order.status]!)"
              >
                {{ t('kitchen.undo') }}
              </button>
              <button
                v-if="order.status !== 'HANDED_OUT'"
                type="button"
                class="min-h-14 rounded-xl border-2 border-kitchen-border px-4 font-semibold"
                @click="kitchen.setStatus(order.id, 'CANCELLED')"
              >
                {{ t('kitchen.cancel') }}
              </button>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>
