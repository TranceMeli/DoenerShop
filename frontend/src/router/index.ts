import { createRouter, createWebHistory } from 'vue-router'
import StartView from '../views/kiosk/StartView.vue'
import MenuView from '../views/kiosk/MenuView.vue'
import ConfigureView from '../views/kiosk/ConfigureView.vue'
import ReviewView from '../views/kiosk/ReviewView.vue'
import CheckoutView from '../views/kiosk/CheckoutView.vue'
import ConfirmationView from '../views/kiosk/ConfirmationView.vue'
import KitchenLoginView from '../views/kitchen/KitchenLoginView.vue'
import KitchenView from '../views/kitchen/KitchenView.vue'
import AdminView from '../views/admin/AdminView.vue'
import DisplayView from '../views/display/DisplayView.vue'
import { useAuthStore } from '../stores/auth'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'start', component: StartView, meta: { area: 'kiosk' } },
    { path: '/menu', name: 'menu', component: MenuView, meta: { area: 'kiosk' } },
    { path: '/configure', name: 'configure', component: ConfigureView, meta: { area: 'kiosk' } },
    { path: '/review', name: 'review', component: ReviewView, meta: { area: 'kiosk' } },
    { path: '/checkout', name: 'checkout', component: CheckoutView, meta: { area: 'kiosk' } },
    {
      path: '/confirmation',
      name: 'confirmation',
      component: ConfirmationView,
      meta: { area: 'kiosk' },
    },
    { path: '/display', name: 'display', component: DisplayView, meta: { area: 'display' } },
    {
      path: '/kitchen/login',
      name: 'kitchen-login',
      component: KitchenLoginView,
      meta: { area: 'staff' },
    },
    {
      path: '/kitchen',
      name: 'kitchen',
      component: KitchenView,
      meta: { area: 'kitchen', requiresAuth: true },
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminView,
      meta: { area: 'staff', requiresAuth: true, requiresAdmin: true },
    },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.loggedIn) return { name: 'kitchen-login' }
  // the server checks the role again, this only keeps the wrong screen from opening
  if (to.meta.requiresAdmin && !auth.isAdmin) return { name: 'kitchen' }
  return true
})
