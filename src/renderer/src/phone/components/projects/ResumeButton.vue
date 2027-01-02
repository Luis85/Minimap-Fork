<script setup lang="ts">
/** „Weiter, wo du warst“ über den Projekten: die letzte Stelle mit Titel und Projekt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { History } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ title: string; project: string; disabled: boolean }>()
defineEmits<{ resume: [] }>()
const t = useRemoteText()
</script>

<template>
  <UButton
    class="mt-3 justify-start rounded-3xl py-2 text-left"
    block
    variant="soft"
    :icon="History"
    :disabled="disabled"
    @click="$emit('resume')"
  >
    <span class="min-w-0 flex-1">
      <span class="block text-sm font-normal">{{ t.projects.resume }}</span>
      <span class="line-clamp-2 wrap-anywhere">{{ title }}</span>
      <span class="block truncate text-sm font-normal">{{ project }}</span>
    </span>
  </UButton>
</template>
