<script setup lang="ts">
/** Eine Wahl im Eingabefeld, nach dem Vorbild der Handyseite (`ComposerChoice.vue`): Zeichen, Wert und Pfeil; kräftiger, was von der Vorgabe abweicht. */
import { ChevronDown } from '@lucide/vue'
import type { Component } from 'vue'

defineProps<{
  label: string
  icon: Component
  value: string
  options: { value: string; name: string }[]
  /** Weicht von der Vorgabe ab. */
  differs: boolean
  /** Steht statt des Werts da, solange nichts gewählt ist. */
  empty?: string | undefined
  disabled?: boolean
}>()
const emit = defineEmits<{ pick: [value: string] }>()
const pick = (event: Event) => emit('pick', (event.target as HTMLSelectElement).value)
</script>

<template>
  <span class="wahl" :class="{ differs, disabled }" :title="label">
    <component :is="icon" :size="14" aria-hidden="true" />
    <span class="truncate" aria-hidden="true">{{ (!value && empty) || options.find((one) => one.value === value)?.name }}</span>
    <ChevronDown :size="12" aria-hidden="true" />
    <select :aria-label="label" :value="value" :disabled="disabled" @change="pick">
      <option v-for="one in options" :key="one.value" :value="one.value">{{ one.name }}</option>
    </select>
  </span>
</template>

<style scoped>
.wahl {
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  height: 28px;
  box-sizing: border-box;
  align-items: center;
  gap: 5px;
  padding: 0 7px;
  color: var(--composer-label);
  font-size: var(--text-s);
  border-radius: var(--radius-m);
}
.wahl:hover:not(.disabled) {
  background: var(--composer-control);
}
.wahl.differs {
  color: var(--text);
}
.wahl.disabled {
  opacity: 0.6;
}
.wahl:has(select:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
.wahl svg {
  flex: none;
}
select {
  position: absolute;
  inset: 0;
  width: 100%;
  min-height: 0;
  opacity: 0;
  cursor: pointer;
}
</style>
