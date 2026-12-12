<script setup lang="ts">
import { computed } from 'vue'
import { asObject } from '../../../../../shared/util/as-object'
import type { WorkflowDefinition, WorkflowNode } from '../../../../../shared/workflows/model'
import { serviceAction, serviceCompletion } from '../../../../../shared/workflows/service'
import { useMessages } from '../../../composables/use-i18n'
import { setting } from '../../../workflows/forms'
import WorkflowExternal from './WorkflowExternal.vue'
import WorkflowGitFields from './WorkflowGitFields.vue'
import WorkflowServicePreview from './WorkflowServicePreview.vue'

const props = defineProps<{ node: WorkflowNode; doc: WorkflowDefinition }>()
const emit = defineEmits<{ patch: [settings: Record<string, unknown>] }>()
const t = useMessages()
const labels = computed(() => t.value.workflows.service)
const kinds = ['command', 'script', 'file', 'ticket', 'message', 'workflow', 'git', 'http'] as const
const raw = computed(() => asObject(props.node.settings?.['action']))
const kind = computed(() => setting(raw.value, 'kind'))
const shell = computed(() => ['command', 'script'].includes(kind.value))
const content = computed(() => ['file', 'ticket', 'message'].includes(kind.value))
const action = computed(() => serviceAction(props.node))
const previous = computed(() => props.doc.nodes.filter((n) => n.kind === 'service' && n.id !== props.node.id))
const warning = computed(() => {
  if (!action.value) return labels.value.action
  return serviceCompletion(props.node, action.value) ? '' : labels.value.completion
})
const timeout = computed(() => setting(raw.value, 'timeoutMs') || 60000)
const hint = computed(() => {
  if (shell.value) return labels.value.shellHint
  if (kind.value === 'ticket' || kind.value === 'file') return labels.value.writeHint
  return labels.value.routeHint
})
function update(key: string, value: string) {
  const next = { ...raw.value }
  if (!value && (key === 'cwd' || key === 'compensates')) delete next[key]
  else next[key] = key === 'timeoutMs' ? Number(value) : value
  emit('patch', { action: next })
}
function choose(next: string) {
  if (next === kind.value) return
  if (next === 'http')
    return emit('patch', {
      action: { kind: 'http', mode: 'request', method: 'GET', body: '', target: '', timeoutMs: 30000 },
      secretRefs: undefined
    })
  if (next === 'git') return emit('patch', { action: { kind: 'git', target: 'compare:' }, secretRefs: undefined })
  const action = {
    kind: next,
    target: '',
    timeoutMs: 60000,
    ...(['file', 'ticket', 'message'].includes(next) && { text: '' })
  }
  emit('patch', { action, secretRefs: undefined })
}
</script>
<template>
  <label class="field"
    ><span class="caption">{{ labels.kind }}</span>
    <select name="service-kind" :value="kind" @change="choose(($event.target as HTMLSelectElement).value)">
      <option value="" disabled>{{ t.workflows.canvas.none }}</option>
      <option v-for="choice in kinds" :key="choice" :value="choice">{{ labels[choice] }}</option>
    </select>
  </label>
  <WorkflowGitFields v-if="kind === 'git'" :action="raw" @change="emit('patch', { action: $event })" />
  <WorkflowExternal v-else-if="kind === 'http'" :node="node" :doc="doc" @patch="emit('patch', $event)" />
  <template v-else-if="kind">
    <label class="field"
      ><span class="caption">{{ labels.target }}</span>
      <input
        name="service-target"
        :value="setting(raw, 'target')"
        @change="update('target', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <p class="hint">{{ hint }}</p>
    <label v-if="shell" class="field"
      ><span class="caption">{{ labels.cwd }}</span>
      <input :value="setting(raw, 'cwd')" @change="update('cwd', ($event.target as HTMLInputElement).value)" />
    </label>
    <label v-if="content" class="field"
      ><span class="caption">{{ labels.text }}</span>
      <textarea
        rows="3"
        :value="setting(raw, 'text')"
        @change="update('text', ($event.target as HTMLTextAreaElement).value)"
      />
    </label>
    <label class="field"
      ><span class="caption">{{ labels.timeout }}</span>
      <input
        type="number"
        min="1"
        :value="timeout"
        @change="update('timeoutMs', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <label class="field"
      ><span class="caption">{{ labels.compensates }}</span>
      <select
        name="compensates"
        :value="setting(raw, 'compensates')"
        @change="update('compensates', ($event.target as HTMLSelectElement).value)"
      >
        <option value="">{{ labels.none }}</option>
        <option v-for="item in previous" :key="item.id" :value="item.id">{{ item.name || item.id }}</option>
      </select>
    </label>
    <p v-if="raw['compensates']" class="hint">{{ labels.confirm }}</p>
    <p v-if="warning" class="error" role="status">{{ warning }}</p>
    <WorkflowServicePreview :node="node" />
  </template>
</template>
