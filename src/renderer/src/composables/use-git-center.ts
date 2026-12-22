import { computed, ref, shallowRef, watch, nextTick, onBeforeUnmount, useTemplateRef } from 'vue'
import { useGitCenterPosition } from '../stores/git-center-position'
import { useEnvironmentStore } from '../stores/environment'
import { HISTORY_PAGE, MAX_HISTORY_COMMITS } from '../../../shared/git/history'
import { repositoryScope, type HistoryScope } from '../../../shared/git/explore'
import type { GitDiffTarget } from '../../../shared/git/git-bar'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import { changeGroups, isShownDiff } from '../git-bar/file-rows'
import { useGitWorkingStore } from '../stores/git-working'
import { useGitBranchesStore } from '../stores/git-branches'
import { useGitBarRefresh } from './use-git-bar-refresh'
import { readGitCommit, type CommitRead } from '../stores/git-history'
import { latest } from '../util/latest'

async function readRepository(count: number, scope: HistoryScope) {
  const [history, refs] = await Promise.all([
    api.gitBar.history({ count, scope: { ...scope } }),
    api.gitBar.inspect({ kind: 'refs' })
  ])
  return { history, refs, scope }
}

/** Die Seitenleiste kann unabhängig schließen und ihren eigenen Lesestand verwerfen. */
export function useGitCenter() {
  const positions = useGitCenterPosition()
  const folder = useEnvironmentStore().environment?.path ?? ''
  const saved = positions.read(folder)
  const logPane = useTemplateRef<HTMLElement>('logPane')
  const query = ref(saved?.query ?? '')
  const pinned = ref(saved?.pinned ?? '')
  const scope = shallowRef<HistoryScope>(saved?.scope ?? repositoryScope())
  const snapshot = shallowRef<Awaited<ReturnType<typeof readRepository>>>()
  const failed = ref(false)
  const busy = ref(false)
  const count = ref(saved?.count ?? HISTORY_PAGE)
  const changes = useGitWorkingStore()
  const branchList = useGitBranchesStore()
  const next = latest()
  const nextCommit = latest()
  const selection = shallowRef<{ hash: string; read: CommitRead }>()
  const target = shallowRef<GitDiffTarget>()
  const working = computed(() => (changes.read.kind === 'read' ? changes.read.state : undefined))
  const workingReason = computed(() => (changes.read.kind === 'failed' ? changes.read.reason : undefined))
  const branches = computed(() => (branchList.read.kind === 'read' ? branchList.read.info : undefined))
  const branchReason = computed(() => (branchList.read.kind === 'failed' ? branchList.read.reason : undefined))
  const history = computed(() => (snapshot.value?.history.ok ? snapshot.value.history : undefined))
  function reset() {
    nextCommit()
    selection.value = undefined
    target.value = undefined
  }
  watch(working, (state, previous) => {
    if (!state || state.head !== previous?.head || state.branch !== previous?.branch) {
      reset()
      return
    }
    const file = target.value
    if (!file || file.kind === 'commit' || file.kind === 'stash') return
    const files = Object.values(changeGroups(state.changes)).flat()
    target.value = files.find((row) => isShownDiff(file, row.target))?.target
  })
  async function loadGraph() {
    const current = next()
    busy.value = true
    try {
      const result = await readRepository(count.value, scope.value)
      if (!current()) return

      snapshot.value = result
      failed.value = false
    } catch (error) {
      if (!current()) return
      reset()
      snapshot.value = undefined
      failed.value = true
      reportError('Git-Kontrollzentrum lesen', error)
    } finally {
      if (current()) busy.value = false
    }
  }
  async function select(hash: string) {
    reset()
    const current = nextCommit()
    selection.value = { hash, read: { kind: 'reading' } }
    const read = await readGitCommit(hash)
    if (current()) selection.value = { hash, read }
  }
  function more() {
    if (count.value === MAX_HISTORY_COMMITS) {
      scope.value = { ...scope.value, skip: (scope.value.skip ?? 0) + MAX_HISTORY_COMMITS }
      count.value = HISTORY_PAGE
      if (logPane.value) logPane.value.scrollTop = 0
      void loadGraph()
      return
    }
    count.value = Math.min(MAX_HISTORY_COMMITS, count.value + HISTORY_PAGE)
    void loadGraph()
  }
  async function filterHistory(value: HistoryScope) {
    scope.value = { ...value, skip: 0 }
    count.value = HISTORY_PAGE
    if (logPane.value) logPane.value.scrollTop = 0
    await loadGraph()
  }
  watch(
    snapshot,
    async (result) => {
      if (!result || !saved) return
      const hash = saved.hash
      if (hash && result.history.ok && result.history.line.some((row) => row.hash === hash)) void select(hash)
      await nextTick()
      if (logPane.value) logPane.value.scrollTop = saved.scroll
    },
    { once: true }
  )
  onBeforeUnmount(() => {
    next()
    nextCommit()
    positions.save(folder, {
      scope: scope.value,
      query: query.value,
      count: count.value,
      pinned: pinned.value,
      hash: selection.value?.hash,
      scroll: logPane.value?.scrollTop ?? 0
    })
  })
  const refresh = useGitBarRefresh(() => void loadGraph())
  return {
    workingReason,
    branchReason,
    pinned,
    query,
    scope,
    filterHistory,
    snapshot,
    working,
    branches,
    history,
    failed,
    busy,
    refresh,
    selection,
    select,
    target,
    reset,
    more,
    limited: computed(() => count.value >= MAX_HISTORY_COMMITS)
  }
}
