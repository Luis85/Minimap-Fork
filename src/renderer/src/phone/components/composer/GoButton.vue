<script setup lang="ts">
/**
 * Der Knopf ganz rechts im Eingabefeld: „Senden“, im Lauf an derselben Stelle „Unterbrechen“. Lädt der Chat noch oder ist
 * etwas unterwegs, dreht sich dort das Ladezeichen.
 */
import { ArrowUp, LoaderCircle, Square } from '@lucide/vue'
import { usePressed } from '../../composables/use-asked'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  /** Hier steht gerade „Unterbrechen“. */
  stops: boolean
  /** Ohne Sendeknopf. */
  silent: boolean
  /** Der Knopf nennt sein Wort, statt nur den Pfeil zu zeigen. */
  labelled: boolean
  /** Was „Senden“ hier heißt. */
  name: string
  ready: boolean
  /** Ein Auftrag ist unterwegs. */
  locked: boolean
  /** Es lädt noch, oder ein Auftrag ist unterwegs: das Ladezeichen statt „Senden“. */
  waits: boolean
  /** „Unterbrechen“ erschien eben erst und nimmt noch nichts an. */
  fresh: boolean
}>()
const emit = defineEmits<{ interrupt: [] }>()
const t = useRemoteText()
const pressed = usePressed<'stop'>(() => props.locked)
function stop(): void {
  pressed.value = 'stop'
  emit('interrupt')
}
</script>

<template>
  <button
    v-if="stops"
    type="button"
    class="round go interrupt"
    :aria-label="t.interruptRun"
    :title="t.interruptRun"
    :disabled="locked || fresh"
    :aria-busy="pressed === 'stop' && locked"
    @click="stop"
  >
    <Square aria-hidden="true" />
  </button>
  <button
    v-else-if="!silent"
    class="round go send"
    :class="{ worded: labelled }"
    :aria-label="labelled && !waits ? undefined : name"
    :title="waits ? t.loading : labelled ? undefined : name"
    :disabled="!ready"
    :aria-busy="waits || undefined"
  >
    <LoaderCircle v-if="waits" class="motion-safe:animate-spin" aria-hidden="true" />
    <template v-else-if="labelled">{{ name }}</template>
    <ArrowUp v-else aria-hidden="true" />
  </button>
</template>

<style scoped src="./composer-buttons.css"></style>
