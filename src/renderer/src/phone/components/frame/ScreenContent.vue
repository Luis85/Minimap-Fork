<script setup lang="ts">
/** Der rollende Inhalt einer Ansicht, das Einzige, was in ihr rollt. */
import { useTemplateRef } from 'vue'
import { useCrossFade } from '../../composables/use-cross-fade'
import { useKeptScroll } from '../../composables/use-kept-scroll'
import { useSteadyScroll } from '../../composables/use-steady-scroll'

const props = defineProps<{
  /** Ein Gespräch oder Formular: Breit bleibt es lesbar schmal, an derselben Kante wie das Eingabefeld. */
  chat?: boolean
  /** Ändert es sich, kommt etwas nach: Die Leseposition bleibt. */
  steady?: unknown
  /** Ändert es sich, blendet der neue Inhalt über den alten. */
  fresh?: unknown
}>()
defineSlots<{ default(): unknown }>()
const box = useTemplateRef('box')
const note = useKeptScroll(box, () => props.chat)
useSteadyScroll(
  () => box.value ?? undefined,
  () => props.steady
)
useCrossFade(
  () => box.value ?? undefined,
  () => props.fresh
)
</script>

<template>
  <div ref="box" class="scroll" :class="{ chat, steady }" @scroll.passive="note"><slot /></div>
</template>

<style scoped>
.scroll {
  flex: 1;
  min-height: 0;
  padding: 0 16px max(24px, var(--bottom-inset));
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* `useSteadyScroll` hält die Stelle, auch in Safari; der Browser soll nicht noch einmal nachrücken. */
.scroll.steady {
  overflow-anchor: none;
}

.scroll.chat {
  padding-inline: var(--reading-inset, 16px);
}

/* Unter der Titelleiste blendet der Inhalt aus, statt an einer Linie zu enden. */
.scroll::before {
  position: sticky;
  top: 0;
  z-index: 1;
  display: block;
  flex: none;
  height: 12px;
  margin: 0 -16px;
  background: linear-gradient(var(--base), transparent);
  content: '';
  pointer-events: none;
}

/* Die erste Überschrift hat ihren Abstand schon vom Kopf. */
.scroll > :deep(:first-child > h2) {
  margin-top: 4px;
}
</style>
