<script setup lang="ts">
import { computed, useId } from 'vue'
import { eventTexts, type FilterRow } from '../../../workflows/event-names'

// Ein Feld des Filters: bekannte Werte als Auswahl, sonst Text, mit Vorschlägen, wo das Projekt welche kennt.
const props = defineProps<{ row: FilterRow }>()
defineEmits<{ change: [value: string] }>()
const id = useId()
const texts = computed(eventTexts)
const list = computed(() => (props.row.options.length ? id : undefined))
</script>
<template>
  <label class="field"
    ><span class="caption">{{ row.label }}</span>
    <select
      v-if="row.kind === 'select'"
      :value="row.value"
      :data-where="row.name"
      @change="$emit('change', ($event.target as HTMLSelectElement).value)"
    >
      <option value="">{{ texts.any }}</option>
      <option v-for="option in row.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
    <input
      v-else
      :value="row.value"
      :data-where="row.name"
      :list="list"
      @change="$emit('change', ($event.target as HTMLInputElement).value)"
    />
    <datalist v-if="row.kind === 'text' && list" :id="list">
      <option v-for="option in row.options" :key="option.value" :value="option.value" />
    </datalist>
  </label>
</template>
