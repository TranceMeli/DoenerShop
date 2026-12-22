import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { login as apiLogin } from '../api/client'

const TOKEN_KEY = 'doenercrime.token'
const ROLES_KEY = 'doenercrime.roles'

function storedRoles(): string[] {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(ROLES_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((r): r is string => typeof r === 'string') : []
  } catch {
    return []
  }
}

/**
 * Staff login. Token and roles live in sessionStorage, so they are gone when the browser tab is
 * closed. The roles only decide what the UI shows, the server checks them on every request.
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(sessionStorage.getItem(TOKEN_KEY))
  const roles = ref<string[]>(storedRoles())
  const loggedIn = computed(() => token.value !== null)
  const isAdmin = computed(() => roles.value.includes('ROLE_ADMIN'))

  async function login(email: string, password: string): Promise<void> {
    const result = await apiLogin(email, password)
    token.value = result.token
    roles.value = result.roles
    sessionStorage.setItem(TOKEN_KEY, result.token)
    sessionStorage.setItem(ROLES_KEY, JSON.stringify(result.roles))
  }

  function logout(): void {
    token.value = null
    roles.value = []
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(ROLES_KEY)
  }

  return { token, roles, loggedIn, isAdmin, login, logout }
})
