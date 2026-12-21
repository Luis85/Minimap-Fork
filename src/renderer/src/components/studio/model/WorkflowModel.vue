<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import type { WorkflowHistory } from '../../../../../shared/workflows/edit'
import type { WorkflowDocument, WorkflowListing } from '../../../../../shared/contract/workflows'
import { api } from '../../../app/api'
import { useMessages } from '../../../composables/use-i18n'
import { useModelWorkflowMessages } from '../../../composables/use-model-workflow-messages'
import { libraryTemplates, libraryError } from '../../../workflows/library'
import WorkflowCanvas from '../../workflows/WorkflowCanvas.vue'
import WorkflowObjects from './WorkflowObjects.vue'

const props = defineProps<{ environment?: string | undefined }>()
const messages = useMessages()
const labels = computed(() => messages.value.workflows.library)
const t = useModelWorkflowMessages()
const entries = shallowRef<WorkflowListing['items']>([])
const document = shallowRef<WorkflowDocument>()
const history = shallowRef<WorkflowHistory>()
const canvas = ref<InstanceType<typeof WorkflowCanvas>>()
const selected = ref<string>()
const file = ref('')
const busy = ref(false)
const notice = ref('')
let generation = 0

function adopt(doc?: WorkflowDocument) {
  const definition = doc?.definition ?? libraryTemplates(labels.value)[0]
  document.value = doc
  selected.value = undefined
  if (definition) history.value = { past: [], future: [], present: definition }
}

async function request(
  action: () => Promise<
    WorkflowDocument | WorkflowListing | import('../../../../../shared/contract/workflows').LibraryProblem
  >
) {
  if (!props.environment || busy.value) return
  const token = generation
  busy.value = true
  notice.value = ''
  try {
    const result = await action()
    if (token !== generation) return
    if ('reason' in result) notice.value = libraryError(result, labels.value)
    else if ('items' in result) entries.value = result.items
    else adopt(result)
  } catch {
    if (token === generation) notice.value = t.value.unavailable
  } finally {
    if (token === generation) busy.value = false
  }
}

watch(
  () => props.environment,
  () => {
    generation++
    entries.value = []
    busy.value = false
    file.value = ''
    notice.value = ''
    adopt()
    if (props.environment) void request(() => api.workflows.list())
  },
  { immediate: true }
)

function open() {
  if (file.value) void request(() => api.workflows.open({ file: file.value }))
  else adopt()
}
</script>
<template>
  <section class="workflow-model" :aria-label="t.title">
    <div v-if="environment" class="controls">
      <select v-model="file" :aria-label="t.choose" :disabled="busy">
        <option value="">{{ t.showExample }}</option>
        <option v-for="entry in entries" :key="entry.file" :value="entry.file" :disabled="entry.archived">
          {{ entry.name }} · {{ entry.version ?? t.draft }} · {{ entry.file }}
        </option>
      </select>
      <button class="button" type="button" :disabled="busy" @click="open">{{ t.open }}</button>
    </div>
    <div role="status">{{ notice }}</div>
    <template v-if="history">
      <strong>{{ history.present.name }} · {{ document ? (history.present.version ?? t.draft) : t.example }}</strong>
      <div class="diagram">
        <WorkflowCanvas
          :key="document?.file ?? ''"
          ref="canvas"
          v-model:history="history"
          v-model:selected-id="selected"
          :editable="false"
        />
      </div>
      <WorkflowObjects
        :definition="history.present"
        :selected="selected"
        :revision="document?.revision ?? ''"
        @locate="canvas?.focusElement($event)"
      />
    </template>
  </section>
</template>
<style scoped>
.workflow-model {
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
select {
  max-width: 100%;
  padding: 6px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}
.diagram {
  display: flex;
  min-width: 0;
  height: clamp(340px, 50vh, 640px);
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
[role='status']:empty {
  display: none;
}
</style>
