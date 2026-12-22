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
import { useGitCheckoutStore } from '../stores/git-checkout'
import { useGitBranchStore } from '../stores/git-branch'
import type { CommitRead } from '../stores/git-history'
import { latest } from '../util/latest'
import { useDomEvent } from './use-dom-event'

async function readRepository(count: number, scope: HistoryScope) {
  const [working, branches, history, refs, stashes] = await Promise.all([
    api.gitBar.workingState(),
    api.gitBar.branches(),
    api.gitBar.history({ count, scope: { ...scope } }),
    api.gitBar.inspect({ kind: 'refs' }),
    api.gitBar.stashes()
  ])
  return { working, branches, history, refs, stashes, scope }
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
  const checkout = useGitCheckoutStore()
  const branch = useGitBranchStore()
  const next = latest()
  const nextCommit = latest()
  const selection = shallowRef<{ hash: string; read: CommitRead }>()
  const target = shallowRef<GitDiffTarget>()
  const working = computed(() => (snapshot.value?.working.ok ? snapshot.value.working : undefined))
  const branches = computed(() => (snapshot.value?.branches.ok ? snapshot.value.branches : undefined))
  const history = computed(() => (snapshot.value?.history.ok ? snapshot.value.history : undefined))
  function reset() {
    nextCommit()
    selection.value = undefined
    target.value = undefined
  }
  function reconcile(result: Awaited<ReturnType<typeof readRepository>>) {
    if (
      !result.working.ok ||
      result.working.head !== working.value?.head ||
      result.working.branch !== working.value?.branch
    ) {
      reset()
      return
    }
    if (!target.value || target.value.kind === 'commit') return
    const files = Object.values(changeGroups(result.working.changes)).flat()
    target.value = files.find((file) => isShownDiff(target.value, file.target))?.target
  }
  async function refresh() {
    const current = next()
    busy.value = true
    try {
      const result = await readRepository(count.value, scope.value)
      if (!current()) return
      reconcile(result)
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
    try {
      const result = await api.gitBar.commit({ hash })
      if (current())
        selection.value = {
          hash,
          read: result.ok ? { kind: 'read', details: result } : { kind: 'failed', reason: result.reason }
        }
    } catch (error) {
      if (!current()) return
      reportError('Commit im Kontrollzentrum lesen', error)
      selection.value = { hash, read: { kind: 'failed', reason: 'git' } }
    }
  }
  function more() {
    count.value = Math.min(MAX_HISTORY_COMMITS, count.value + HISTORY_PAGE)
    void refresh()
  }
  async function filterHistory(value: HistoryScope) {
    scope.value = { ...value }
    count.value = HISTORY_PAGE
    await refresh()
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
  watch([() => checkout.checkout, () => branch.branch], refresh, { immediate: true })
  const sidebar = useGitWorkingStore()
  watch(
    () => sidebar.read,
    (read) => {
      if (read.kind === 'read' && JSON.stringify(read.state.changes) !== JSON.stringify(working.value?.changes))
        void refresh()
    }
  )
  useDomEvent('window', 'focus', () => void refresh())
  return {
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
