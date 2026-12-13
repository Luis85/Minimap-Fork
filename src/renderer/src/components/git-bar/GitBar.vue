<script setup lang="ts">
/**
 * Die Git-Leiste (git/06, G1, G2): eine eigene Spalte ganz rechts, unabhängig
 * vom Lesefenster. Oben der Kopf, darunter „Änderungen“ und „Verlauf“ zum
 * Rollen, unten ein fester Platz (`bottom`) mit dem Commit-Feld
 * (git-integration/05). Ohne Git oder Repo sagt sie das als Wort. Am linken
 * Rand die Breite.
 */
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import { GIT_BAR_DEFAULT_WIDTH, GIT_BAR_MIN_WIDTH } from '../../../../shared/sidebar-width'
import { useGitBarRefresh } from '../../composables/use-git-bar-refresh'
import { useMessages } from '../../composables/use-i18n'
import { gitDiffOf } from '../../frame/main-view'
import { branchOutcomeText } from '../../git-bar/branch-rules'
import { openConflictOperation } from '../../git-bar/conflict-rules'
import { useDrawerStore } from '../../stores/drawer'
import { useGitBarStore } from '../../stores/git-bar'
import { useGitBranchesStore } from '../../stores/git-branches'
import { useGitCheckoutStore } from '../../stores/git-checkout'
import { useGitConflictsStore } from '../../stores/git-conflicts'
import { useGitHistoryStore } from '../../stores/git-history'
import { useGitSyncStore } from '../../stores/git-sync'
import { useGitWorkingStore } from '../../stores/git-working'
import { useViewStore } from '../../stores/view'
import LoadingNotice from '../ui/LoadingNotice.vue'
import SidebarResizer from '../frame/SidebarResizer.vue'
import GitBarDialogs from './GitBarDialogs.vue'
import GitBarHeader from './GitBarHeader.vue'
import GitBranchMenu from './GitBranchMenu.vue'
import GitChanges from './GitChanges.vue'
import GitCommitField from './GitCommitField.vue'
import GitConflictDock from './GitConflictDock.vue'
import GitHistory from './GitHistory.vue'
import GitOutcomeBanner from './GitOutcomeBanner.vue'
import GitStashes from './GitStashes.vue'
import GitRunBar from './GitRunBar.vue'
import GitSyncActions from './GitSyncActions.vue'
import './git-bar-shared.css'

const t = useMessages()
const bar = useGitBarStore()
const branches = useGitBranchesStore()
const checkout = useGitCheckoutStore()
const conflicts = useGitConflictsStore()
const working = useGitWorkingStore()
const history = useGitHistoryStore()
const sync = useGitSyncStore()
const view = useViewStore()
const drawer = useDrawerStore()
useGitBarRefresh()

onMounted(() => {
  sync.setDivergedHandler(conflicts.handleDiverged)
})
onBeforeUnmount(() => {
  sync.setDivergedHandler(undefined)
  conflicts.clear()
})

const state = computed(() => (working.read.kind === 'read' ? working.read.state : undefined))
const openOperation = computed(() => openConflictOperation(checkout.checkout?.operation))
const reason = computed(() => (working.read.kind === 'failed' ? working.read.reason : undefined))
const branchOutcome = computed(() => {
  const now = branches.outcome
  return now ? { word: branchOutcomeText(now.reason), detail: now.gitMessage } : undefined
})
const historyError = computed(() =>
  history.read.kind === 'failed' ? t.value.gitBar.reasons[history.read.reason] : undefined
)
const historyMessage = computed(() =>
  state.value?.head === null ? t.value.gitBar.history.noCommits : historyError.value
)
const historyData = computed(() => (history.read.kind === 'read' ? history.read.history : undefined))
const showConflictDock = computed(() => !!state.value && !!openOperation.value)
const showCommitField = computed(() => !!state.value && !openOperation.value)
/** Der Diff im aktiven Feld: Seine Zeile ist hervorgehoben. */
const shownDiff = computed(() => gitDiffOf(view.panes.find(({ id }) => id === view.activePane)?.content)?.target)
const panel = reactive({
  shown: computed(() => bar.shown),
  width: computed(() => bar.width),
  max: computed(() => bar.max),
  min: GIT_BAR_MIN_WIDTH,
  reset: GIT_BAR_DEFAULT_WIDTH,
  id: 'environment-git-bar',
  preview: (px: number) => bar.preview(px),
  save: (px: number) => bar.save(px),
  saveSoon: (px: number) => bar.saveSoon(px)
})

const open = (target: GitDiffTarget): void => history.openDiff(target)
</script>

<template>
  <aside
    id="environment-git-bar"
    class="git-bar"
    :aria-label="t.gitBar.label"
    :style="{ '--git-bar-width': `${bar.shown}px` }"
  >
    <SidebarResizer
      v-if="!drawer.narrow"
      right
      :panel="panel"
      :label="t.gitBar.resizer"
      :title="t.sidebar.resizer.title"
      :value-text="t.sidebar.resizer.value"
    />
    <GitBarHeader :state="state" @close="bar.close()">
      <template v-if="state" #branch="{ label }">
        <GitBranchMenu :label="label" />
      </template>
      <template v-if="state" #actions>
        <GitSyncActions :state="state" />
      </template>
    </GitBarHeader>
    <GitRunBar v-if="state" />
    <GitOutcomeBanner
      v-if="branchOutcome"
      class="git-branch-outcome"
      role="alert"
      :word="branchOutcome.word"
      :detail="branchOutcome.detail"
      @dismiss="branches.clearOutcome()"
    />
    <p v-if="reason" class="git-empty" role="status">{{ t.gitBar.reasons[reason] }}</p>
    <LoadingNotice v-else-if="!state" class="git-loading" :label="t.gitBar.loading" />
    <div v-else class="git-scroll">
      <GitChanges :state="state" :shown-diff="shownDiff" @open="open" />
      <GitStashes :shown-diff="shownDiff" @open="open" />
      <GitHistory
        v-if="historyData"
        :history="historyData"
        :branch="state.branch"
        :upstream="state.upstream"
        :shown-diff="shownDiff"
        @open="open"
      />
      <p v-else-if="historyMessage" class="git-empty">{{ historyMessage }}</p>
    </div>
    <slot name="bottom">
      <GitConflictDock v-if="showConflictDock" :operation="openOperation!" :state="state!" />
      <GitCommitField v-else-if="showCommitField" :state="state!" />
    </slot>
    <GitBarDialogs :state="state" />
  </aside>
</template>

<style scoped>
/* Eine eigene Spalte ganz rechts (EnvironmentView.vue), gebaut wie die Seitenleisten. */
.git-bar {
  position: relative;
  grid-area: git;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--sidebar);
  border-left: 1px solid var(--line);
}

.git-scroll {
  flex: 1;
  min-height: 0;
  padding-bottom: 16px;
  overflow: auto;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
}

.git-empty {
  margin: 0;
  padding: 24px 16px;
  color: var(--muted);
  font-size: var(--text-m);
  text-align: center;
}

.git-loading {
  padding: 16px;
  font-size: var(--text-m);
}

.git-branch-outcome {
  margin: 8px 8px 0 14px;
}

/* Schmales Fenster: Die Leiste liegt über der Arbeitsfläche, wie die Schubladen. */
@media (max-width: 760px) {
  .git-bar {
    position: absolute;
    inset: 0 0 30px auto;
    z-index: 41;
    width: min(var(--git-bar-width), calc(100vw - 24px));
    -webkit-app-region: no-drag;
  }
}
</style>
