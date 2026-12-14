import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { GitAction, GitActionOutcome, GitActionReason } from '../../../shared/git/git-actions'
import type { GitBarReason } from '../../../shared/git/git-bar'
import type { Stash, StashFiles } from '../../../shared/git/stashes'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { reportError } from '../errors/report-error'
import { normalizeStashMessage, sessionsGuardText, stashLabel } from '../git-bar/stash-rows'
import { latest } from '../util/latest'
import { useDialogsStore } from './dialogs'
import { useGitActionsStore } from './git-actions'
import { useGitBarStore } from './git-bar'
import { useGitWorkingStore } from './git-working'

/** Was die Leiste über die Stashes weiß. */
type StashesRead = { kind: 'reading' } | { kind: 'read'; stashes: Stash[] } | { kind: 'failed'; reason: GitBarReason }

/** Was über die Dateien eines geöffneten Stashes feststeht. */
export type StashFilesRead =
  | { kind: 'reading' }
  | { kind: 'read'; files: StashFiles }
  | { kind: 'failed'; reason: GitBarReason }

/** Grund einer fehlgeschlagenen Stash-Aktion zum Zeigen als Wort (etwa Konflikte). */
interface StashOutcome {
  reason: GitActionReason
  gitMessage?: string | undefined
}

/**
 * „Stashes“ in der Git-Leiste (git-integration/10, I15): Liste der Stashes,
 * geöffneter Stash mit seinen Dateien, und die schreibenden Aktionen Anlegen,
 * Anwenden, Anwenden und entfernen sowie Löschen mit den Rückfragen nach I4/I15.
 */
export const useGitStashesStore = defineStore('git-stashes', () => {
  const read = shallowRef<StashesRead>({ kind: 'reading' })
  const selected = shallowRef<{ hash: string; read: StashFilesRead }>()
  const outcome = shallowRef<StashOutcome>()
  const nextList = latest()
  const nextFiles = latest()

  /** Liest die Stashes neu; der alte Stand bleibt bis zur Antwort. */
  async function load(): Promise<void> {
    const current = nextList()
    let answer: StashesRead
    try {
      const result = await api.gitBar.stashes()
      answer = result.ok ? { kind: 'read', stashes: result.stashes } : { kind: 'failed', reason: result.reason }
    } catch (error) {
      reportError('Stashes der Git-Leiste lesen', error)
      answer = { kind: 'failed', reason: 'git' }
    }
    if (!current()) return
    read.value = answer
    if (
      selected.value &&
      (answer.kind !== 'read' || !answer.stashes.some((one) => one.hash === selected.value?.hash))
    ) {
      selected.value = undefined
    }
  }

  /** Öffnet die Dateien eines Stashes oder schließt sie, wenn er schon offen ist. */
  async function toggleStash(stash: Pick<Stash, 'hash' | 'untracked'>): Promise<void> {
    const current = nextFiles()
    if (selected.value?.hash === stash.hash) {
      selected.value = undefined
      return
    }
    selected.value = { hash: stash.hash, read: { kind: 'reading' } }
    let answer: StashFilesRead
    try {
      const result = await api.gitBar.stashFiles({ hash: stash.hash, untracked: stash.untracked })
      answer = result.ok
        ? { kind: 'read', files: { files: result.files, fileCount: result.fileCount } }
        : { kind: 'failed', reason: result.reason }
    } catch (error) {
      reportError('Dateien eines Stashes lesen', error)
      answer = { kind: 'failed', reason: 'git' }
    }
    if (current()) selected.value = { hash: stash.hash, read: answer }
  }

  /** Legt einen Stash mit optionaler Nachricht an (`stash push -u`). */
  async function create(message?: string): Promise<GitActionOutcome> {
    const actions = useGitActionsStore()
    const bar = useGitBarStore()
    const working = useGitWorkingStore()
    outcome.value = undefined
    const text = message === undefined ? undefined : normalizeStashMessage(message)
    const action: GitAction = text ? { kind: 'stash-push', message: text } : { kind: 'stash-push' }
    const result = await actions.run(action)
    if (result.ok) {
      if (bar.collapsed.includes('stashes')) bar.toggleSection('stashes')
      void Promise.all([load(), working.load()])
    } else {
      outcome.value = { reason: result.reason, gitMessage: result.gitMessage }
    }
    return result
  }

  /** Fragt bei laufenden Sessions im Ordner nach, bevor ein Stash Dateien ändert (I4). */
  async function guardStashSessions(stash: Stash, kind: 'stash-apply' | 'stash-pop'): Promise<boolean> {
    const actions = useGitActionsStore()
    if (!actions.needsGuard({ kind, index: stash.index })) return true
    const sessions = await actions.sessionsInFolder()
    if (sessions.length === 0) return true
    const texts = m().gitStashes
    return useDialogsStore().confirm({
      title: kind === 'stash-apply' ? texts.applyQuestion(stash.index) : texts.popQuestion(stash.index),
      body: sessionsGuardText(sessions),
      action: kind === 'stash-apply' ? texts.apply : texts.pop,
      name: 'git-stash-guard'
    })
  }

  /** Wendet einen Stash an (`stash-apply` oder `stash-pop`); fragt bei Sessions im Ordner nach (I4). */
  async function applyOrPop(stash: Stash, kind: 'stash-apply' | 'stash-pop'): Promise<GitActionOutcome> {
    if (!(await guardStashSessions(stash, kind))) return { ok: false, reason: 'cancelled' }
    outcome.value = undefined
    const result = await useGitActionsStore().run({ kind, index: stash.index })
    if (!result.ok) {
      outcome.value = { reason: result.reason, gitMessage: result.gitMessage }
    } else if (kind === 'stash-pop' && selected.value?.hash === stash.hash) {
      selected.value = undefined
    }
    if (result.ok || result.reason === 'conflict') {
      void Promise.all([load(), useGitWorkingStore().load()])
    }
    return result
  }

  const apply = (stash: Stash): Promise<GitActionOutcome> => applyOrPop(stash, 'stash-apply')
  const pop = (stash: Stash): Promise<GitActionOutcome> => applyOrPop(stash, 'stash-pop')

  /** Löscht einen Stash nach deutlicher Rückfrage (I15). */
  async function drop(stash: Stash): Promise<GitActionOutcome> {
    const actions = useGitActionsStore()
    const dialogs = useDialogsStore()
    const texts = m().gitStashes
    const confirmed = await dialogs.confirm({
      title: texts.dropQuestion(stash.index),
      body: texts.dropBody(stash.index, stashLabel(stash)),
      action: texts.dropAction,
      destructive: true,
      name: 'git-stash-drop'
    })
    if (!confirmed) return { ok: false, reason: 'cancelled' }
    outcome.value = undefined
    const result = await actions.run({ kind: 'stash-drop', index: stash.index })
    if (result.ok) {
      if (selected.value?.hash === stash.hash) selected.value = undefined
      void load()
    } else {
      outcome.value = { reason: result.reason, gitMessage: result.gitMessage }
    }
    return result
  }

  function clearOutcome(): void {
    outcome.value = undefined
  }

  /** Die Leiste ist zu: Der Stand verfällt, laufende Antworten zählen nicht mehr. */
  function clear(): void {
    nextList()
    nextFiles()
    read.value = { kind: 'reading' }
    selected.value = undefined
    outcome.value = undefined
  }

  return { read, selected, outcome, load, toggleStash, create, apply, pop, drop, clearOutcome, clear }
})
