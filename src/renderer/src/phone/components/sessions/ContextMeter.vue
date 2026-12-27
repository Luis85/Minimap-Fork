<script setup lang="ts">
/**
 * Der belegte Kontext im Kopf eines Chats: ein Kreis, der sich füllt, und die Zahl daneben (remote-control/60).
 * Er öffnet „Mehr zum Chat“ (221).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { RemoteContext } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import { useRemoteText } from '../../composables/use-remote-text'
import { contextWords } from '../../sessions/context-words'

const props = defineProps<{
  /** Fehlt, solange ihn niemand misst. */
  context: RemoteContext | undefined
  /** Bei diesem Chat misst ihn der Rechner, sobald er geantwortet hat. */
  measured: boolean
  /** Nur der Kreis, wo der Kopf den Platz braucht. */
  short?: boolean
  open: boolean
}>()
defineEmits<{ show: [] }>()
const t = useRemoteText()
const messages = useMessages()
const words = computed(
  () =>
    props.context &&
    contextWords(props.context, { about: t.value.about, states: messages.value.nativeOptions.measure.states })
)
const label = computed(() => {
  const usage = words.value && `${messages.value.nativeOptions.usage} ${words.value.spoken}`
  return [t.value.about.title, usage, ...(words.value?.notes ?? [])].filter(Boolean).join(', ')
})
const button = useTemplateRef<{ $el: HTMLElement }>('button')
// Das Blatt ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
watch(
  () => props.open,
  async (open) => {
    await nextTick()
    if (!open) button.value?.$el.focus({ preventScroll: true })
  }
)
</script>

<template>
  <UButton
    ref="button"
    data-slot="meter"
    color="neutral"
    variant="ghost"
    class="meter"
    :class="{ filling: context?.level === 2, full: context?.level === 3, old: !context?.current }"
    :aria-label="label"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="$emit('show')"
  >
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <!-- Gestrichelt: noch nichts gemessen; das unterscheidet ihn von 0 %. -->
      <circle cx="8" cy="8" r="6.5" opacity="0.3" :stroke-dasharray="context ? undefined : '2.1 2'" />
      <circle
        v-if="context"
        cx="8"
        cy="8"
        r="6.5"
        pathLength="100"
        :stroke-dasharray="Math.min(100, 100 * context.fraction) + ' 100'"
        transform="rotate(-90 8 8)"
      />
      <!-- Die Stufe auch ohne Farbe: ein Punkt, wenn es eng wird, ein Ausrufezeichen kurz vor dem Ende. -->
      <circle v-if="context?.level === 2" cx="8" cy="8" r="1" />
      <path v-if="context?.level === 3" d="M8 4.8v3.4M8 11v.1" stroke-linecap="round" />
    </svg>
    <span v-if="measured && !short">{{ words?.short ?? '–' }}</span>
  </UButton>
</template>

<style scoped>
.meter {
  gap: 6px;
  min-width: 44px;
  padding-inline: 10px;
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
  /* Sonst nähme der Browser einen Tipp, bei dem der Finger etwas rutscht, für Rollen. */
  touch-action: none;
}

.old {
  color: var(--muted);
}

/* Zuletzt bekannt: auch ohne Farbe dünner als ein aktueller Wert. */
.old circle {
  stroke-width: 1;
}

.filling svg {
  color: var(--amber);
}

.full svg {
  color: var(--red);
}

/* Fester Platz: Der Titel daneben bricht nicht neu um, wenn die Zahl kommt oder wächst. */
span {
  min-width: 6ch;
  text-align: center;
}

/* Auf dem schmalsten Handy gehört der Platz dem Namen; der Kreis bleibt. */
@media (width < 360px) {
  span {
    display: none;
  }
}
</style>
