import { ref } from 'vue'
import { defineStore } from 'pinia'
import { OrderError, placeOrder } from '../api/client'
import type { Order, OrderItemRequest, PaymentMethod, ServiceType } from '../api/types'
import { useCartStore } from './cart'

export type CheckoutError = 'payment_declined' | 'invalid' | 'network' | null

export const useOrderStore = defineStore('order', () => {
  const cart = useCartStore()
  const lastOrder = ref<Order | null>(null)
  const submitting = ref(false)
  const error = ref<CheckoutError>(null)

  /** Sends the cart to the server. The server calculates all prices and scores again. */
  async function submit(
    serviceType: ServiceType,
    paymentMethod: PaymentMethod,
    paymentToken?: string,
  ): Promise<boolean> {
    if (submitting.value || cart.count === 0) return false
    submitting.value = true
    error.value = null
    try {
      const items: OrderItemRequest[] = cart.lines.map((line) =>
        line.kind === 'drink'
          ? { type: 'drink', productId: line.productId ?? undefined }
          : {
              type: 'doener',
              productId: line.productId ?? undefined,
              ingredientIds: line.ingredientIds,
            },
      )
      lastOrder.value = await placeOrder({ serviceType, paymentMethod, paymentToken, items })
      cart.clear()
      return true
    } catch (e) {
      error.value = e instanceof OrderError ? e.kind : 'network'
      return false
    } finally {
      submitting.value = false
    }
  }

  function reset(): void {
    lastOrder.value = null
    error.value = null
    cart.clear()
  }

  return { lastOrder, submitting, error, submit, reset }
})
