<script setup lang="ts">
import { computed, toRef } from 'vue'
import { prStages, type PullRequest } from '../../../../shared/pull-requests'
import { useMessages } from '../../composables/use-i18n'
import { usePrRanking } from '../../composables/use-pr-ranking'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { filters, active, matchesFilter, nameOf } from '../../pull-requests/list'
import AppIcon from '../ui/AppIcon.vue'

const store = usePullRequestsStore()
const contexts = useWorkContextsStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
const names = computed(() => new Map(contexts.contexts.map((c) => [c.id, c.title])))
const contextName = (p: PullRequest) =>
  p.contextId ? (names.value.get(p.contextId) ?? p.contextId) : m.value.unassigned
const stageName = (p: PullRequest) => (p.stage ? m.value.stages[p.stage] : m.value.unknown)
function status(p: PullRequest) {
  if (p.merged) return m.value.merged
  if (p.closed) return m.value.closed
  if (!p.github) return m.value.unpublished
  return p.github.draft ? m.value.draft : m.value.open
}
const sort = toRef(store, 'sort')
const owners = computed(() => [...new Set(store.items.flatMap((p) => (p.owner ? [p.owner] : [])))].sort())
function sortValue(p: PullRequest) {
  switch (sort.value) {
    case 'rank':
      return ''
    case 'name':
      return p.title
    case 'context':
      return contextName(p)
    case 'owner':
      return p.owner ?? ''
    case 'stage':
      return stageName(p)
  }
}
function matches(p: PullRequest) {
  if (store.context && store.context !== p.contextId) return false
  if (store.stage && store.stage !== p.stage) return false
  if (store.owner && store.owner !== p.owner) return false
  if (!matchesFilter(p, store.filter, store.snapshot?.login ?? null)) return false
  const text = [nameOf(p), p.owner, contextName(p), p.branch, p.github?.repository].join(' ')
  return text.toLowerCase().includes(store.query.trim().toLowerCase())
}
const rows = computed(() => {
  const items = store.items.filter(matches)
  if (sort.value !== 'rank') items.sort((a, b) => sortValue(a).localeCompare(sortValue(b)))
  return [...items.filter(active), ...items.filter((p) => store.includeClosed && !active(p))]
})
const groups = computed(() => {
  if (!store.grouped) return [{ key: 'all', title: '', items: rows.value, count: rows.value.filter(active).length }]
  return [...prStages, null]
    .map((stage) => ({
      key: stage ?? 'unknown',
      title: stage ? m.value.stages[stage] : m.value.unknown,
      items: rows.value.filter((p) => p.stage === stage),
      count: rows.value.filter((p) => p.stage === stage && active(p)).length
    }))
    .filter((group) => group.items.length)
})
const { editing, moving, marker, changed, peers, move, step, start, over, drop, finish } = usePrRanking(
  () => rows.value
)
const busy = computed(() => store.saving || store.loading)
function reset() {
  store.filter = 'all'
  store.query = ''
  store.context = ''
  store.stage = ''
  store.owner = ''
  store.includeClosed = true
}
</script>
<template>
  <div class="pr-row filters">
    <input type="search" v-model="store.query" :placeholder="m.search" :aria-label="m.search" />
    <select :aria-label="m.filter" v-model="store.filter">
      <option v-for="name in filters" :key="name" :value="name">{{ m.filters[name] }}</option>
    </select>
    <select :aria-label="m.context" v-model="store.context">
      <option value="">{{ m.allContexts }}</option>
      <option v-if="store.context && !names.has(store.context)" :value="store.context">{{ store.context }}</option>
      <option v-for="c in contexts.contexts" :key="c.id" :value="c.id">{{ c.title }}</option>
    </select>
    <select v-model="store.stage" :aria-label="m.stage">
      <option value="">{{ m.stage }} · {{ m.filters.all }}</option>
      <option v-for="s in prStages" :key="s" :value="s">{{ m.stages[s] }}</option>
    </select>
    <select v-model="store.owner" :aria-label="m.owner">
      <option value="">{{ m.owner }} · {{ m.filters.all }}</option>
      <option v-for="name in owners" :key="name" :value="name">{{ name }}</option>
    </select>
    <select :aria-label="m.sort" v-model="sort">
      <option v-for="key in ['rank', 'name', 'stage', 'owner', 'context'] as const" :key="key" :value="key">
        {{ m[key] }}
      </option>
    </select>
    <button class="button" :aria-pressed="store.grouped" @click="store.grouped = !store.grouped">
      <AppIcon :name="store.grouped ? 'list' : 'board'" />{{ store.grouped ? m.list : m.board }}
    </button>
    <label><input type="checkbox" v-model="store.includeClosed" /> {{ m.includeClosed }}</label>
  </div>
  <p v-if="!store.items.length" role="status">{{ m.empty }}</p>
  <div v-else-if="!rows.length" class="pr-row">
    <p role="status">{{ m.noResults }}</p>
    <button class="button" @click="reset">{{ m.reset }}</button>
  </div>
  <div v-else>
    <div class="pr-row rank-bar pr-muted">
      <span>{{ sort === 'rank' ? m.priority : m[sort] }} · {{ rows.length }}</span>
      <span role="status">{{
        changed
          ? m.rank + ' ' + store.ranks.get(changed)
          : store.grouped
            ? m.within
            : store.filter !== 'all' || store.query || store.context || store.stage || store.owner
              ? m.restricted
              : ''
      }}</span>
    </div>
    <div
      :class="{ board: store.grouped }"
      @dragleave="
        (e) => {
          if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) marker = undefined
        }
      "
    >
      <section v-for="group in groups" :key="group.key">
        <h2 v-if="store.grouped">{{ group.title }} · {{ group.items.length }}</h2>
        <div
          v-for="pr in group.items"
          :key="pr.id"
          class="pr-row item"
          :class="{
            dragging: moving === pr.id,
            before: marker?.id === pr.id && !marker.after,
            after: marker?.id === pr.id && marker.after
          }"
          @dragover="over($event, pr)"
          @drop="drop($event, pr)"
        >
          <button
            v-if="active(pr) && sort === 'rank'"
            class="button quiet grip"
            :id="'pr-rank-' + pr.id"
            :aria-label="m.rank + ' ' + store.ranks.get(pr.id) + ' · ' + nameOf(pr)"
            :title="m.grip"
            :aria-expanded="editing === pr.id"
            :disabled="busy || group.count < 2"
            aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
            draggable="true"
            @dragstart="start($event, pr)"
            @dragend="finish"
            @click="editing = editing === pr.id ? undefined : pr.id"
            @keydown.esc="editing = undefined"
            @keydown.alt.up.prevent="step(pr, -1)"
            @keydown.alt.down.prevent="step(pr, 1)"
          >
            <AppIcon name="grip" />{{ store.ranks.get(pr.id) }}
          </button>
          <span v-else class="grip">{{ store.ranks.get(pr.id) ?? '–' }}</span>
          <button
            class="button quiet"
            :aria-label="m.favorite + ' · ' + nameOf(pr)"
            :aria-pressed="pr.favorite"
            :disabled="busy"
            @click="store.change({ kind: 'favorite', id: pr.id })"
          >
            {{ pr.favorite ? '★' : '☆' }}
          </button>
          <button class="pr-entry" @click="store.open(pr.id)">
            {{ nameOf(pr) }}<small>{{ contextName(pr) }} · {{ pr.owner || pr.github?.author || m.unassigned }}</small>
          </button>
          <div class="state">{{ stageName(pr) }}<small>{{ status(pr) }}</small></div>
          <div v-if="editing === pr.id && sort === 'rank'" class="pr-row controls" @keydown.esc="editing = undefined">
            <button class="button" :disabled="busy || peers(pr)[0] === pr.id" @click="move(pr, 0)">
              {{ m.first }}
            </button>
            <button class="button" :disabled="busy || peers(pr)[0] === pr.id" @click="step(pr, -1)">{{ m.up }}</button>
            <button class="button" :disabled="busy || peers(pr).at(-1) === pr.id" @click="step(pr, 1)">
              {{ m.down }}
            </button>
            <button class="button quiet" @click="editing = undefined">{{ m.finish }}</button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
<style scoped>
.filters {
  margin: 16px 0;
}
.filters input[type='search'] {
  flex: 1;
  min-width: 145px;
}
.filters select {
  max-width: min(100%, 240px);
}
.rank-bar {
  justify-content: space-between;
  margin-bottom: 4px;
}
.item {
  position: relative;
  padding: 4px 0;
  border-top: 1px solid var(--line);
  gap: 3px;
}
.grip {
  width: 55px;
  box-sizing: border-box;
  font-variant-numeric: tabular-nums;
  justify-content: center;
  display: inline-flex;
  color: var(--muted);
}
.grip:enabled {
  cursor: grab;
}
.grip :deep(svg) {
  pointer-events: none;
}
.item.dragging {
  opacity: 0.55;
}
.item.before::before,
.item.after::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  height: 2px;
  background: var(--accent);
  pointer-events: none;
}
.item.before::before {
  top: -1px;
}
.item.after::after {
  bottom: -1px;
}
.controls {
  width: 100%;
  margin-bottom: 6px;
}
.pr-entry {
  flex: 1;
  min-width: 100px;
}
.state {
  text-align: end;
}
.board {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr));
  gap: 16px;
}
.board .pr-entry {
  min-width: 100%;
}
.board .state {
  text-align: start;
  padding: 4px 8px;
}
@container (max-width:480px) {
  .pr-entry {
    min-width: calc(100% - 112px);
  }
  .state {
    text-align: start;
    padding-left: 8px;
  }
  .state small {
    display: inline;
    margin-left: 6px;
  }
}
</style>
