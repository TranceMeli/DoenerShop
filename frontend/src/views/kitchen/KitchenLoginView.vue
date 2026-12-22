<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { AuthError } from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const error = ref<'invalid' | 'failed' | null>(null)
const busy = ref(false)

async function submit(): Promise<void> {
  busy.value = true
  error.value = null
  try {
    await auth.login(email.value, password.value)
    await router.push('/kitchen')
  } catch (e) {
    error.value = e instanceof AuthError ? 'invalid' : 'failed'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
    <h1 class="font-heading text-4xl font-bold">{{ t('login.title') }}</h1>
    <form class="space-y-4" @submit.prevent="submit">
      <label class="block space-y-1 font-semibold">
        {{ t('login.email') }}
        <input
          v-model="email"
          type="email"
          autocomplete="username"
          required
          class="min-h-14 w-full rounded-xl border-2 border-border-strong bg-bg px-4 text-lg"
        />
      </label>
      <label class="block space-y-1 font-semibold">
        {{ t('login.password') }}
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
          class="min-h-14 w-full rounded-xl border-2 border-border-strong bg-bg px-4 text-lg"
        />
      </label>
      <p v-if="error" role="alert" class="rounded-xl border-2 border-primary p-3 font-semibold">
        {{ t(`login.error.${error}`) }}
      </p>
      <button
        type="submit"
        class="min-h-14 w-full rounded-xl bg-primary px-6 font-bold text-on-primary disabled:opacity-50"
        :disabled="busy"
      >
        {{ t('login.submit') }}
      </button>
    </form>
  </main>
</template>
