<script setup lang="ts">
import { computed } from 'vue'
import { filterRows, withFilter, type ProjectChoices, type Where } from '../../../workflows/event-names'
import EventFilter from './EventFilter.vue'

// Je Feld der Nutzlast ein Filter (workflows/75).
const props = defineProps<{ event: string; where: Where; project: ProjectChoices }>()
const emit = defineEmits<{ filter: [where: Where | undefined] }>()
const rows = computed(() => filterRows(props.event, props.where, props.project))
function change(field: string, value: string) {
  const next = withFilter(props.where, field, value)
  if (next !== props.where) emit('filter', next)
}
</script>
<template>
  <EventFilter v-for="row in rows" :key="row.name" :row="row" @change="change(row.name, $event)" />
</template>
