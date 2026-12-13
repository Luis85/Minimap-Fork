<script setup lang="ts">
/**
 * „Verlauf“ in der Git-Leiste (git/06, G4, G5): die Linie des aktuellen
 * Branches, aufgeklappt mit allem, was ihre Merges hereinholten; „Nur
 * Branch-Linie“ oben schaltet auf erste Eltern, „+n“ klappt einen Merge
 * einzeln. Ein Klick auf eine Zeile öffnet darunter die Details. Der Graph
 * liegt hinter der Liste und richtet sich nach ihren gemessenen Zeilen.
 */
import { computed, useTemplateRef } from 'vue'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import type { History } from '../../../../shared/git/history'
import { useMessages } from '../../composables/use-i18n'
import { useRowCenters } from '../../composables/use-row-centers'
import { pullRequestOf, refLabels } from '../../git-bar/commit-labels'
import { graphLayout, LANE_WIDTH } from '../../git-bar/history-graph'
import { historyRows, mergedCount } from '../../git-bar/history-rows'
import { useGitBarStore } from '../../stores/git-bar'
import { useGitHistoryStore } from '../../stores/git-history'
import { formatTime, formatWhen } from '../../util/format'
import AppIcon from '../ui/AppIcon.vue'
import GitBarSection from './GitBarSection.vue'
import GitCommitDetails from './GitCommitDetails.vue'
import GitHistoryGraph from './GitHistoryGraph.vue'

const props = defineProps<{
  history: History
  branch: string | null
  upstream: string | null
  shownDiff: GitDiffTarget | undefined
}>()
const emit = defineEmits<{ open: [target: GitDiffTarget] }>()

const t = useMessages()
const bar = useGitBarStore()
const store = useGitHistoryStore()
const list = useTemplateRef<HTMLElement>('list')
const centers = useRowCenters(list, '.commit-line[data-row]')

const rows = computed(() => historyRows(props.history.line, bar.firstParent, store.flipped))
const layout = computed(() => graphLayout(rows.value))
const lineByHash = computed(() => new Map(props.history.line.map((commit) => [commit.hash, commit])))
const graphWidth = (at: number) => `${(layout.value.widths[at] ?? 1) * LANE_WIDTH + 12}px`

/** Die Zeile eines Commits mit allem, was sie zeigt. */
const shown = computed(() =>
  rows.value.map((row, at) => {
    const line = row.onLine ? lineByHash.value.get(row.commit.hash) : undefined
    const count = line ? mergedCount(line) : 0
    const pr = pullRequestOf(row.commit.subject)
    // Die Nummer eines Pull Requests in der Farbe seiner Seitenlinie (G5).
    const prTone = row.expanded ? layout.value.tone(at + 1, 1) : null
    return {
      row,
      at,
      fold: count > 0 ? { count, open: row.expanded } : undefined,
      pr,
      prStyle: prTone ? { color: `var(${prTone})` } : undefined,
      refs: refLabels(row.commit.refs, props.branch, props.upstream),
      open: store.selected?.hash === row.commit.hash
    }
  })
)

function toggleFirstParent(): void {
  bar.setFirstParent(!bar.firstParent)
  store.resetMerges()
}
</script>

<template>
  <GitBarSection section="history" :title="t.gitBar.history.title">
    <template #actions>
      <button
        type="button"
        class="icon-button view-toggle"
        :aria-pressed="bar.firstParent"
        :aria-label="t.gitBar.history.firstParent"
        :title="t.gitBar.history.firstParent"
        @click="toggleFirstParent"
      >
        <AppIcon name="collapseAll" />
      </button>
    </template>
    <p v-if="history.line.length === 0" class="empty">{{ t.gitBar.history.noCommits }}</p>
    <div v-else class="history">
      <GitHistoryGraph :rows="rows" :layout="layout" :centers="centers" />
      <ol ref="list" class="commits" :aria-label="t.gitBar.history.label(branch ?? 'HEAD')">
        <template v-for="item in shown" :key="item.row.commit.hash">
          <li
            class="commit"
            :class="{ open: item.open, side: !item.row.onLine }"
            :style="{ '--graph-width': graphWidth(item.at) }"
          >
            <div class="commit-line" :data-row="item.at">
              <button
                type="button"
                class="commit-row"
                :aria-expanded="item.open"
                :title="item.row.commit.subject"
                @click="store.toggleCommit(item.row.commit.hash)"
              >
                <span
                  v-for="ref in item.refs"
                  :key="ref.name"
                  class="ref"
                  :class="ref.kind"
                  :title="ref.kind === 'upstream' ? t.gitBar.history.upstream : undefined"
                  ><span>{{ ref.name }}</span></span
                >
                <span class="subject">
                  <template v-if="item.pr"
                    ><span class="pr" :style="item.prStyle">{{ item.pr.number }}</span> {{ item.pr.branch }}</template
                  >
                  <template v-else>{{ item.row.commit.subject }}</template>
                </span>
                <time class="when" :title="formatTime(item.row.commit.time)">{{
                  formatWhen(item.row.commit.time)
                }}</time>
              </button>
              <button
                v-if="item.fold"
                type="button"
                class="fold"
                :aria-expanded="item.fold.open"
                :aria-label="t.gitBar.history.fold(item.fold.count, item.fold.open)"
                @click="store.toggleMerge(item.row.commit.hash)"
              >
                <AppIcon name="right" />+{{ item.fold.count }}
              </button>
            </div>
            <GitCommitDetails
              v-if="item.open && store.selected"
              :hash="store.selected.hash"
              :read="store.selected.read"
              :shown-diff="shownDiff"
              @open="(target) => emit('open', target)"
            />
          </li>
          <li v-if="item.row.more > 0" class="more-merged" :style="{ '--graph-width': graphWidth(item.at) }">
            {{ t.gitBar.history.more(item.row.more) }}
          </li>
        </template>
      </ol>
      <div v-if="history.more" class="load-more" :style="{ '--graph-width': graphWidth(0) }">
        <button type="button" class="button" @click="store.loadMore()">{{ t.gitBar.history.olderLoad }}</button>
      </div>
    </div>
  </GitBarSection>
</template>

<style scoped>
.history {
  position: relative;
  padding: 0 8px;
}

.commits {
  margin: 0;
  padding: 0;
  list-style: none;
}

.commit-line {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 4px 0 var(--graph-width);
  border-radius: var(--radius-s);
}

.commit-line:hover {
  background: var(--hover);
}

.commit.open > .commit-line {
  background: var(--selected);
}

.commit-row {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 30px;
  padding: 0 4px 0 0;
  color: var(--text);
  background: none;
  border: 0;
  font-size: var(--text-m);
  text-align: left;
  cursor: pointer;
}

.commit-row:focus-visible {
  outline-offset: -2px;
}

.subject {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pr {
  color: var(--hidden);
  font: var(--text-s) var(--mono);
}

.when {
  flex: none;
  color: var(--hidden);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}

.ref {
  display: inline-flex;
  flex: none;
  align-items: center;
  max-width: 46%;
  height: 18px;
  padding: 0 6px;
  overflow: hidden;
  color: var(--muted);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-round);
  font: var(--text-s) / 1 var(--mono);
  white-space: nowrap;
}

.ref span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.ref.head {
  color: var(--text);
  border-color: var(--muted);
}

/* „+n“ an einem Merge: eigenes Ziel, damit der Klick auf die Zeile die Details öffnet. */
.fold {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  min-width: 48px;
  height: 22px;
  padding: 0 6px 0 4px;
  color: var(--muted);
  background: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  font: var(--text-s) var(--sans);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.fold:hover {
  color: var(--text);
  border-color: var(--line-hover);
  background: var(--hover);
}

.fold .ui-icon {
  width: 11px;
  height: 11px;
  transition: transform 0.12s ease-out;
}

.fold[aria-expanded='true'] {
  color: var(--text);
  border-color: var(--line-strong);
}

.fold[aria-expanded='true'] .ui-icon {
  transform: rotate(90deg);
}

.more-merged {
  padding: 0 6px 4px var(--graph-width);
  color: var(--hidden);
  font-size: var(--text-s);
}

.load-more {
  display: flex;
  padding: 8px 8px 0 var(--graph-width);
}

.load-more .button {
  min-height: 26px;
  padding: 2px 10px;
  font-size: var(--text-s);
}

.empty {
  margin: 0;
  padding: 0 22px 4px;
  color: var(--hidden);
  font-size: var(--text-s);
}

.view-toggle {
  width: 26px;
  height: 26px;
}

.view-toggle .ui-icon {
  width: 14px;
  height: 14px;
}

.view-toggle[aria-pressed='true'],
.view-toggle[aria-pressed='true']:hover {
  color: var(--text);
  background: var(--selected);
}

@media (prefers-reduced-motion: reduce) {
  .fold .ui-icon {
    transition: none;
  }
}
</style>
