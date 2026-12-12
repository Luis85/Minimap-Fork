<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import { useViewStore } from '../../../stores/view'
import { exampleValue, readRows } from '../../../workflows/forms'
import type { WorkflowDefinition } from '../../../../../shared/workflows/model'
import type { EngineValues } from '../../../../../shared/workflows/engine'
import RunPermissions from './RunPermissions.vue'
import ModalDialog from '../../ui/ModalDialog.vue'

const props = defineProps<{ definition: WorkflowDefinition }>()
const emit = defineEmits<{ close: [] }>()
const store = useWorkflowRunsStore()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor)
const checked = ref<string[]>([])
const raw = ref<Record<string, string>>({})
const fields = computed(() =>
  (readRows(props.definition.settings?.['startFields']) ?? []).filter(
    (f) => !f['secret'] && !f['sensitive'] && !f['secretRef']
  )
)
const permissionList = computed(() => store.plan?.permissions ?? [])
const missing = computed(() => permissionList.value.some((p) => !checked.value.includes(p.key)))
async function start() {
  if (!store.plan || missing.value) return
  const values: EngineValues = {}
  for (const row of fields.value) {
    const text = raw.value[row.name]
    if (text === undefined || !text.trim()) continue
    const parsed = exampleValue(row.type, text)
    if (parsed === undefined) {
      store.problem = 'inputs'
      return
    }
    values['start.' + row.name] = parsed
  }
  const id = await store.change({ plan: store.plan, keys: [...checked.value], values })
  if (id) {
    emit('close')
    await view.navigate({ type: 'workflows', run: id })
  }
}
onMounted(() => {
  if (props.definition.version) void store.preview(props.definition.id, props.definition.version)
})
</script>
<template>
  <ModalDialog
    class="modal-dialog form-dialog run-start"
    aria-labelledby="run-title"
    :busy="store.busy"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading"><h1 id="run-title">{{ l.start }}</h1></header>
    <div class="body">
      <strong>{{ definition.name }} · {{ l.source }} {{ definition.version }}</strong>
      <label v-for="field in fields" :key="field.name" class="field"
        ><span class="caption">{{ field.name }}{{ field.required ? ' *' : '' }}</span>
        <select v-if="field.type === 'boolean'" v-model="raw[field.name]">
          <option value="">{{ field['default'] ?? t.workflows.canvas.none }}</option>
          <option v-for="value in ['true', 'false']" :key="value" :value="value">{{ value }}</option>
        </select>
        <input
          v-else
          v-model="raw[field.name]"
          :placeholder="String(field['default'] ?? '')"
          :type="field.type === 'number' ? 'number' : 'text'"
        />
      </label>
      <RunPermissions v-model="checked" :definition="definition" />
      <p v-if="store.problem" role="alert">{{ l.errors[store.problem] }}</p>
    </div>
    <footer>
      <button class="button" type="button" :disabled="store.busy" @click="emit('close')">{{ l.close }}</button
      ><button type="button" class="button primary" :disabled="!store.plan || store.busy || missing" @click="start">
        {{ l.approve }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.run-start {
  width: min(560px, calc(100vw - 32px));
}
.run-start[open] {
  display: flex;
  flex-direction: column;
}
.body,
footer {
  display: flex;
  gap: 12px;
  padding: 14px;
  min-width: 0;
}
.body {
  flex-direction: column;
  overflow-wrap: anywhere;
}
.body {
  overflow: auto;
}
footer {
  justify-content: flex-end;
  border-top: 1px solid var(--line);
}
</style>
