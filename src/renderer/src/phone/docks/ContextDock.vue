<script setup lang="ts">
/** Wie voll der Kontext ist, mit Zahlen, und beim Hauptchat der Weg, ihn zu leeren (remote-control/60). */
import { computed, onMounted, useTemplateRef } from 'vue'
import type { RemoteContext } from '../../../../shared/remote'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { fractionPercent } from '../../util/format'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{
  context: RemoteContext | undefined
  /** Ob sich dieser Chat von hier leeren lässt. */
  clears: boolean
  /** Gerade nicht, etwa solange der Agent arbeitet. */
  locked: boolean
}>()
defineEmits<{ close: []; clear: [] }>()
const t = useRemoteText()
const messages = useMessages()
const group = useTemplateRef('group')
const usage = computed(() => {
  if (!props.context) return messages.value.nativeOptions.measure.states.unknown
  const { used, limit, fraction, current } = props.context
  const number = new Intl.NumberFormat(currentLocale())
  return [
    t.value.context.used(number.format(used), number.format(limit)),
    fractionPercent(fraction),
    current ? undefined : messages.value.nativeOptions.measure.states['last-known']
  ]
    .filter(Boolean)
    .join(' · ')
})
// Der untere Rand hat gewechselt; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.focus({ preventScroll: true }))
</script>

<template>
  <div ref="group" class="dock choice" role="group" tabindex="-1" :aria-label="messages.nativeOptions.context">
    <p>{{ usage }}</p>
    <button type="button" class="button" @click="$emit('close')">{{ t.close }}</button>
    <button v-if="clears" type="button" class="button primary" :disabled="locked" @click="$emit('clear')">
      {{ messages.sidebar.mainChat.clear }}
    </button>
  </div>
</template>
