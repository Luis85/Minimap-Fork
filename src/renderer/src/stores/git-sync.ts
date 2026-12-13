import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { GitActionOutcome, GitActionReason, PullMode, VisibleAction } from '../../../shared/git/git-actions'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { reportError } from '../errors/report-error'
import { remoteChoice, sessionGuardBody } from '../git-bar/sync-rules'
import { latest } from '../util/latest'
import { useDialogsStore } from './dialogs'
import { useGitActionsStore } from './git-actions'
import { useGitCheckoutStore } from './git-checkout'
import { useGitHistoryStore } from './git-history'
import { useGitWorkingStore } from './git-working'

/** Scheitern eines sichtbaren Sync-Schritts für die Zeile unter dem Kopf. */
export interface SyncFailure {
  action: VisibleAction
  reason: GitActionReason
  gitMessage?: string | undefined
  /** Push nach „Commit & Push“ scheiterte: der Commit blieb bestehen. */
  commitKept?: boolean | undefined
}

/** Offene Remote-Auswahl für den ersten Push ohne Upstream bei mehreren Remotes (I14). */
export interface RemotePicker {
  branch: string
  remotes: string[]
  preferred: string
}

/** Nahtstelle für Ticket 09: übernimmt Pull bei `diverged` (Dialog „Mergen / Rebasen / Abbrechen“). */
export type DivergedHandler = () => Promise<boolean>

/**
 * Fetch, Pull und Push in der Git-Leiste (git-integration/08, I4–I8, I14, I22):
 * läuft nur auf Klick, nie im Hintergrund; merkt Stand des letzten Fetch und
 * Remotes; fragt vor Pull nach laufenden Sessions (I4); setzt beim ersten Push
 * den Upstream (I14); fragt bei abgewiesenem Push nach „Force Push“ (`--force-with-lease`,
 * I5, I22). Für Ticket 09 bietet `setDivergedHandler` und `pullMode` eine klare Nahtstelle.
 */
export const useGitSyncStore = defineStore('git-sync', () => {
  const actions = useGitActionsStore()
  const working = useGitWorkingStore()
  const history = useGitHistoryStore()
  const checkout = useGitCheckoutStore()
  const dialogs = useDialogsStore()

  const fetchedAt = ref<number | null>(null)
  const remotes = ref<string[]>([])
  const failure = shallowRef<SyncFailure>()
  const remotePicker = shallowRef<RemotePicker>()
  let resolveRemote: ((remote: string | undefined) => void) | undefined
  let divergedHandler: DivergedHandler | undefined
  const nextInfo = latest()

  /** Liest Zeitpunkt des letzten Fetch und Remotes (rein lesend, kein Fetch). */
  async function loadSyncInfo(): Promise<void> {
    const current = nextInfo()
    try {
      const answer = await api.gitBar.syncInfo()
      if (!current() || !answer.ok) return
      fetchedAt.value = answer.fetchedAt
      remotes.value = answer.remotes
    } catch (error) {
      reportError('Sync-Stand der Git-Leiste lesen', error)
    }
  }

  function reloadAfterSync(): void {
    void working.load()
    void history.load()
    void loadSyncInfo()
  }

  function clearFailure(): void {
    failure.value = undefined
  }

  function recordFailure(
    action: VisibleAction,
    result: Extract<GitActionOutcome, { ok: false }>,
    commitKept?: boolean
  ): void {
    if (result.reason === 'cancelled') return
    failure.value = {
      action,
      reason: result.reason,
      gitMessage: result.gitMessage,
      ...(commitKept ? { commitKept: true } : {})
    }
  }

  /** Fragt bei laufenden Sessions im Ordner nach, wenn die Aktion Arbeitsdateien ändert (I4). */
  async function guardSessions(action: VisibleAction): Promise<boolean> {
    if (!actions.needsGuard(action)) return true
    const sessions = await actions.sessionsInFolder()
    if (sessions.length === 0) return true
    const texts = m().gitSync.pullSessions
    return dialogs.confirm({
      title: texts.title,
      body: sessionGuardBody(sessions),
      action: texts.action,
      name: 'git-pull-sessions'
    })
  }

  /** Öffnet den Remote-Dialog für `push -u` bei mehreren Remotes (I14). */
  function pickRemote(branch: string, list: string[], preferred: string): Promise<string | undefined> {
    return new Promise((resolve) => {
      resolveRemote = resolve
      remotePicker.value = { branch, remotes: list, preferred }
    })
  }

  function chooseRemote(remote: string): void {
    const finish = resolveRemote
    resolveRemote = undefined
    remotePicker.value = undefined
    finish?.(remote)
  }

  function cancelRemote(): void {
    const finish = resolveRemote
    resolveRemote = undefined
    remotePicker.value = undefined
    finish?.(undefined)
  }

  /** Nahtstelle für Ticket 09: registriert den Ablauf nach `diverged` beim Pull. */
  function setDivergedHandler(handler: DivergedHandler | undefined): void {
    divergedHandler = handler
  }

  /** Fetch nur auf Klick (I7), ohne Session-Rückfrage (I4). */
  async function fetch(): Promise<boolean> {
    failure.value = undefined
    const action: VisibleAction = { kind: 'fetch' }
    const result = await actions.run(action)
    reloadAfterSync()
    if (!result.ok) recordFailure(action, result)
    return result.ok
  }

  /** Pull mit gegebenem Modus (`ff-only`, `merge`, `rebase`); auch für Ticket 09. */
  async function pullMode(mode: PullMode, skipGuard = false): Promise<GitActionOutcome> {
    failure.value = undefined
    const action: VisibleAction = { kind: 'pull', mode }
    if (!skipGuard && !(await guardSessions(action))) return { ok: false, reason: 'cancelled' }
    const result = await actions.run(action)
    reloadAfterSync()
    return result
  }

  /** Pull: spult vor (`ff-only`, I8); bei `diverged` übernimmt Ticket 09 oder die Leiste nennt den Grund. */
  async function pull(): Promise<boolean> {
    const result = await pullMode('ff-only')
    if (result.ok) return true
    if (result.reason === 'diverged' && divergedHandler) return divergedHandler()
    recordFailure({ kind: 'pull', mode: 'ff-only' }, result)
    return false
  }

  /** Erster Push ohne Upstream (`push -u`, I14): direkt bei einem Remote, sonst nach Wahl. */
  async function pushWithUpstream(branch: string, afterCommit?: boolean): Promise<boolean> {
    const choice = remoteChoice(remotes.value)
    const remote = choice.kind === 'direct' ? choice.remote : await pickRemote(branch, choice.remotes, choice.preferred)
    if (!remote) return false
    const action: VisibleAction = { kind: 'push-upstream', remote, branch }
    const result = await actions.run(action)
    reloadAfterSync()
    if (!result.ok) recordFailure(action, result, afterCommit)
    return result.ok
  }

  /** Rückfrage nach abgewiesenem Push (I5, I22): Knopf „Force Push“ führt `--force-with-lease` aus. */
  async function offerForcePush(
    upstream: string | null,
    rejected: Extract<GitActionOutcome, { ok: false }>,
    afterCommit?: boolean
  ): Promise<boolean> {
    const texts = m().gitSync.forcePush
    const confirmed = await dialogs.confirm({
      title: texts.title,
      body: texts.body(upstream ?? undefined, checkout.checkout?.behind ?? 0),
      action: texts.action,
      destructive: true,
      name: 'git-force-push'
    })
    if (!confirmed) {
      recordFailure({ kind: 'push' }, rejected, afterCommit)
      return false
    }
    const action: VisibleAction = { kind: 'force-push' }
    const result = await actions.run(action)
    reloadAfterSync()
    if (!result.ok) recordFailure(action, result, afterCommit)
    return result.ok
  }

  /** Push (auch aus „Commit & Push“): setzt Upstream bei Bedarf (I14), bietet „Force Push“ bei Abweisung (I5, I22). */
  async function push(options: { afterCommit?: boolean } = {}): Promise<boolean> {
    failure.value = undefined
    const state = working.read.kind === 'read' ? working.read.state : undefined
    if (state?.branch && state.upstream === null) return pushWithUpstream(state.branch, options.afterCommit)

    const action: VisibleAction = { kind: 'push' }
    const result = await actions.run(action)
    reloadAfterSync()
    if (result.ok) return true
    if (result.reason === 'no-upstream' && state?.branch) return pushWithUpstream(state.branch, options.afterCommit)
    if (result.reason === 'rejected') return offerForcePush(state?.upstream ?? null, result, options.afterCommit)
    recordFailure(action, result, options.afterCommit)
    return false
  }

  function clear(): void {
    nextInfo()
    fetchedAt.value = null
    remotes.value = []
    failure.value = undefined
    cancelRemote()
  }

  return {
    fetchedAt,
    remotes,
    failure,
    remotePicker,
    loadSyncInfo,
    clearFailure,
    chooseRemote,
    cancelRemote,
    setDivergedHandler,
    fetch,
    pull,
    pullMode,
    push,
    clear
  }
})
