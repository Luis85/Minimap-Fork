<script setup lang="ts">
/**
 * Der Zugangscode in einem einzigen Feld, das wie sechs Stellen aussieht (remote-control/435): Der Fokus wandert beim
 * Tippen nicht, darum verschiebt iOS nichts, und Einfügen geht an jeder Stelle.
 */
import { computed, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { afterInput, CODE_DIGITS } from '../../pairing/code'

const props = defineProps<{
  id: string
  busy: boolean
  invalid: boolean
  /** Kennung der Meldung darunter. */
  message: string | undefined
}>()
const code = defineModel<string>({ required: true })
const emit = defineEmits<{ insert: [text: string] }>()
const t = useRemoteText()
const field = useTemplateRef<HTMLInputElement>('field')
const missing = computed(() => CODE_DIGITS - code.value.length)
const hint = `${props.id}-missing`

function input({ target }: Event): void {
  const element = target as HTMLInputElement
  const next = afterInput(code.value, element.value)
  if (!props.busy && 'typed' in next) code.value = next.typed
  // Vue schreibt nur bei einer Änderung zurück; was nicht gilt, soll auch nicht stehen bleiben.
  element.value = code.value
  if (!props.busy && 'inserted' in next) emit('insert', next.inserted)
}
function paste({ clipboardData }: ClipboardEvent): void {
  if (!props.busy) emit('insert', clipboardData?.getData('text') ?? '')
}
/** Getippt und gelöscht wird immer am Ende: Der Strich an der nächsten Stelle zeigt, wo. */
function toEnd(): void {
  field.value?.setSelectionRange(code.value.length, code.value.length)
}
defineExpose({ focus: () => field.value?.focus() })
</script>

<template>
  <div class="field">
    <input
      :id="id"
      ref="field"
      type="text"
      inputmode="numeric"
      autocomplete="one-time-code"
      autocapitalize="off"
      spellcheck="false"
      :value="code"
      :aria-describedby="message ? `${message} ${hint}` : hint"
      :aria-invalid="invalid"
      :aria-busy="busy"
      @input="input"
      @paste.prevent="paste"
      @focus="toEnd"
      @click="toEnd"
      @keyup="toEnd"
    />
    <span
      v-for="place in CODE_DIGITS"
      :key="place"
      class="place"
      :class="{ next: place === code.length + 1, invalid }"
      aria-hidden="true"
      >{{ code[place - 1] }}</span
    >
    <span :id="hint" class="sr-only">{{ missing ? t.codeMissing(missing) : '' }}</span>
  </div>
</template>

<style scoped>
.field {
  position: relative;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 4px;
}

/* Liegt unsichtbar über allen Stellen, damit Tippen und langes Drücken überall gelten. Ab 16 px vergrößert iOS nicht. */
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  color: transparent;
  font-size: 20px;
  text-align: center;
  caret-color: transparent;
  background: none;
  border: 0;
  outline: 0;
}

input::selection {
  background: none;
}

.place {
  display: grid;
  place-items: center;
  height: 52px;
  color: var(--text);
  font-size: 20px;
  background: var(--base);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
  box-sizing: border-box;
  pointer-events: none;
}

.place.invalid {
  border-color: var(--ui-error);
}

input:focus ~ .place.next {
  border-color: var(--ui-primary);
  box-shadow: inset 0 0 0 1px var(--ui-primary);
}
</style>
