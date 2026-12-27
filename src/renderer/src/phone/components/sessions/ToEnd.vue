<script setup lang="ts">
/** Schwebt über dem Verlauf, solange man weiter oben liest, und führt zu dem, was unten steht. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowDown } from '@lucide/vue'
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { sessionStatusWord } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  /** Unten wartet eine Anfrage. */
  waits: boolean
  /** Unten steht Neues. */
  unseen: boolean
}>()
const t = useRemoteText()
const messages = useMessages()
const word = computed(() => {
  if (props.waits) return sessionStatusWord('needs-you')
  return props.unseen ? t.value.newBelow : messages.value.files.reading.toEnd
})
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
