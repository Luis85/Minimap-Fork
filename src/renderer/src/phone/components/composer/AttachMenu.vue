<script setup lang="ts">
/**
 * Das Menü am Plus des Eingabefelds (remote-control/243). Es liegt über allem, auch über der Tastatur, und schließt mit
 * einem Tipp daneben, Esc, „Zurück“ und der Wahl. Der Fokus bleibt im Text, sonst ginge die Tastatur zu; nur wer das Plus mit
 * der Tastatur drückt, landet auf dem ersten Eintrag. Geht ein Weg nicht, steht sein Grund da.
 */
import { onMounted, useTemplateRef } from 'vue'
import { ClipboardPaste, Eye, Paperclip, Search } from '@lucide/vue'
import { useDomEvent } from '../../../composables/use-dom-event'
import { useRemoteText } from '../../composables/use-remote-text'
import { offerWayBack } from '../../composables/use-way-back'

const props = defineProps<{
  /** Der Knopf, an dem es steht. */
  anchor: HTMLElement
  /** Mit der Tastatur geöffnet: Der Fokus kommt mit. */
  focuses: boolean
  /** Der Browser gibt die Zwischenablage her. */
  pastes: boolean
  /** Ein weiterer Anhang geht. */
  picks: boolean
  /** Einträge aus Minimap lassen sich suchen. */
  finds: boolean
  /** Was gerade zu sehen ist, lässt sich mitgeben. */
  sees: boolean
  /** Warum etwas nicht geht. */
  reason?: string | undefined
}>()
const emit = defineEmits<{ paste: []; pick: []; find: []; see: []; close: [] }>()
const t = useRemoteText()
const layer = useTemplateRef('layer')
const { left, top } = props.anchor.getBoundingClientRect()
const spot = { left: `${left}px`, bottom: `calc(100% - ${top - 4}px)` }

function step(by: number): void {
  const items = [...(layer.value?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
  const at = items.findIndex((item) => item === document.activeElement)
  items.at((at + by) % items.length)?.focus()
}
offerWayBack(() => emit('close'), true)
// Dreht jemand das Handy, steht das Plus woanders.
useDomEvent('window', 'resize', () => emit('close'))
onMounted(() => {
  layer.value?.showPopover?.()
  if (props.focuses) step(1)
})
</script>

<template>
  <div ref="layer" popover="manual" class="layer" @click.self="$emit('close')">
    <div
      class="menu"
      role="menu"
      :aria-label="t.images.add"
      :style="spot"
      @keydown.down.prevent="step(1)"
      @keydown.up.prevent="step(-1)"
      @keydown.tab.prevent="$emit('close')"
    >
      <button v-if="pastes" type="button" role="menuitem" @click="$emit('paste')">
        <ClipboardPaste aria-hidden="true" />{{ t.images.paste }}
      </button>
      <button type="button" role="menuitem" :disabled="!picks" @click="$emit('pick')">
        <Paperclip aria-hidden="true" />{{ t.images.pick }}
      </button>
      <button v-if="finds" type="button" role="menuitem" @click="$emit('find')">
        <Search aria-hidden="true" />{{ t.mentions.pick }}
      </button>
      <button v-if="finds" type="button" role="menuitem" :disabled="!sees" @click="$emit('see')">
        <Eye aria-hidden="true" />{{ t.mentions.view.pick }}
      </button>
      <p v-if="reason">{{ reason }}</p>
    </div>
  </div>
</template>

<style scoped>
/* Durchsichtig über der ganzen Seite: Ein Tipp daneben schließt nur und trifft nichts darunter. */
.layer {
  position: fixed;
  inset: 0;
  z-index: 10;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  overflow: clip;
  color: inherit;
  background: none;
  border: 0;
}

.menu {
  position: absolute;
  box-sizing: border-box;
  min-width: 208px;
  max-width: calc(100% - 32px);
  padding: 4px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 14px;
}

button {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
  min-height: 48px;
  padding: 0 12px;
  color: var(--text);
  font: inherit;
  font-size: 15px;
  text-align: left;
  background: none;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

button:disabled {
  color: var(--muted);
  cursor: default;
}

svg {
  flex: none;
  width: 20px;
  height: 20px;
}

p {
  margin: 0;
  padding: 4px 12px 10px;
  color: var(--amber);
  font-size: var(--text-m);
  font-weight: 600;
}
</style>
