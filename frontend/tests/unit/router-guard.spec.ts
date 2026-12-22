import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { router } from '../../src/router'
import { useAuthStore } from '../../src/stores/auth'

async function visit(path: string): Promise<string> {
  await router.push(path)
  await router.isReady()
  return router.currentRoute.value.path
}

describe('router guard', () => {
  beforeEach(async () => {
    sessionStorage.clear()
    setActivePinia(createPinia())
    await router.push('/')
  })

  it('keeps guests out of the kitchen and the admin area', async () => {
    expect(await visit('/kitchen')).toBe('/kitchen/login')
    expect(await visit('/admin')).toBe('/kitchen/login')
  })

  it('lets the public pages open without a login', async () => {
    for (const path of ['/', '/menu', '/review', '/display', '/kitchen/login']) {
      expect(await visit(path)).toBe(path)
    }
  })

  it('sends kitchen staff away from the admin area but lets them into the kitchen', async () => {
    const auth = useAuthStore()
    auth.token = 'kitchen-token'
    auth.roles = ['ROLE_KITCHEN']

    expect(await visit('/kitchen')).toBe('/kitchen')
    expect(await visit('/admin')).toBe('/kitchen')
  })

  it('lets an admin into the admin area', async () => {
    const auth = useAuthStore()
    auth.token = 'admin-token'
    auth.roles = ['ROLE_ADMIN', 'ROLE_KITCHEN']

    expect(await visit('/admin')).toBe('/admin')
  })

  it('locks the areas again after a logout', async () => {
    const auth = useAuthStore()
    auth.token = 'admin-token'
    auth.roles = ['ROLE_ADMIN']
    expect(await visit('/admin')).toBe('/admin')

    auth.logout()
    // the views send the user away on logout, so the next visit is a new navigation
    await visit('/')
    expect(await visit('/admin')).toBe('/kitchen/login')
  })
})
