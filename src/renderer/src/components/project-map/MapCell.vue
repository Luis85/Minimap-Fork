<script setup lang="ts">
import { computed } from 'vue'
import { m } from '../../composables/use-i18n'
import type { MapNode, SessionStatus } from '../../../../shared/project-map'
import {
  featureSummary,
  spokenLabel,
  statusWord,
  statusTone,
  inherited,
  providerName,
  type Index,
  type Cell
} from '../../project-map/layout'
import type { MapTexts } from '../../../../shared/i18n/de/project-map'
const props = defineProps<{
  cell: Cell
  header: boolean
  index: Index
  folded: Record<string, number>
  texts: MapTexts
  sessionWord: (status: SessionStatus) => string
  related: Set<string> | undefined
  tabStop: string | undefined
}>()
const emit = defineEmits<{ focusNode: [id: string] }>()
const selected = defineModel<string | undefined>('selected')
const node = computed(() => (props.cell.kind === 'node' ? props.cell.node : undefined))
const tabIndex = computed(() => (props.tabStop === node.value?.id ? 0 : -1))
function toggle() {
  selected.value = selected.value === node.value?.id ? undefined : node.value?.id
}
const label = (node: MapNode): string => spokenLabel(props.index, node, props.texts, props.sessionWord)
const word = (node: MapNode): string => statusWord(node, props.texts, props.sessionWord, props.index)
const tone = (node: MapNode): string | undefined => statusTone(node, props.index)
const faint = (id: string): boolean => !!props.related && !props.related.has(id)
function feature(id: string) {
  const { tickets, sessions, prs } = featureSummary(props.index, id)
  const running = sessions.filter((n) => n.status === 'running').length
  const folded = props.folded[id]
  const t = props.texts
  return [
    t.summary.tickets(tickets),
    sessions.length && t.summary.sessions(sessions.length),
    prs && t.summary.prs(prs),
    running && running + ' ' + m().status.sessionCount.running(running),
    folded && t.folded(folded)
  ]
    .filter(Boolean)
    .join(' · ')
}
const description = computed(() => {
  const cell = props.cell
  const t = props.texts
  switch (cell.kind) {
    case 'node':
      return ''
    case 'summary':
      return feature(cell.feature.id)
    case 'folded':
      return t.folded(cell.count)
    case 'lane':
      return cell.title
    case 'more':
      return [cell.hidden && t.more(cell.hidden), cell.ended && t.endedSessions(cell.ended)].filter(Boolean).join(' · ')
  }
})
const title = computed(() => {
  const row = node.value
  if (!row) return ''
  if (row.stage === 'ticket' || row.stage === 'pr') return '#' + row.number + ' ' + row.title
  return row.stage === 'session' && row.from ? '↳ ' + row.title : row.title
})
const facts = computed(() => {
  const row = node.value
  if (!row) return ''
  const t = props.texts
  if (row.stage === 'pr') return t.asOf(row.asOf)
  if (row.stage !== 'session') return ''
  return [
    providerName(t, row.provider),
    row.from && inherited(t, row),
    row.automatic && t.automatic,
    row.agent,
    row.subagents && t.subagents(row.subagents)
  ]
    .filter(Boolean)
    .join(' · ')
})
const depth = computed(() => (props.cell.kind === 'node' ? props.cell.depth : 0))
const stale = computed(() => node.value?.stage === 'pr' && node.value.stale)
const unexplored = (node: MapNode): boolean =>
  node.stage === 'idea' && !props.index.features.some((f) => f.ideas.includes(node.id))
</script>
<template>
  <div v-if="header" class="band">
    <span class="kind">{{ texts.stages.idea }}</span>
    <button
      v-if="node"
      type="button"
      class="node header"
      :class="{ faint: faint(node.id), picked: selected === node.id, fog: unexplored(node) }"
      :data-id="node.id"
      :tabindex="tabIndex"
      :aria-label="label(node)"
      :aria-pressed="selected === node.id"
      @click="toggle"
      @focus="emit('focusNode', node.id)"
    >
      <span class="name">{{ node.title }}</span>
      <span class="facts">{{ word(node) }}</span>
    </button>
    <span v-else-if="cell.kind === 'lane'" class="lane-title">{{ cell.title }}</span>
  </div>
  <button
    v-else-if="node"
    type="button"
    class="node"
    :class="[
      node.stage,
      tone(node),
      {
        faint: faint(node.id),
        picked: selected === node.id,
        stale,
        fog: unexplored(node)
      }
    ]"
    :style="{ '--depth': depth }"
    :data-id="node.id"
    :tabindex="tabIndex"
    :aria-label="label(node)"
    :aria-pressed="selected === node.id"
    @click="toggle"
    @focus="emit('focusNode', node.id)"
  >
    <span class="name">{{ title }}</span>
    <span class="facts">{{ word(node) }}<span v-if="facts">{{ facts }}</span></span>
  </button>
  <div v-else :class="cell.kind">{{ description }}</div>
</template>
<style scoped>
.band {
  position: sticky;
  top: var(--head);
  z-index: 3;
  display: flex;
  align-items: center;
  align-self: start;
  gap: 10px;
  min-width: 0;
  height: var(--band);
  padding-top: 8px;
  background: var(--base);
}

.band .kind {
  flex: none;
  color: var(--muted);
  font-size: var(--text-m);
}

.band .node {
  align-self: center;
}

.band .node,
.band .name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.band .facts {
  flex: none;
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

/* Was einen Bereich trägt, bleibt beim Bildlauf oben in diesem Bereich stehen. */
.node.idea,
.node.feature,
.node.ticket {
  position: sticky;
  top: calc(var(--stick) + 4px);
  z-index: 2;
}

.node.idea,
.node.feature {
  font-weight: 600;
}

/* Eine Form je Art: Ticket eckiger, Session runder, Worktree ohne Fläche mit Branch in Mono, Pull Request mit Nummer. */
.node.ticket,
.node.pr {
  border-radius: var(--radius-s);
}

.node.session {
  border-radius: var(--radius-l);
}

.node.worktree {
  background: transparent;
}

.node.worktree .name {
  font-family: var(--mono);
  font-size: var(--text-m);
}

.part {
  white-space: nowrap;
}

.node.picked {
  background: var(--selected);
  border-color: var(--line-accent);
}

.node.status-needs-you,
.node.picked.status-needs-you {
  border-color: var(--amber-line-strong);
}

.node.header {
  flex-direction: row;
  align-items: baseline;
  gap: 12px;
  padding: 2px 6px;
  font-weight: 700;
  background: transparent;
  border-color: transparent;
}

.node.header:hover {
  border-color: var(--line-hover);
}

.node.header.picked {
  background: var(--selected);
}

/* Unerkundet: eine Idee ohne Feature, gestrichelt und leiser (Entscheidung 22). */
.node.fog {
  color: var(--muted);
  background: transparent;
  border-style: dashed;
}

.node.header.fog {
  border-color: var(--line);
}

/* Alte Daten (Stand vor der letzten Abfrage): leiser, mit Uhrzeit als Wort. */
.node.stale {
  color: var(--muted);
  background: transparent;
}

.node.faint {
  opacity: 0.86;
}

/* Was dich braucht, bleibt auch neben einer Auswahl lesbar. */
.node.faint.status-needs-you {
  opacity: 0.9;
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

.number {
  font-family: var(--mono);
  font-size: var(--text-m);
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  color: var(--muted);
  font-size: var(--text-m);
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

.band .lane-title {
  padding: 2px 6px;
  font-weight: 700;
}

.more {
  font-size: var(--text-m);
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
  font-size: var(--text-m);
}
</style>
