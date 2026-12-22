<script setup lang="ts">
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

defineProps<{ name: string; imagePath: string | null }>()
const emit = defineEmits<{ upload: [file: File]; remove: [] }>()

const { t } = useI18n()
const inputId = useId()

function picked(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // reset so that choosing the same file again still fires a change
  input.value = ''
  if (file) emit('upload', file)
}
</script>

<template>
  <div class="flex items-center gap-2">
    <img
      v-if="imagePath"
      :src="imagePath"
      alt=""
      class="size-14 shrink-0 rounded-lg border-2 border-divider object-cover"
      data-testid="image-preview"
    />
    <span
      v-else
      class="flex size-14 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-divider text-xs text-text-muted"
    >
      {{ t('admin.image.none') }}
    </span>
    <input
      :id="inputId"
      type="file"
      accept="image/png,image/jpeg,image/webp"
      class="peer sr-only"
      data-testid="image-input"
      @change="picked"
    />
    <label
      :for="inputId"
      class="flex min-h-14 cursor-pointer items-center rounded-xl border-2 border-border-strong bg-surface px-3 text-sm font-semibold peer-focus-visible:outline-4 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
    >
      {{ imagePath ? t('admin.image.replace') : t('admin.image.choose')
      }}<span class="sr-only">: {{ name }}</span>
    </label>
    <button
      v-if="imagePath"
      type="button"
      class="min-h-14 rounded-xl border-2 border-border-strong bg-surface px-3 text-sm font-semibold"
      data-testid="image-remove"
      @click="emit('remove')"
    >
      {{ t('admin.image.remove') }}<span class="sr-only">: {{ name }}</span>
    </button>
  </div>
</template>
