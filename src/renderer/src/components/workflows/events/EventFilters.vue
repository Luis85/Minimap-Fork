<script setup lang="ts">
import { computed, useId } from 'vue'
import { eventTexts, filterRows, withFilter, type ProjectChoices, type Where } from '../../../workflows/event-names'

// Je Feld der Nutzlast ein Filter: bekannte Werte als Auswahl, sonst Text (workflows/75).
const props = defineProps<{ event: string; where: Where; project: ProjectChoices }>()
const emit = defineEmits<{ filter: [where: Where | undefined] }>()
const id = useId()
const rows = computed(() => filterRows(props.event, props.where, props.project))
const texts = computed(eventTexts)
function change(field: string, event: Event) {
  const next = withFilter(props.where, field, (event.target as HTMLInputElement | HTMLSelectElement).value)
  if (next !== props.where) emit('filter', next)
}
</script>
<template>
  <label v-for="row in rows" :key="row.name" class="field"
    ><span class="caption">{{ row.label }}</span>
    <select v-if="row.kind === 'select'" :value="row.value" :data-where="row.name" @change="change(row.name, $event)">
      <option value="">{{ texts.any }}</option>
      <option v-for="option in row.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
    <template v-else>
      <input
        :value="row.value"
        :data-where="row.name"
        :list="row.options.length ? `${id}-${row.name}` : undefined"
        @change="change(row.name, $event)"
      />
      <datalist v-if="row.options.length" :id="`${id}-${row.name}`">
        <option v-for="option in row.options" :key="option.value" :value="option.value" />
      </datalist>
    </template>
  </label>
</template>
