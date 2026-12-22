import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { AuthError, changeOrderStatus, fetchKitchenOrders } from '../api/client'
import type { KitchenOrder, OrderStatus } from '../api/types'
import { useAuthStore } from './auth'

/** The status one step back, used by the undo button. */
export const PREVIOUS_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  IN_PROGRESS: 'NEW',
  READY: 'IN_PROGRESS',
  HANDED_OUT: 'READY',
}

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  NEW: 'IN_PROGRESS',
  IN_PROGRESS: 'READY',
  READY: 'HANDED_OUT',
}

export type BoardStatus = 'NEW' | 'IN_PROGRESS' | 'READY' | 'HANDED_OUT'

export const useKitchenStore = defineStore('kitchen', () => {
  const auth = useAuthStore()
  const orders = ref<KitchenOrder[]>([])
  const error = ref(false)

  const columns = computed<Record<BoardStatus, KitchenOrder[]>>(() => ({
    NEW: orders.value.filter((o) => o.status === 'NEW'),
    IN_PROGRESS: orders.value.filter((o) => o.status === 'IN_PROGRESS'),
    READY: orders.value.filter((o) => o.status === 'READY'),
    HANDED_OUT: orders.value.filter((o) => o.status === 'HANDED_OUT'),
  }))

  async function guarded(action: (token: string) => Promise<void>): Promise<void> {
    if (!auth.token) return
    try {
      await action(auth.token)
      error.value = false
    } catch (e) {
      if (e instanceof AuthError) auth.logout()
      else error.value = true
    }
  }

  async function load(): Promise<void> {
    await guarded(async (token) => {
      orders.value = await fetchKitchenOrders(token)
    })
  }

  async function setStatus(id: number, status: OrderStatus): Promise<void> {
    await guarded(async (token) => {
      await changeOrderStatus(token, id, status)
      orders.value = await fetchKitchenOrders(token)
    })
  }

  return { orders, error, columns, load, setStatus }
})
