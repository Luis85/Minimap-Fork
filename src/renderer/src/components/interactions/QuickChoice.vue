<script setup lang="ts">
/**
 * Der Baustein `choice` im App-Rahmen (agent-driven-interactions/11, Q89): eine Einzelentscheidung als Gruppe
 * nativer Optionsfelder. Pfeiltasten und Ziffern wählen eine sichtbare Option. Die Wahl ist nur die lokale
 * Auswahl im Hauptprozess (`select`); sie sendet nie und führt nirgends hin. Gesendet wird über die Aktionen des
 * Rahmens, wie bei einer Custom-Seite. Die Empfehlung steht als Wort an ihrer Option und ist keine Vorauswahl.
 * Die Auswahl liegt nicht in der Komponente: Ein Wechsel von Sprache, Theme oder Breite verliert sie nicht.
 */
import { computed, useId } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useMessages } from '../../composables/use-i18n'
import { optionOfDigit } from '../../interactions/block-keys'
import { useInteractionsStore } from '../../stores/interactions'

/** `locked`: Eine Aktion läuft oder ein anderes Fenster zeigt die Frage. */
const props = defineProps<{ item: FrameItem; locked?: boolean }>()

const t = useMessages()
const store = useInteractionsStore()
const disabled = computed(() => props.locked || props.item.state !== 'pending')
const picked = computed({
  get: () => props.item.draft,
  set: (optionId) => optionId && !disabled.value && void store.select(props.item, optionId)
})
/** Eigener Gruppenname je Baustein: Karte im Chat und Übersicht können dieselbe Frage zugleich zeigen. */
const group = useId()
const name = computed(() => t.value.interactions.questionName(props.item.title, props.item.question.text))

function digit(event: KeyboardEvent): void {
  const option = optionOfDigit(event, props.item.question.options)
  if (!option || disabled.value) return
  event.preventDefault()
  picked.value = option.id
  const group = event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined
  group?.querySelector<HTMLInputElement>(`input[value="${CSS.escape(option.id)}"]`)?.focus()
}
</script>

<template>
  <fieldset class="quick-choice" :disabled="disabled" data-test="block-choice" @keydown="digit">
    <legend class="visually-hidden">{{ name }}</legend>
    <label
      v-for="(option, index) in item.question.options"
      :key="option.id"
      class="option"
      :class="{ chosen: option.id === item.draft }"
    >
      <input v-model="picked" type="radio" :name="group" :value="option.id" />
      <span class="digit" aria-hidden="true">{{ index < 9 ? index + 1 : '' }}</span>
      <span class="text">
        <span class="label" dir="auto">{{ option.label }}</span>
        <span v-if="option.id === item.recommendedId" class="recommended">{{ t.interactions.recommended }}</span>
        <span v-if="option.description" class="description" dir="auto">{{ option.description }}</span>
      </span>
    </label>
  </fieldset>
</template>

<style scoped>
.quick-choice {
  display: grid;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.option {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  cursor: pointer;
}

.option:hover {
  border-color: var(--line-hover);
}

.option.chosen {
  border-color: var(--line-accent);
  background: var(--selected);
}

.quick-choice:disabled .option {
  cursor: default;
}

.option input {
  margin: 2px 0 0;
}

.digit {
  min-width: 1ch;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.text {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.recommended {
  color: var(--muted);
  font-size: var(--text-s);
}

.description {
  flex-basis: 100%;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
