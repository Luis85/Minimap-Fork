<script setup lang="ts">
/**
 * Tabelle der Remote-Branches auf `origin` in einem Feld (git-integration/11,
 * I6, I18, I19, I25): zeigt Stand des letzten Fetch, den lokalen Branch, der
 * ihm folgt, den letzten Commit mit Autor, „Auschecken“ (`git switch --track`,
 * wenn es keinen lokalen gibt), „Löschen“ (`git push origin --delete`, gesperrt
 * für den Standard-Branch) und „Fetch“.
 */
import { computed, onMounted } from 'vue'
import type { PaneId } from '../../../../shared/pane'
import type { RemoteBranchInfo } from '../../../../shared/git/branches'
import { useMessages } from '../../composables/use-i18n'
import { usePaneHandle } from '../../composables/use-pane-handle'
import { branchOutcomeText, trackingLocalBranch } from '../../git-bar/branch-rules'
import { formatFetchedStand } from '../../git-bar/sync-rules'
import { useGitActionsStore } from '../../stores/git-actions'
import { useGitBranchesStore } from '../../stores/git-branches'
import { useGitSyncStore } from '../../stores/git-sync'
import { useViewStore } from '../../stores/view'
import { formatTime, formatWhen } from '../../util/format'
import PaneActions from '../frame/PaneActions.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{ pane: PaneId }>()

const t = useMessages()
const mainView = useViewStore()
const branches = useGitBranchesStore()
const sync = useGitSyncStore()
const actions = useGitActionsStore()
const handle = usePaneHandle(() => props.pane)

const active = computed(() => mainView.isSplit && mainView.activePane === props.pane)
const busy = computed(() => !!actions.running)
const info = computed(() => (branches.read.kind === 'read' ? branches.read.info : undefined))
const rows = computed(() =>
  (info.value?.remote ?? []).map((remote) => ({
    remote,
    local: info.value ? trackingLocalBranch(info.value.local, remote.name) : undefined,
    isDefault: info.value?.defaultRemote === remote.name
  }))
)
const fetchedText = computed(() => formatFetchedStand(sync.fetchedAt))
const fetchedTitle = computed(() => (sync.fetchedAt === null ? undefined : formatTime(sync.fetchedAt)))

onMounted(() => {
  void branches.load()
  void sync.loadSyncInfo()
})

function commitSummary(remote: RemoteBranchInfo): string {
  return `${formatWhen(remote.time)} · ${remote.author}`
}

function checkout(name: string): void {
  if (busy.value) return
  void branches.checkoutRemote(name)
}

function remove(remote: RemoteBranchInfo): void {
  if (busy.value || info.value?.defaultRemote === remote.name) return
  void branches.deleteRemote(remote, commitSummary(remote))
}
</script>

<template>
  <div class="remote-branches-pane">
    <header class="bar" :class="{ 'active-pane': active }" v-bind="handle">
      <div class="identity">
        <h1 class="title truncate">{{ t.gitBranches.remote.title }}</h1>
        <p class="facts truncate">
          <span class="fact mono">{{ t.gitBranches.remote.remoteName }}</span>
          <span v-if="info" class="fact">{{ t.gitBranches.remote.count(info.remote.length) }}</span>
          <span class="fact" :title="fetchedTitle">{{ fetchedText }}</span>
        </p>
      </div>
      <div class="bar-actions">
        <button type="button" class="button small" data-action="fetch" :disabled="busy" @click="branches.fetchRemote()">
          {{ t.gitBranches.remote.fetch }}
        </button>
        <PaneActions :pane="pane" />
      </div>
    </header>

    <div class="content">
      <p v-if="branches.outcome" class="outcome" role="status">
        <span class="outcome-word">{{ branchOutcomeText(branches.outcome.reason) }}</span>
        <span v-if="branches.outcome.gitMessage" class="outcome-detail">{{ branches.outcome.gitMessage }}</span>
      </p>

      <LoadingNotice v-if="branches.read.kind === 'reading'" class="placeholder" :label="t.gitBar.loading" />
      <p v-else-if="branches.read.kind === 'failed'" class="placeholder">
        {{ t.gitBar.reasons[branches.read.reason] }}
      </p>
      <p v-else-if="rows.length === 0" class="placeholder">{{ t.gitBranches.remote.empty }}</p>
      <table v-else class="branch-table">
        <thead>
          <tr>
            <th>{{ t.gitBranches.remote.columns.branch }}</th>
            <th>{{ t.gitBranches.remote.columns.local }}</th>
            <th>{{ t.gitBranches.remote.columns.lastCommit }}</th>
            <th class="actions-col">
              <span class="visually-hidden">{{ t.gitBranches.remote.columns.actions }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.remote.name" :data-remote-branch="row.remote.name">
            <td class="mono name" :title="`origin/${row.remote.name}`">{{ row.remote.name }}</td>
            <td class="muted">
              <span v-if="row.local" class="mono">{{ row.local.name }}</span>
              <span v-else>–</span>
            </td>
            <td class="muted" :title="row.remote.subject">{{ commitSummary(row.remote) }}</td>
            <td class="actions-col">
              <div class="row-actions">
                <button
                  v-if="!row.local"
                  type="button"
                  class="button small quiet"
                  data-action="checkout"
                  :disabled="busy"
                  @click="checkout(row.remote.name)"
                >
                  {{ t.gitBranches.remote.checkout }}
                </button>
                <button
                  type="button"
                  class="button small quiet"
                  data-action="delete"
                  :disabled="busy || row.isDefault"
                  :title="row.isDefault ? t.gitBranches.remote.defaultLocked : undefined"
                  @click="remove(row.remote)"
                >
                  {{ t.gitBranches.remote.delete }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.remote-branches-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--base);
}

.bar {
  box-sizing: border-box;
  display: flex;
  flex: 0 0 var(--header-height, 62px);
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  min-width: 0;
  padding: 0 12px;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
  background: var(--sidebar);
}

.bar.active-pane {
  background: var(--accent-bg);
  box-shadow: inset 0 2px var(--accent);
}

.identity {
  min-width: 0;
}

.title {
  margin: 0;
  font-size: var(--text-l);
  font-weight: 670;
  line-height: 1.3;
}

.facts {
  display: flex;
  gap: 6px;
  margin: 3px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.fact + .fact::before {
  margin-inline-end: 6px;
  content: '·';
}

.bar-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.mono {
  font-family: var(--mono);
}

.content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px 16px 24px;
}

.branch-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-s);
}

th,
td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: middle;
}

th {
  color: var(--hidden);
  font-weight: 600;
}

.name {
  font-weight: 500;
}

.muted {
  color: var(--muted);
}

.actions-col {
  width: 1%;
  white-space: nowrap;
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.placeholder {
  margin: 0;
  padding: 24px 8px;
  color: var(--muted);
}

.outcome {
  margin: 0 0 12px;
  padding: 8px 10px;
  color: var(--red);
  background: var(--hover);
  border-radius: var(--radius-s);
  font-size: var(--text-s);
}

.outcome-word {
  display: block;
  font-weight: 600;
}

.outcome-detail {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-family: var(--mono);
  overflow-wrap: anywhere;
}
</style>
