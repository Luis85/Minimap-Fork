<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import { useGitCenter } from '../../composables/use-git-center'
import { useMessages } from '../../composables/use-i18n'
import { historyRows } from '../../git-bar/history-rows'
import { useGitBarStore } from '../../stores/git-bar'
import GitCenterInspector from './GitCenterInspector.vue'
import GitCenterChanges from './GitCenterChanges.vue'
import GitCenterRefs from './GitCenterRefs.vue'
import GitCenterGraph from './GitCenterGraph.vue'
defineEmits<{ back: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.gitBar)
const c = computed(() => messages.value.gitCenter)
const bar = useGitBarStore()

const { snapshot, working, branches, history, failed, busy, refresh, selection, select, target, reset, more, limited } =
  useGitCenter()
const query = ref('')
const firstParent = ref(false)
const rows = computed(() => historyRows(history.value?.line ?? [], firstParent.value, new Set()))
const filter = computed(() => query.value.trim().toLowerCase())
const shown = computed(() =>
  filter.value
    ? rows.value.filter(({ commit }) =>
        [commit.author, commit.hash, commit.subject, ...commit.refs].some((text) =>
          text.toLowerCase().includes(filter.value)
        )
      )
    : rows.value
)
const inspector = useTemplateRef<HTMLElement>('inspector')
const activeIndex = computed(() => shown.value.findIndex(({ commit }) => commit.hash === selection.value?.hash))
const outside = computed(() => selection.value && activeIndex.value < 0 && (filter.value || firstParent.value))
const graph = useTemplateRef<InstanceType<typeof GitCenterGraph>>('graph')
const branchLabel = computed(() => working.value?.branch ?? (working.value ? t.value.detached : ''))
const base = computed(() =>
  selection.value?.read.kind === 'read' ? selection.value.read.details.parents[0] : undefined
)
async function reveal() {
  query.value = ''
  firstParent.value = false
  await nextTick()
  graph.value?.focusRow(activeIndex.value)
}
function openCommit(hash: string, event: MouseEvent) {
  void select(hash)
  if (event.detail === 0) inspector.value?.focus()
}
const branchReason = computed(() =>
  snapshot.value && !snapshot.value.branches.ok ? snapshot.value.branches.reason : undefined
)
const olderLabel = computed(() => (limited.value ? c.value.limited : t.value.history.olderLoad))
const historyTitle = computed(() => t.value.history.label(working.value?.branch ?? 'HEAD'))
const cannotLoadMore = computed(() => busy.value || limited.value)
const refreshLabel = computed(() => (busy.value ? t.value.loading : c.value.refresh))
function showFile(file: GitDiffTarget) {
  reset()
  target.value = file
}
</script>

<template>
  <section class="git-center">
    <header>
      <button class="button small" @click="$emit('back')">{{ c.back }}</button>
      <h1>{{ c.title }}</h1>
      <strong class="truncate">{{ branchLabel }}</strong>
      <button class="button small" :aria-pressed="bar.open" @click="bar.toggle">{{ t.toggle }}</button>
      <button class="button small" :disabled="busy" @click="refresh">{{ refreshLabel }}</button>
    </header>
    <p v-if="failed" role="alert">
      {{ c.readError(c.title, t.reasons.git) }} <button class="button small" @click="refresh">{{ t.retry }}</button>
    </p>
    <p v-else-if="!snapshot" role="status">{{ t.loading }}</p>
    <p v-else-if="!snapshot.working.ok" role="alert">
      {{ t.reasons[snapshot.working.reason] }} <button class="button small" @click="refresh">{{ t.retry }}</button>
    </p>
    <div v-else-if="working" class="panels">
      <aside>
        <GitCenterChanges :working="working" :target="target" @open="showFile" />
        <GitCenterRefs :branches="branches" :reason="branchReason" @retry="refresh" />
      </aside>
      <section class="log">
        <h2>{{ historyTitle }}</h2>
        <input v-model="query" type="search" class="git-mono-input" :placeholder="c.search" :aria-label="c.search" />
        <label><input v-model="firstParent" type="checkbox" /> {{ t.history.firstParent }}</label>
        <p v-if="!working.head">{{ t.history.noCommits }}</p>
        <p v-else-if="!snapshot.history.ok" role="alert">
          {{ c.readError(t.history.title, t.reasons[snapshot.history.reason]) }}
          <button class="button small" @click="refresh">{{ t.retry }}</button>
        </p>
        <p v-else-if="!shown.length" role="status">{{ c.empty(rows.length) }}</p>
        <GitCenterGraph ref="graph" :shown="shown" :filter="filter" :active-index="activeIndex" @open="openCommit" />
        <button v-if="history?.more" class="button small" :disabled="cannotLoadMore" @click="more">
          {{ olderLabel }}
        </button>
      </section>
      <section
        ref="inspector"
        class="inspector"
        tabindex="-1"
        :aria-label="c.inspect"
        @keydown.esc="graph?.focusRow(activeIndex)"
      >
        <p v-if="outside" role="status">
          {{ c.outside }} <button class="button small" @click="reveal">{{ c.reveal }}</button>
        </p>
        <GitCenterInspector
          :selection="selection"
          :target="target"
          :base="base"
          :unborn="working.head === null"
          @open="target = $event"
          @retry="select"
        />
      </section>
    </div>
  </section>
</template>
<style scoped>
.git-center,
.inspector {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  flex: 1;
}
.git-center {
  container-type: inline-size;
  font-size: var(--text-m);
  height: 100%;
  overflow: hidden;
}
header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  flex-wrap: wrap;
}
h1,
h2 {
  font-size: var(--text-m);
  margin: 0;
}
header strong {
  flex: 1;
  color: var(--muted);
  font-family: var(--mono);
}
.panels {
  display: grid;
  grid-template-columns: minmax(190px, 23%) minmax(280px, 34%) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
aside,
.log {
  overflow: auto;
  min-width: 0;
}
aside,
.log {
  border-right: 1px solid var(--line);
  padding-bottom: 12px;
}

.inspector {
  overflow: auto;
  overflow-wrap: anywhere;
  padding-top: 8px;
}
@container (max-width:820px) {
  .panels {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
  }
  .inspector {
    grid-column: 1/-1;
    border-top: 1px solid var(--line);
  }
}
</style>
<style>
.git-center {
  h2 {
    font-size: var(--text-m);
  }
  h2,
  summary,
  aside p,
  .log > p,
  .inspector > p,
  .row,
  label {
    display: block;
    padding: 8px 12px;
    margin: 0;
    overflow-wrap: anywhere;
  }
  summary {
    display: list-item;
    cursor: pointer;
    font-weight: 600;
    border-top: 1px solid var(--line);
  }
  .git-mono-input {
    width: calc(100% - 24px);
    margin: 0 12px;
  }
  .graph-list {
    position: relative;
  }
  .row {
    width: 100%;
    text-align: left;
    color: inherit;
    background: transparent;
    font: inherit;
    border: 0;
    cursor: pointer;
  }
  .row:hover,
  summary:hover {
    background: var(--hover);
  }
  .row[aria-pressed='true'] {
    background: var(--selected);
  }
  .tree,
  aside p {
    padding: 6px 12px;
    overflow-wrap: anywhere;
  }
  .path,
  .path summary {
    font: var(--text-s) var(--mono);
    color: var(--muted);
  }
  .path summary {
    padding: 4px 0;
    border: 0;
  }
  .row .row-arrow {
    float: right;
    width: 14px;
    height: 14px;
    color: var(--muted);
  }
  .row strong {
    font-weight: 600;
  }
  .row:focus-visible,
  summary:focus-visible,
  .inspector:focus-visible {
    outline-offset: -2px;
  }
  .row[aria-pressed='true'] {
    box-shadow: inset 3px 0 var(--text);
  }
  .row[aria-pressed='true'] .row-arrow {
    color: var(--text);
  }
  .row small {
    line-height: 1.45;
  }
  .log h2,
  aside h2 {
    padding-block: 12px;
  }
  .log > label {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--muted);
  }
  .log > label input {
    margin: 0;
  }
  .log > .button,
  .inspector > .details > .button {
    margin: 8px 12px;
  }
  small {
    display: block;
    font-size: var(--text-s);
    font-family: var(--mono);
    margin-top: 3px;
    color: var(--muted);
  }
}
</style>
