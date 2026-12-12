<script setup lang="ts">
import { shallowRef, watch, ref } from 'vue'
import type { WorkflowHistory } from '../../../../shared/workflows/edit'
import type { WorkflowDefinition } from '../../../../shared/workflows/model'
import WorkflowCanvas from './WorkflowCanvas.vue'

const props = defineProps<{ definition: WorkflowDefinition; active: boolean; editable: boolean }>()
const emit = defineEmits<{ change: [definition: WorkflowDefinition] }>()
const history = shallowRef<WorkflowHistory>({ present: props.definition, past: [], future: [] })
const selectedId = ref<string>()
watch(
  () => props.definition,
  (next) => {
    if (next !== history.value.present) history.value = { ...history.value, present: next }
  }
)
function update(next: WorkflowHistory) {
  if (!props.editable) return
  history.value = next
  emit('change', next.present)
}
</script>
<template>
  <WorkflowCanvas
    :key="history.present.id"
    :history="history"
    v-model:selected-id="selectedId"
    :editable="editable"
    :active="active"
    @update:history="update"
  />
</template>
