<script setup lang="ts">
import { computed } from 'vue'
import type { WorkflowNode, WorkflowDefinition } from '../../../../../shared/workflows/model'
import { asObject } from '../../../../../shared/util/as-object'
import { setting } from '../../../workflows/forms'
import { useMessages } from '../../../composables/use-i18n'
import WorkflowOutgoing from '../WorkflowOutgoing.vue'

const props = defineProps<{ node: WorkflowNode; doc: WorkflowDefinition }>()
const emit = defineEmits<{ patch: [settings: Record<string, unknown>] }>()
const t = useMessages()
const labels = computed(() => t.value.workflows.service)
const action = computed(() => asObject(props.node.settings?.['action']))
const pull = computed(() => action.value['mode'] === 'pull')
const refs = computed(() => props.node.settings?.['secretRefs'])
const credential = computed(() => (Array.isArray(refs.value) && typeof refs.value[0] === 'string' ? refs.value[0] : ''))
const previous = computed(() =>
  props.doc.nodes
    .filter((n) => n.kind === 'service' && n.id !== props.node.id)
    .map((n) => ({ id: n.id, title: n.name || n.id }))
)
const content = computed(() => pull.value || action.value['method'] !== 'GET')
const bodyLabel = computed(() => (pull.value ? labels.value.body : labels.value.payload))
const hint = computed(() => (pull.value ? labels.value.pullHint : labels.value.requestHint))
function choose(event: Event) {
  const mode = (event.target as HTMLSelectElement).value
  const next = mode === 'pull' ? { mode, title: '', head: '', base: '', body: '' } : { mode, method: 'GET', body: '' }
  emit('patch', { action: { kind: 'http', target: '', timeoutMs: 30000, ...next }, secretRefs: undefined })
}
function update(key: string, event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (key === 'credential') {
    emit('patch', { secretRefs: value ? [value.trim()] : undefined })
    return
  }
  const next = { ...action.value, [key]: key === 'timeoutMs' ? Number(value) : value }
  if (key === 'method' && value === 'GET') next['body'] = ''
  if (key === 'compensates' && !value) delete next['compensates']
  emit('patch', { action: next })
}
</script>
<template>
  <label class="field"
    ><span class="caption">{{ labels.http }}</span>
    <select name="http-mode" :value="action['mode']" @change="choose">
      <option value="request">{{ labels.request }}</option>
      <option value="pull">{{ labels.pull }}</option>
    </select>
  </label>
  <p class="hint">{{ hint }}</p>
  <label class="field"
    ><span class="caption">{{ labels.endpoint }}</span>
    <input name="http-target" type="url" :value="setting(action, 'target')" @change="update('target', $event)" />
  </label>
  <template v-if="pull">
    <label v-for="key in ['title', 'head', 'base'] as const" :key="key" class="field"
      ><span class="caption">{{ labels[key] }}</span>
      <input :value="setting(action, key)" @change="update(key, $event)" />
    </label>
    <label class="field"
      ><span class="caption">{{ labels.credential }}</span>
      <input name="credential-name" autocomplete="off" :value="credential" @change="update('credential', $event)" />
    </label>
  </template>
  <label v-else class="field"
    ><span class="caption">{{ labels.method }}</span>
    <select :value="setting(action, 'method')" @change="update('method', $event)">
      <option v-for="m in ['GET', 'POST', 'PUT']" :key="m" :value="m">{{ m }}</option>
    </select>
  </label>
  <label v-if="content" class="field"
    ><span class="caption">{{ bodyLabel }}</span>
    <textarea rows="4" :value="setting(action, 'body')" @change="update('body', $event)" />
  </label>
  <label class="field"
    ><span class="caption">{{ labels.timeout }}</span>
    <input
      type="number"
      min="1"
      max="120000"
      :value="setting(action, 'timeoutMs')"
      @change="update('timeoutMs', $event)"
    />
  </label>
  <label class="field"
    ><span class="caption">{{ labels.compensates }}</span>
    <select :value="setting(action, 'compensates')" @change="update('compensates', $event)">
      <option value="">{{ labels.none }}</option>
      <option v-for="item in previous" :key="item.id" :value="item.id">{{ item.title }}</option>
    </select>
  </label>
  <p class="hint">{{ labels.externalHint }}</p>
  <WorkflowOutgoing :node="node" />
</template>
