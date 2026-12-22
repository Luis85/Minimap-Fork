<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import { useGitCenter } from '../../composables/use-git-center'
import { useMessages } from '../../composables/use-i18n'
import { useRowCenters } from '../../composables/use-row-centers'
import { shortHash } from '../../git-bar/commit-labels'
import { worktreeName } from '../../../../shared/git/worktrees'
import AppIcon from '../ui/AppIcon.vue'
import { changeGroups, isShownDiff } from '../../git-bar/file-rows'
import { graphLayout, LANE_WIDTH } from '../../git-bar/history-graph'
import { historyRows } from '../../git-bar/history-rows'
import { worktreeStateText } from '../../sessions/worktree-facts'
import { useGitBarStore } from '../../stores/git-bar'
import { useWorktreesStore } from '../../stores/worktrees'
import { formatTime } from '../../util/format'
import GitCenterDiff from './GitCenterDiff.vue'
import GitCommitDetails from './GitCommitDetails.vue'
import GitHistoryGraph from './GitHistoryGraph.vue'

defineEmits<{ back: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.gitBar)
const c = computed(() => messages.value.gitCenter)
const bar = useGitBarStore()
const trees = useWorktreesStore()
const { snapshot, working, branches, history, failed, busy, refresh, selection, select, target, reset, more, limited } =
  useGitCenter()
const query = ref('')
const firstParent = ref(false)
const rows = computed(() => historyRows(history.value?.line ?? [], firstParent.value, new Set()))
const layout = computed(() => graphLayout(rows.value))
const list = useTemplateRef<HTMLElement>('list')
const centers = useRowCenters(list, '[data-row]')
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
const groups = computed(() => {
  const files = changeGroups(working.value?.changes ?? [])
  return [
    [c.value.conflicts, files.conflicts],
    [t.value.changes.staged, files.staged],
    [t.value.changes.unstaged, files.unstaged]
  ] as const
})
const inspector = useTemplateRef<HTMLElement>('inspector')
const activeIndex = computed(() => shown.value.findIndex(({ commit }) => commit.hash === selection.value?.hash))
const outside = computed(() => selection.value && activeIndex.value < 0 && (filter.value || firstParent.value))
function focusRow(index: number) {
  list.value?.querySelector<HTMLButtonElement>(`[data-row="${index}"]`)?.focus()
}
async function reveal() {
  query.value = ''
  firstParent.value = false
  await nextTick()
  focusRow(activeIndex.value)
}
function openCommit(hash: string, event: MouseEvent) {
  void select(hash)
  if (event.detail === 0) inspector.value?.focus()
}
function showFile(file: GitDiffTarget) {
  reset()
  target.value = file
}
</script>

<template>
  <section class="center">
    <header>
      <button class="button small" @click="$emit('back')">{{ c.back }}</button>
      <h1>{{ c.title }}</h1>
      <strong class="truncate">{{ working?.branch ?? (working ? t.detached : '') }}</strong>
      <button class="button small" :aria-pressed="bar.open" @click="bar.toggle">{{ t.toggle }}</button>
      <button class="button small" :disabled="busy" @click="refresh">{{ busy ? t.loading : c.refresh }}</button>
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
        <h2>{{ t.changes.title }} · {{ c.count(working.changes.length) }}</h2>
        <p v-if="!working.changes.length">{{ t.changes.clean }}</p>
        <template v-for="[label, files] in groups" :key="label">
          <details v-if="files.length" open>
            <summary>{{ label }} · {{ files.length }}</summary>
            <button
              v-for="file in files"
              :key="file.key"
              class="row"
              :aria-pressed="isShownDiff(target, file.target)"
              @click="showFile(file.target)"
            >
              <AppIcon name="right" />
              <bdi>{{ file.path }}</bdi>
              <small
                >{{ file.target.kind === 'staged' ? t.changes.staged : c.files }} ·
                {{ t.kinds[file.change].word }}</small
              >
            </button>
          </details>
        </template>
        <details v-if="trees.available || trees.worktrees.length" open>
          <summary>{{ c.trees }} · {{ trees.worktrees.length }}</summary>
          <div v-for="tree in trees.worktrees" :key="tree.path" class="tree">
            <bdi>{{ tree.branch ?? t.detached }}</bdi>
            <small>{{ worktreeStateText(tree) || c.unknown }}</small>
            <details class="path">
              <summary :title="tree.path">{{ worktreeName(tree.path) }}</summary>
              <bdi>{{ tree.path }}</bdi>
            </details>
          </div>
        </details>
        <p v-else>{{ c.trees }} · {{ c.unknown }}</p>
        <template v-if="branches">
          <details open>
            <summary>{{ c.local }} · {{ branches.local.length }}</summary>
            <p v-for="b in branches.local" :key="b.name">
              {{ b.current ? 'HEAD · ' : '' }}{{ b.name }}
              <small
                >{{ b.upstream ?? t.noUpstream }}
                <template v-if="b.upstream">· {{ t.ahead(b.ahead) }} · {{ t.behind(b.behind) }}</template></small
              >
            </p>
          </details>
          <details>
            <summary>{{ c.remote }} · {{ branches.remote.length }}</summary>
            <p v-for="b in branches.remote" :key="b.name">{{ b.name }}<small>{{ b.subject }}</small></p>
          </details>
        </template>
        <p v-else-if="!snapshot.branches.ok" role="alert">
          {{ c.readError(c.local, t.reasons[snapshot.branches.reason]) }}
          <button class="button small" @click="refresh">{{ t.retry }}</button>
        </p>
      </aside>
      <section class="log">
        <h2>{{ t.history.label(working.branch ?? 'HEAD') }}</h2>
        <input v-model="query" type="search" class="git-mono-input" :placeholder="c.search" :aria-label="c.search" />
        <label><input v-model="firstParent" type="checkbox" /> {{ t.history.firstParent }}</label>
        <p v-if="!working.head">{{ t.history.noCommits }}</p>
        <p v-else-if="!snapshot.history.ok" role="alert">
          {{ c.readError(t.history.title, t.reasons[snapshot.history.reason]) }}
          <button class="button small" @click="refresh">{{ t.retry }}</button>
        </p>
        <p v-else-if="!shown.length" role="status">{{ c.empty(rows.length) }}</p>
        <div ref="list" class="graph-list">
          <GitHistoryGraph v-if="!filter" :rows="rows" :centers="centers" :layout="layout" />
          <button
            v-for="({ commit, more: omitted }, i) in shown"
            :key="commit.hash"
            class="row"
            :data-row="i"
            :tabindex="i === Math.max(0, activeIndex) ? 0 : -1"
            @keydown.down.prevent="focusRow(i + 1)"
            @keydown.up.prevent="focusRow(i - 1)"
            @keydown.home.prevent="focusRow(0)"
            @keydown.end.prevent="focusRow(shown.length - 1)"
            :style="{ paddingLeft: filter ? '12px' : (layout.widths[i] ?? 1) * LANE_WIDTH + 22 + 'px' }"
            :aria-pressed="selection?.hash === commit.hash"
            @click="openCommit(commit.hash, $event)"
          >
            <AppIcon name="right" />
            <strong>{{ commit.subject }}</strong>
            <small v-if="commit.refs.length">{{ commit.refs.join(' · ') }}</small>
            <small
              >{{ shortHash(commit.hash) }} · {{ commit.author }} · {{ formatTime(commit.time) }}
              {{ commit.parents.length > 1 ? c.merge : '' }}</small
            >
            <small v-if="omitted && !filter">{{ t.history.more(omitted) }}</small>
          </button>
        </div>
        <button v-if="history?.more" class="button small" :disabled="busy || limited" @click="more">
          {{ limited ? c.limited : t.history.olderLoad }}
        </button>
      </section>
      <section
        ref="inspector"
        class="inspector"
        tabindex="-1"
        :aria-label="c.inspect"
        @keydown.esc="focusRow(activeIndex)"
      >
        <p v-if="outside" role="status">
          {{ c.outside }} <button class="button small" @click="reveal">{{ c.reveal }}</button>
        </p>
        <div v-if="selection" class="details" :class="{ split: target }">
          <GitCommitDetails
            :key="selection.hash"
            :hash="selection.hash"
            :read="selection.read"
            :shown-diff="target"
            @open="target = $event"
          />
          <button v-if="selection.read.kind === 'failed'" class="button small" @click="select(selection.hash)">
            {{ t.retry }}
          </button>
        </div>
        <GitCenterDiff
          v-if="target"
          :key="JSON.stringify(target)"
          :target="target"
          :base="selection?.read.kind === 'read' ? selection.read.details.parents[0] : undefined"
          :unborn="working.head === null"
        />
        <p v-else-if="!selection">{{ c.hint }}</p>
      </section>
    </div>
  </section>
</template>
<style scoped>
.center,
.inspector {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  flex: 1;
}
.center {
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
.log,
.details {
  overflow: auto;
  min-width: 0;
}
aside,
.log {
  border-right: 1px solid var(--line);
  padding-bottom: 12px;
}
h2,
summary,
p,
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
.row .ui-icon {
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
.row[aria-pressed='true'] .ui-icon {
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
.details > .button {
  margin: 8px 12px;
}
small {
  display: block;
  font-size: var(--text-s);
  font-family: var(--mono);
}
small {
  margin-top: 3px;
  color: var(--muted);
}
.split {
  max-height: 42%;
  border-bottom: 1px solid var(--line);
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
