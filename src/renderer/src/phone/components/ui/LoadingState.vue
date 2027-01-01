<script setup lang="ts">
/**
 * Noch nichts da (remote-control/374): Platzhalter in der Form des Inhalts mit dem Satz, worauf die Ansicht wartet, oder
 * dass der Rechner nicht oder nicht lesbar antwortet.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import type { LoadingForm } from '../../loading-form'
import LoadingShape from './LoadingShape.vue'
import WaitingLine from './WaitingLine.vue'

defineProps<{
  /** Der Satz, etwa „Chats kommen vom Rechner“. */
  text: string
  /** Ohne steht nur der Satz da. */
  form?: LoadingForm
  failed?: boolean
}>()
defineEmits<{ retry: [] }>()
const { online } = useConnection()
const t = useRemoteText()
</script>

<template>
  <p v-if="!online" class="mt-12 text-center text-muted" role="status">{{ t.notLoaded }}</p>
  <div v-else-if="failed" class="mt-12 text-center text-muted">
    <p role="alert">{{ t.notLoaded }}</p>
    <UButton color="neutral" variant="outline" @click="$emit('retry')">{{ t.retry }}</UButton>
  </div>
  <div v-else class="waiting">
    <LoadingShape v-if="form" :form="form" />
    <WaitingLine class="min-h-11" :text="text" :late="t.waits.late" />
  </div>
</template>

<style scoped>
/* Erst nach einem Augenblick: Was gleich da ist, soll nicht aufblitzen. */
.waiting {
  animation: appear 0.2s 0.25s both;
}

@keyframes appear {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .waiting {
    animation-duration: 0.01ms;
  }
}
</style>
