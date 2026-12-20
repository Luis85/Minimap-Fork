<script setup lang="ts">
// Die Karte als Raster (projektkarte/03): eine Spalte je Stufe, eine Bahn je Idee, eine Zeile je Session. Ein Tabstopp,
// Pfeile folgen Herkunft (links) und Folgen (rechts), hoch und runter in der Spalte; Enter öffnet, Esc hebt die Auswahl
// auf. Kanten nur für die Auswahl (Entscheidung 4), der Rest bleibt stehen und wird leiser. Keine Bewegung beim Wechsel.
import { computed, nextTick, ref, watch } from 'vue'
import { STAGES, type MapNode, type SessionStatus, type Stage } from './daten'
import { featureSummary, neighbour, spokenLabel, statusTone, statusWord, type Cell, type Index, type Layout } from './karte'
import type { MapTexts } from './texte'
import { m } from '@src/renderer/src/composables/use-i18n'

const props = defineProps<{
  index: Index
  layout: Layout
  folded: Record<string, number>
  related: Set<string> | undefined
  zoom: 'out' | 'in'
  texts: MapTexts
  sessionWord: (status: SessionStatus) => string
}>()
const selected = defineModel<string | undefined>('selected')
const grid = ref<HTMLElement>()
const root = ref<HTMLElement>()
const focused = ref<string>()
const edges = ref<string[]>([])

const stages = computed<Stage[]>(() => (props.zoom === 'out' ? ['idea', 'feature', 'ticket'] : STAGES.filter((s) => s !== 'idea')))
const cells = computed(() => [
  ...props.layout.headers.map((cell) => ({ stage: 'header' as const, cell })),
  ...stages.value.flatMap((stage) => (props.layout.cells[stage] ?? []).map((cell) => ({ stage, cell })))
])
const first = computed(() => cells.value.find(({ cell }) => cell.kind === 'node'))
const tabStop = computed(() => focused.value ?? selected.value ?? (first.value?.cell.kind === 'node' ? first.value.cell.node.id : undefined))

const place = (stage: Stage | 'header', cell: Cell): Record<string, string> => ({
  gridColumn: stage === 'header' ? `1 / span ${stages.value.length}` : String(stages.value.indexOf(stage) + 1),
  gridRow: `${cell.row + 1} / span ${cell.span}`
})
const label = (node: MapNode): string => spokenLabel(props.index, node, props.texts, props.sessionWord)
const word = (node: MapNode): string => statusWord(node, props.texts, props.sessionWord)
const faint = (id: string): boolean => !!props.related && !props.related.has(id)
const summary = (feature: string) => featureSummary(props.index, feature)
/** „1 braucht dich“, „2 laufen“: dieselben Wörter wie die Zähler über dem Raster. */
const countWord = (status: 'needs-you' | 'running', count: number): string => m().status.sessionCount[status](count)

function focusNode(id: string): void {
  focused.value = id
  void nextTick(() => grid.value?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus())
}

function onKey(event: KeyboardEvent): void {
  const current = focused.value ?? tabStop.value
  if (!current) return
  if (event.key === 'Enter' || event.key === ' ') {
    selected.value = current
    event.preventDefault()
    return
  }
  const next = neighbour(props.index, props.layout, current, event.key)
  if (next === undefined) return
  event.preventDefault()
  if (grid.value?.querySelector(`[data-id="${CSS.escape(next)}"]`)) focusNode(next)
}

/** Linien zwischen benachbarten Knoten der Auswahl, gerechnet aus den Kästen; nichts, solange nichts gewählt ist. */
async function drawEdges(): Promise<void> {
  await nextTick()
  const box = root.value?.getBoundingClientRect()
  if (!box || !props.related) return void (edges.value = [])
  const rect = (id: string) => grid.value?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect()
  const paths: string[] = []
  for (const id of props.related) {
    const node = props.index.byId.get(id)
    const parent = node && parentId(node)
    const header = props.zoom === 'in' && node?.stage === 'feature'
    const from = parent && !header && props.related.has(parent) ? rect(parent) : undefined
    const to = rect(id)
    if (!from || !to) continue
    if (to.left >= from.left && to.left < from.right) {
      // Abzweigung in derselben Spalte: vom Fuß der Quelle senkrecht hinab, dann waagrecht hinein.
      const x = from.left - box.left + 7
      paths.push(`M${x} ${from.bottom - box.top} V${to.top + 16 - box.top} H${to.left - box.left}`)
      continue
    }
    const x1 = from.right - box.left
    const y1 = from.top + Math.min(from.height / 2, 18) - box.top
    const x2 = to.left - box.left
    const y2 = to.top + Math.min(to.height / 2, 18) - box.top
    const mid = x2 > x1 ? (x1 + x2) / 2 : x1 + 8
    paths.push(`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`)
  }
  edges.value = paths
}

function parentId(node: MapNode): string | undefined {
  if (node.stage === 'feature') return node.ideas[0]
  if (node.stage === 'ticket') return node.feature
  if (node.stage === 'session') return node.from?.session ?? node.ticket
  if (node.stage === 'worktree') return node.session
  if (node.stage === 'pr') return node.worktree
  return undefined
}

/** Nur senkrecht in Sicht rücken, ohne Schwenk: Die Spalten links bleiben stehen (Entscheidung 4). */
function revealRow(id: string): void {
  const el = grid.value?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)
  const scroller = root.value?.parentElement
  if (!el || !scroller) return
  const box = el.getBoundingClientRect()
  const view = scroller.getBoundingClientRect()
  if (box.top < view.top + 40) scroller.scrollTop -= view.top + 40 - box.top
  else if (box.bottom > view.bottom - 170) scroller.scrollTop += box.bottom - (view.bottom - 170)
}

watch(() => [props.related, props.layout], drawEdges, { immediate: true })
watch(selected, (id) => {
  if (id) void nextTick(() => revealRow(id))
})
</script>

<template>
  <div ref="root" class="map-grid" :class="zoom" :style="{ gridTemplateColumns: zoom === 'out' ? 'minmax(12rem, 1fr) minmax(12rem, 1fr) minmax(18rem, 2fr)' : `repeat(${stages.length}, minmax(8.5rem, 1fr))` }">
    <div v-for="(stage, at) in stages" :key="stage" class="stage-head" :style="{ gridColumn: String(at + 1) }">
      {{ texts.stages[stage] }}
    </div>
    <div
      v-for="lane in layout.lanes"
      :key="lane.id"
      class="lane"
      :style="{ gridColumn: `1 / span ${stages.length}`, gridRow: `${lane.row + 1} / span ${lane.span}` }"
    />
    <div v-if="layout.dropped" class="dropped" :style="{ gridColumn: '1', gridRow: String(layout.rows + 2) }">
      {{ texts.dropped(layout.dropped) }}
    </div>
    <svg class="edges" aria-hidden="true"><path v-for="(d, i) in edges" :key="i" :d="d" /></svg>
    <div ref="grid" class="map-cells" role="group" :aria-label="texts.title" @keydown="onKey">
      <template v-for="{ stage, cell } in cells" :key="`${stage}:${cell.row}`">
        <button
          v-if="cell.kind === 'node'"
          type="button"
          class="node"
          :class="[cell.node.stage, statusTone(cell.node), { header: stage === 'header' }, { faint: faint(cell.node.id), picked: selected === cell.node.id, stale: cell.node.stage === 'pr' && cell.node.stale, fog: cell.node.stage === 'idea' && !index.features.some((f) => f.ideas.includes(cell.node.id)) }]"
          :style="{ ...place(stage, cell), '--depth': cell.depth }"
          :data-id="cell.node.id"
          :tabindex="tabStop === cell.node.id ? 0 : -1"
          :aria-label="label(cell.node)"
          :aria-pressed="selected === cell.node.id"
          @click="selected = selected === cell.node.id ? undefined : cell.node.id"
          @focus="focused = cell.node.id"
        >
          <span class="name">
            <span v-if="cell.node.stage === 'ticket'" class="number">#{{ cell.node.number }}</span>
            <span v-if="cell.node.stage === 'pr'" class="number">#{{ cell.node.number }}</span>
            <span v-if="cell.node.stage === 'session' && cell.node.from" class="from">↳</span>
            {{ cell.node.title }}
          </span>
          <span class="facts">
            <span v-if="word(cell.node)" class="status-label">
              <span v-if="statusTone(cell.node)" class="status-dot" />{{ word(cell.node) }}
            </span>
            <template v-if="cell.node.stage === 'session'">
              <span>{{ texts.provider[cell.node.provider] }}</span>
              <span v-if="cell.node.from">{{ cell.node.from.how === 'fork' ? texts.fork : texts.started }}</span>
              <span v-if="cell.node.automatic">{{ texts.automatic }}</span>
              <span v-if="cell.node.agent" class="agent">{{ cell.node.agent }}</span>
              <span v-if="cell.node.subagents">{{ texts.subagents(cell.node.subagents) }}</span>
            </template>
            <span v-if="cell.node.stage === 'pr'">{{ texts.asOf(cell.node.asOf) }}</span>
          </span>
        </button>
        <div v-else-if="cell.kind === 'folded'" class="folded" :style="place(stage, cell)">
          {{ texts.folded(cell.count) }}
        </div>
        <div v-else-if="cell.kind === 'summary'" class="summary" :style="place(stage, cell)">
          <span>{{ texts.summary.tickets(summary(cell.feature.id).tickets) }}</span>
          <span>{{ texts.summary.sessions(summary(cell.feature.id).sessions.length) }}</span>
          <span v-if="summary(cell.feature.id).prs">{{ texts.summary.prs(summary(cell.feature.id).prs) }}</span>
          <span
            v-for="status in (['needs-you', 'running'] as const)"
            v-show="summary(cell.feature.id).sessions.some((s) => s.status === status)"
            :key="status"
            class="status-label"
            :class="`status-${status}`"
            ><span class="status-dot" />{{ summary(cell.feature.id).sessions.filter((s) => s.status === status).length }}
            {{ countWord(status, summary(cell.feature.id).sessions.filter((s) => s.status === status).length) }}</span
          >
          <span v-if="folded[cell.feature.id]">{{ texts.folded(folded[cell.feature.id] ?? 0) }}</span>
        </div>
        <div v-else-if="cell.kind === 'more'" class="folded more" :style="place(stage, cell)">
          <span v-if="cell.hidden">{{ texts.more(cell.hidden) }}</span>
          <span v-if="cell.ended">{{ texts.endedSessions(cell.ended) }}</span>
        </div>
        <div v-else-if="cell.kind === 'lane'" class="lane-title" :class="{ header: stage === 'header' }" :style="place(stage, cell)">{{ cell.title }}</div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.map-grid {
  position: relative;
  display: grid;
  grid-auto-rows: minmax(2.75rem, auto);
  column-gap: 22px;
  row-gap: 6px;
  min-width: min-content;
  padding-bottom: 120px;
}

.map-cells {
  display: contents;
}

.stage-head {
  position: sticky;
  top: 0;
  z-index: 2;
  grid-row: 1;
  padding: 6px 0;
  color: var(--muted);
  font-size: var(--text-small);
  background: var(--base);
  border-bottom: 1px solid var(--line);
}

.lane {
  border-top: 1px solid var(--line);
  margin-top: -3px;
  pointer-events: none;
}

.edges {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.edges path {
  fill: none;
  stroke: var(--line-accent);
  stroke-width: 1.5;
}

.node {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-self: start;
  gap: 3px;
  min-width: 0;
  margin-inline-start: calc(var(--depth, 0) * 14px);
  padding: 6px 9px;
  color: var(--text);
  text-align: start;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  font: inherit;
  cursor: pointer;
}

.node:hover {
  border-color: var(--line-hover);
}

.node.picked {
  background: var(--selected);
  border-color: var(--line-accent);
}

.node.status-needs-you {
  border-color: var(--amber-line);
}

.node.idea,
.node.feature {
  font-weight: 600;
}

/* Nah: die Idee als Kopf ihrer Bahn, eine Zeile, Name und Status nebeneinander. */
.node.header,
.lane-title.header {
  flex-direction: row;
  align-items: baseline;
  gap: 12px;
  justify-self: start;
  margin-top: 8px;
}

/* Unerkundet: Ideen ohne Feature und erledigte oder verworfene Ideen, gestrichelt und leiser. */
.node.fog {
  color: var(--muted);
  background: transparent;
  border-style: dashed;
}

/* Alte Daten (Stand vor der letzten Abfrage): leiser, mit Uhrzeit als Wort. */
.node.stale {
  color: var(--muted);
  background: transparent;
}

.node.faint {
  opacity: 0.35;
}

@media (prefers-reduced-motion: no-preference) {
  .node {
    transition: opacity 120ms ease-out;
  }
}

.name {
  overflow-wrap: anywhere;
}

.number,
.from {
  margin-inline-end: 4px;
  color: var(--muted);
  font-weight: 400;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  color: var(--muted);
  font-size: var(--text-small);
  font-weight: 400;
}

.agent {
  padding: 0 5px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
}

.folded,
.lane-title {
  align-self: start;
  padding: 6px 9px;
  color: var(--muted);
}

.more {
  display: flex;
  gap: 10px;
  font-size: var(--text-small);
}

.dropped {
  padding: 10px 9px;
  color: var(--muted);
  border-top: 1px solid var(--line);
}

.folded {
  border: 1px dashed var(--line);
  border-radius: var(--radius-m);
}

.summary {
  display: flex;
  flex-wrap: wrap;
  align-self: start;
  gap: 2px 12px;
  padding: 6px 0;
  color: var(--muted);
  font-size: var(--text-small);
}
</style>
