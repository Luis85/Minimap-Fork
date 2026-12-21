<script setup lang="ts">
import { computed, ref, shallowRef, watch, defineAsyncComponent, nextTick } from 'vue'
import {
  connections,
  example,
  insertGroup,
  pathOf,
  type RuleGroup,
  type RuleEdge,
  type RuleNode
} from '../../../../../shared/studio/ecs-graph'
import { useModelRules } from '../../../composables/use-model-rules'
import RuleConnections from './RuleConnections.vue'
import RuleGroups from './RuleGroups.vue'
import RuleSimulation from './RuleSimulation.vue'
const RuleSurface = defineAsyncComponent(() => import('./RuleSurface.vue'))
const props = defineProps<{
  environment?: string | undefined
  minimumGap: number
  groups?: readonly string[] | undefined
}>()
const emit = defineEmits<{ gap: [value: number]; groups: [values: string[]] }>()
const t = useModelRules()
const graph = shallowRef(example(true))
const previous = shallowRef<RuleGroup[]>([])
const selected = ref('n1')
const current = computed(() => graph.value.nodes.find((n) => n.id === selected.value))
const kind = ref<RuleNode['kind']>('confirm')
const revision = ref(1)
const list = ref(false)
const picker = ref<HTMLSelectElement>()
const positions = ref<Record<string, { x: number; y: number }>>({})
const groups = shallowRef<readonly string[]>(props.groups ?? [])
const checked = computed(() => pathOf(graph.value))
const names = computed(() =>
  Object.fromEntries(
    graph.value.nodes.map((node, i) => {
      const label = node.name || t.value.labels[node.kind]
      const { input, output } = connections[node.kind]
      const ports = [input && t.value.ports[input], output && t.value.ports[output]].filter(Boolean).join(' → ')
      return [node.id, i + 1 + '. ' + label + ' · ' + ports]
    })
  )
)
function replace(next: RuleGroup) {
  graph.value = next
  revision.value++
  if (!current.value) selected.value = next.nodes[0]?.id ?? ''
}
function edit(next: RuleGroup) {
  if (JSON.stringify(next) === JSON.stringify(graph.value)) return
  previous.value = [...previous.value.slice(-29), graph.value]
  replace(next)
}
function open(next: RuleGroup) {
  edit(next)
  selected.value = next.nodes[0]?.id ?? ''
  positions.value = {}
}
function undo() {
  const last = previous.value.pop()
  if (last) {
    previous.value = previous.value.slice()
    replace(last)
  }
}
function connect(edge: RuleEdge) {
  const { edges } = graph.value
  if (edges.length >= 48 || edges.some((e) => e.source === edge.source && e.target === edge.target)) return
  edit({ ...graph.value, edges: [...edges, edge] })
}
function insert(group: RuleGroup) {
  const next = insertGroup(graph.value, group)
  if (next.nodes.length > 24 || next.edges.length > 48) return
  edit(next)
  selected.value = next.nodes.at(-1)?.id ?? ''
}
function add() {
  insert({ version: 1, name: '', nodes: [{ name: '', kind: kind.value, id: 'n0', value: '' }], edges: [] })
}
function change(field: 'name' | 'value', event: Event) {
  const value = (event.target as HTMLInputElement).value
  edit({
    ...graph.value,
    nodes: graph.value.nodes.map((n) => (n.id === selected.value ? { ...n, [field]: value } : n))
  })
}
function remove() {
  const { nodes, edges } = graph.value
  edit({
    ...graph.value,
    nodes: nodes.filter((n) => n.id !== selected.value),
    edges: edges.filter((e) => e.source !== selected.value && e.target !== selected.value)
  })
}
function save(raw: string) {
  groups.value = [...groups.value, raw]
  emit('groups', [...groups.value])
}
function toggle() {
  list.value = !list.value
  if (list.value) void nextTick(() => picker.value?.focus())
}
watch(
  () => props.groups,
  (value) => {
    groups.value = value ?? []
  }
)
watch(
  () => props.environment,
  () => {
    previous.value = []
    replace(example(true))
    selected.value = 'n1'
    positions.value = {}
    groups.value = props.groups ?? []
  }
)
</script>
<template>
  <section class="rule-editor">
    <div class="line">
      <button type="button" @click="toggle">{{ list ? t.graph : t.list }}</button>
      <button type="button" @click="open(example(true))">{{ t.reset }}</button>
      <button type="button" @click="open(example(false))">{{ t.new }}</button>
      <button type="button" :disabled="!previous.length" @click="undo">{{ t.undo }}</button>
    </div>
    <RuleSurface
      v-if="!list && graph.nodes.length"
      :graph="graph"
      :positions="positions"
      :selected="selected"
      :names="names"
      @select="selected = $event"
      @connect="connect"
      @move="(id, point) => (positions[id] = point)"
    />
    <div class="line">
      <label
        >{{ t.block }}
        <select v-model="kind">
          <option v-for="(label, key) in t.labels" :key="key" :value="key">{{ label }}</option>
        </select></label
      >
      <button type="button" :disabled="graph.nodes.length >= 24" @click="add">{{ t.add }}</button>
    </div>
    <template v-if="current">
      <label
        >{{ t.pick }}
        <select ref="picker" v-model="selected" :size="list ? Math.min(8, graph.nodes.length + 1) : 1">
          <option v-for="node in graph.nodes" :key="node.id" :value="node.id">{{ names[node.id] }}</option>
        </select></label
      >
      <div class="line">
        <label
          >{{ t.name }}
          <input
            :value="current.name"
            maxlength="80"
            :placeholder="t.labels[current.kind]"
            @change="change('name', $event)"
        /></label>
        <label v-if="['title', 'target', 'status'].includes(current.kind)"
          >{{ t.value }} <input :value="current.value" maxlength="80" @change="change('value', $event)"
        /></label>
        <button type="button" @click="remove">{{ t.remove }}</button>
      </div>
      <RuleConnections
        :graph="graph"
        :selected="selected"
        :names="names"
        @connect="connect"
        @disconnect="edit({ ...graph, edges: graph.edges.filter((e) => e !== $event) })"
      />
    </template>
    <output v-else>{{ t.empty }}</output>
    <RuleGroups
      :key="'groups:' + (environment ?? '')"
      :graph="graph"
      :groups="groups"
      :names="names"
      @save="save"
      @open="open"
      @insert="insert"
    />
    <strong v-if="checked.reason" role="status">{{ t[checked.reason] }}</strong>
    <RuleSimulation
      v-else-if="checked.path"
      :key="'simulation:' + (environment ?? '')"
      :path="checked.path"
      :names="names"
      :minimum-gap="minimumGap"
      :revision="revision"
      @gap="emit('gap', $event)"
      @select="selected = $event"
    />
  </section>
</template>
<style scoped>
.rule-editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  min-width: 0;
  color: var(--text);
  font-size: var(--text-s);
}
.rule-editor :deep(.line) {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.rule-editor :deep(label) {
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.rule-editor :deep(:is(button, select, input:not([type='checkbox'], [type='range']))) {
  font: inherit;
  color: var(--text);
  background: var(--inset);
  padding: 6px 9px;
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  max-width: 100%;
}
.rule-editor :deep(button:not(:disabled)) {
  cursor: pointer;
}
.rule-editor :deep(button:not(:disabled):hover) {
  border-color: var(--accent);
}
.rule-editor :deep(button:disabled) {
  opacity: 0.55;
}
.rule-editor :deep(select[size]:not([size='1'])) {
  width: 100%;
}
.rule-editor :deep(option) {
  padding: 4px;
}
</style>
