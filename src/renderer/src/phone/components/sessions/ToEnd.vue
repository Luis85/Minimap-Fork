<script setup lang="ts">
/** Schwebt über dem Verlauf, solange man weiter oben liest, und führt zu dem, was unten steht. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowDown } from '@lucide/vue'

defineProps<{
  /** Unten wartet eine Anfrage. */
  waits: boolean
  word: string
}>()
</script>

<template>
  <UButton
    class="absolute right-4 bottom-3 bg-default"
    :class="{ 'text-warning': waits }"
    data-slot="to-end"
    color="neutral"
    variant="outline"
    :icon="ArrowDown"
    >{{ word }}</UButton
  >
</template>
