<script setup lang="ts">
/** Die Rückfrage vor etwas, das am Rechner sofort wirkt; sie nimmt den Platz des unteren Randes ein. */
import { onMounted, useTemplateRef } from 'vue'
import { useRemoteText } from '../composables/use-remote-text'
import { useTapGuard } from '../composables/use-tap-guard'

defineProps<{ question: string; action: string; locked: boolean }>()
defineEmits<{ confirm: []; cancel: [] }>()
const t = useRemoteText()
const guarded = useTapGuard()
const group = useTemplateRef('group')
// Der Knopf, der hierher führte, ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.focus({ preventScroll: true }))
</script>

<template>
  <div ref="group" class="dock choice" role="group" tabindex="-1" :aria-label="question">
    <p>{{ question }}</p>
    <button type="button" class="button" @click="$emit('cancel')">{{ t.cancel }}</button>
    <button type="button" class="button primary" :disabled="locked" @click="guarded(() => $emit('confirm'))">
      {{ action }}
    </button>
  </div>
</template>
