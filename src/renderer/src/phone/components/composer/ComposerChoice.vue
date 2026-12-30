<script setup lang="ts">
/**
 * Eine Auswahl im Eingabefeld: ein Zeichen, das die Liste des Handys öffnet. Das Auswahlfeld liegt unsichtbar darüber und
 * nennt Vorlesern Namen und Wert. Als Wort steht der Wert nur da, wenn er von der Vorgabe abweicht (remote-control/283)
 * und ganz hineinpasst (`use-fitting-words.ts`); hervorgehoben ist er immer.
 */
import { ChevronDown } from '@lucide/vue'
import { selectValue } from '../../composer/select-value'

defineProps<{
  label: string
  value: string
  /** Der gewählte Wert als Wort. */
  shown: string
  disabled?: boolean
  /** Etwas anderes als die Vorgabe. */
  differs?: boolean
  /** Außerhalb des Eingabefelds: ein Feld in voller Breite mit seinem Wert, der Pfeil am Ende. */
  field?: boolean
}>()
defineEmits<{ pick: [value: string] }>()
defineSlots<{ default?(): unknown; icon?(): unknown }>()
</script>

<template>
  <span class="choice" :class="{ differs: differs && !field, disabled, field }">
    <slot name="icon" />
    <span v-if="field || differs" class="truncate" aria-hidden="true">{{ shown }}</span>
    <ChevronDown v-if="field" class="open" aria-hidden="true" />
    <select :aria-label="label" :value="value" :disabled="disabled" @change="$emit('pick', selectValue($event))">
      <slot />
    </select>
  </span>
</template>

<style scoped>
.choice {
  position: relative;
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 44px;
  height: 44px;
  box-sizing: border-box;
  padding: 0;
  color: var(--composer-label);
  font-size: var(--text-m);
  border-radius: var(--radius-m);
}

.choice.disabled {
  opacity: 0.6;
}

.choice:has(select:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

select {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}

.choice.field {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  padding: 0 12px;
  color: var(--text);
  font-size: var(--text-base);
  background: var(--surface);
  border: 1px solid var(--field-line);
}

.field :deep(svg) {
  flex: none;
  width: 16px;
  height: 16px;
}

.field > .open {
  margin-left: auto;
}

.choice[data-tight] > .truncate {
  display: none;
}
</style>
