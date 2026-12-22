<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAccessibilityStore } from './stores/accessibility'
import CartButton from './components/CartButton.vue'
import KioskHeader from './components/KioskHeader.vue'
import KioskFooter from './components/KioskFooter.vue'
import IdleDialog from './components/IdleDialog.vue'

const route = useRoute()
const a11y = useAccessibilityStore()
const isKiosk = computed(() => route.meta.area === 'kiosk')
const isKitchen = computed(() => route.meta.area === 'kitchen')
</script>

<template>
  <!-- The kitchen board uses the dark kitchen tokens -->
  <div v-if="isKitchen" class="kitchen-theme min-h-screen bg-kitchen-bg text-bg">
    <RouterView />
  </div>
  <div v-else-if="isKiosk" class="mx-auto flex min-h-screen max-w-3xl flex-col">
    <!-- The header sits on top, in lower mode right above the footer so it stays within reach -->
    <KioskHeader :class="a11y.lowMode ? 'order-2' : 'order-first'" />
    <!-- Tiefer-Modus pushes the content into the lower half so it is reachable from a wheelchair -->
    <div class="order-1 flex flex-1 flex-col" :class="{ 'justify-end pt-[40vh]': a11y.lowMode }">
      <RouterView />
    </div>
    <KioskFooter class="order-3" />
    <CartButton class="order-4" />
    <IdleDialog />
  </div>
  <RouterView v-else />
</template>
