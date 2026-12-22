import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../../src/stores/auth'

function answerLogin(status: number, body: unknown = {}): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) }),
  )
}

describe('auth store', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => vi.unstubAllGlobals())

  it('is logged out by default', () => {
    const auth = useAuthStore()
    expect(auth.loggedIn).toBe(false)
    expect(auth.isAdmin).toBe(false)
  })

  it('keeps token and roles in the session after a login', async () => {
    answerLogin(200, { token: 't0ken', roles: ['ROLE_KITCHEN'] })
    const auth = useAuthStore()
    await auth.login('kitchen@example.test', 'x')

    expect(auth.loggedIn).toBe(true)
    expect(auth.isAdmin).toBe(false)
    expect(sessionStorage.getItem('doenercrime.token')).toBe('t0ken')
  })

  it('knows an admin', async () => {
    answerLogin(200, { token: 't', roles: ['ROLE_ADMIN', 'ROLE_KITCHEN'] })
    const auth = useAuthStore()
    await auth.login('admin@example.test', 'x')
    expect(auth.isAdmin).toBe(true)
  })

  it('stays logged out after a wrong password', async () => {
    answerLogin(401)
    const auth = useAuthStore()
    await expect(auth.login('a@example.test', 'wrong')).rejects.toThrow()
    expect(auth.loggedIn).toBe(false)
    expect(sessionStorage.getItem('doenercrime.token')).toBeNull()
  })

  it('stays logged out when the server is too busy or broken', async () => {
    for (const status of [429, 500]) {
      answerLogin(status)
      const auth = useAuthStore()
      await expect(auth.login('a@example.test', 'x')).rejects.toThrow()
      expect(auth.loggedIn).toBe(false)
    }
  })

  it('forgets everything on logout', async () => {
    answerLogin(200, { token: 't', roles: ['ROLE_ADMIN'] })
    const auth = useAuthStore()
    await auth.login('admin@example.test', 'x')
    auth.logout()

    expect(auth.loggedIn).toBe(false)
    expect(auth.isAdmin).toBe(false)
    expect(sessionStorage.getItem('doenercrime.token')).toBeNull()
    expect(sessionStorage.getItem('doenercrime.roles')).toBeNull()
  })

  it('restores a login from the session', () => {
    sessionStorage.setItem('doenercrime.token', 'kept')
    sessionStorage.setItem('doenercrime.roles', JSON.stringify(['ROLE_ADMIN']))
    const auth = useAuthStore()
    expect(auth.loggedIn).toBe(true)
    expect(auth.isAdmin).toBe(true)
  })

  it('survives broken or manipulated role data in the session', () => {
    for (const broken of ['{nope', '"ROLE_ADMIN"', '{"a":1}', '[1,null,{}]']) {
      sessionStorage.setItem('doenercrime.roles', broken)
      setActivePinia(createPinia())
      expect(useAuthStore().isAdmin).toBe(false)
    }
  })
})
