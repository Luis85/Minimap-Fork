<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import { useViewStore } from '../../../stores/view'
import { exampleValue, readRows } from '../../../workflows/forms'
import type { WorkflowDefinition } from '../../../../../shared/workflows/model'
import type { EngineValues } from '../../../../../shared/workflows/engine'
import WorkflowOutgoing from '../WorkflowOutgoing.vue'
import ModalDialog from '../../ui/ModalDialog.vue'

const props = defineProps<{ definition: WorkflowDefinition }>()
const emit = defineEmits<{ close: [] }>()
const store = useWorkflowRunsStore()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor)
const checked = ref<string[]>([])
const raw = ref<Record<string, string>>({})
const secrets = ref<Record<string, string>>({})
const saved = ref<string[]>([])
const fields = computed(() =>
  (readRows(props.definition.settings?.['startFields']) ?? []).filter(
    (f) => !f['secret'] && !f['sensitive'] && !f['secretRef']
  )
)
const permissionList = computed(() => store.plan?.permissions ?? [])
const missing = computed(() => permissionList.value.some((p) => !checked.value.includes(p.key)))
function title(id: string) {
  return props.definition.nodes.find((n) => n.id === id)?.name || id
}
async function remember(name: string) {
  const value = secrets.value[name]
  if (!value) return
  if (await store.saveSecret(name, value)) {
    delete secrets.value[name]
    saved.value.push(name)
  }
}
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
      <p v-if="permissionList.length" class="hint">{{ l.noGrant }}</p>
      <div v-for="p in permissionList" :key="p.key" class="grant">
        <label class="check-toggle"
          ><input v-model="checked" type="checkbox" :value="p.key" /><strong
            >{{ l.rights[p.right] }} · {{ p.target }}</strong
          ></label
        >
        <div class="hint">{{ t.workflows.canvas.fields.choices[p.level] }} · {{ p.nodeIds.map(title).join(', ') }}</div>
        <WorkflowOutgoing v-if="p.right === 'http'" :node="definition.nodes.find((n) => n.id === p.nodeIds[0])" />
        <template v-if="p.right === 'secret'">
          <label class="field"
            ><span>{{ l.secretHint }}</span
            ><input type="password" autocomplete="new-password" v-model="secrets[p.target]"
          /></label>
          <button type="button" class="button" :disabled="store.busy || !secrets[p.target]" @click="remember(p.target)">
            {{ l.secrets }}
          </button>
          <span v-if="saved.includes(p.target)" role="status">{{ l.stored }}</span>
        </template>
      </div>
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
.grant,
footer {
  display: flex;
  gap: 12px;
  padding: 14px;
  min-width: 0;
}
.body,
.grant {
  flex-direction: column;
  overflow-wrap: anywhere;
}
.body {
  overflow: auto;
}
.grant {
  padding: 10px 0;
  border-top: 1px solid var(--line);
  gap: 6px;
}
footer {
  justify-content: flex-end;
  border-top: 1px solid var(--line);
}
</style>
