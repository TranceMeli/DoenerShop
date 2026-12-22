import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { vi } from 'vitest'
import type { Component } from 'vue'
import { i18n } from '../../../src/i18n'
import { router } from '../../../src/router'

export interface Call {
  method: string
  url: string
  body: unknown
}

type Answer = { status?: number; body?: unknown }

/**
 * Replaces fetch with a table of answers keyed by "METHOD /path". Every request is recorded, an
 * unexpected one is answered with 500 so that it shows up in the view.
 */
export function fakeApi(routes: Record<string, Answer | ((body: unknown) => Answer)>): Call[] {
  const calls: Call[] = []
  vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
    calls.push({ method, url, body })
    const route = routes[`${method} ${url}`]
    const answer = typeof route === 'function' ? route(body) : (route ?? { status: 500 })
    const status = answer.status ?? 200
    return Promise.resolve({
      ok: status < 400,
      status,
      json: () => Promise.resolve(answer.body),
    })
  })
  return calls
}

/** A fresh store for every test, call it before using a store outside of a mounted view. */
export function freshPinia(): Pinia {
  sessionStorage.clear()
  const pinia = createPinia()
  setActivePinia(pinia)
  return pinia
}

export async function mountView(
  component: Component,
  pinia: Pinia,
  path = '/',
): Promise<VueWrapper> {
  i18n.global.locale.value = 'de'
  await router.push(path)
  await router.isReady()
  const wrapper = mount(component, { global: { plugins: [pinia, router, i18n] } })
  await flushPromises()
  return wrapper
}

export function button(wrapper: VueWrapper, label: string) {
  const found = wrapper.findAll('button').find((b) => b.text().includes(label))
  if (!found) throw new Error(`No button "${label}"`)
  return found
}
