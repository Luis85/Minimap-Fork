<script setup lang="ts">
/** Ein Chat, der gerade beginnt, in der Liste der Chats (remote-control/296): seine Nachricht und der laufende Schritt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import { computed } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ text: string }>()
const t = useRemoteText()
const { progress, cancel, stopping } = usePhone().starts
const step = computed(() => {
  const words = t.value.startSteps
  return stopping.value ? words.stopping : words.steps[progress.value?.running ?? 'checking']
})
</script>

<template>
  <section data-starting class="flex min-h-14 items-center gap-1 py-2 pl-1" :aria-label="t.startSteps.label">
    <div class="min-w-0 flex-1">
      <span class="line-clamp-2 text-[15px] leading-snug font-semibold wrap-anywhere">{{ text || t.newSession }}</span>
      <span class="flex items-center gap-1.5 text-sm text-muted" role="status"
        ><i class="spinner flex-none" aria-hidden="true" />{{ step }}</span
      >
    </div>
    <UButton
      square
      :icon="X"
      color="neutral"
      variant="ghost"
      :aria-label="t.cancel"
      :disabled="stopping"
      @click="cancel"
    />
  </section>
</template>
