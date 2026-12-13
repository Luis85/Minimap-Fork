import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { GitAction, GitActionReason } from '../../../shared/git/git-actions'
import { m } from '../composables/use-i18n'
import { cleanMessage, lastCommitPushed } from '../git-bar/commit-rules'
import { useDialogsStore } from './dialogs'
import { useGitActionsStore } from './git-actions'
import { useGitCheckoutStore } from './git-checkout'
import { useGitHistoryStore } from './git-history'
import { useGitSyncStore } from './git-sync'
import { useGitWorkingStore } from './git-working'

/** Der Schritt, der scheiterte; das Feld nennt ihn mit dem Grund als Wort. */
export type CommitStep = 'stage' | 'unstage' | 'commit' | 'amend' | 'push'

export interface CommitFailure {
  step: CommitStep
  reason: GitActionReason
  /** Git's erste Zeile, nur zum Zeigen (Tooltip). */
  gitMessage?: string | undefined
}

/**
 * Vormerken und Commit in der Git-Leiste (git-integration/05, I10): die
 * Nachricht im Commit-Feld, ＋ und − an Dateien, Commit, Amend und „Commit &
 * Push“. Jede Aktion läuft über `useGitActionsStore().run` ohne Rückfrage nach
 * Sessions (I4); danach liest die Leiste neu. Ein Scheitern steht als Wort im
 * Feld (`failure`), nie als Ausnahme. Amend auf einem gepushten Commit fragt
 * vorher (I22).
 */
export const useGitCommitStore = defineStore('git-commit', () => {
  const actions = useGitActionsStore()
  const working = useGitWorkingStore()
  const history = useGitHistoryStore()
  const sync = useGitSyncStore()
  const checkout = useGitCheckoutStore()
  const dialogs = useDialogsStore()

  /** Die Nachricht im Feld; sie bleibt, bis ein Commit oder Amend gelingt. */
  const message = ref('')
  const failure = shallowRef<CommitFailure>()
  const busy = computed(() => actions.running !== undefined)

  /** Führt die Aktion aus, liest danach neu und merkt ein Scheitern; `true`, wenn sie gelang. */
  async function step(name: CommitStep, action: GitAction, rereadHistory: boolean): Promise<boolean> {
    failure.value = undefined
    const result = await actions.run(action)
    void working.load()
    if (rereadHistory) void history.load()
    if (result.ok) return true
    failure.value = { step: name, reason: result.reason, gitMessage: result.gitMessage }
    return false
  }

  /** ＋ an einer Datei oder „Alle vormerken“: ganze Dateien (`git add`). */
  async function stage(paths: string[]): Promise<boolean> {
    return paths.length > 0 && step('stage', { kind: 'stage', paths }, false)
  }

  /** − an einer Datei oder „Alle zurücknehmen“ (`git restore --staged`). */
  async function unstage(paths: string[]): Promise<boolean> {
    return paths.length > 0 && step('unstage', { kind: 'unstage', paths }, false)
  }

  /** „Commit (n)“: mit der Nachricht; danach ist das Feld leer und der Verlauf liest neu. */
  async function commit(): Promise<boolean> {
    const text = cleanMessage(message.value)
    if (text === undefined) return false
    const done = await step('commit', { kind: 'commit', message: text }, true)
    if (done) message.value = ''
    return done
  }

  /**
   * Der Push nach „Commit & Push“ über denselben Push-Ablauf wie der Kopf
   * (git-integration/08: Upstream, Terminal, „Force Push“). Scheitert er,
   * bleibt der Commit, und Leiste und Feld sagen das.
   */
  async function pushAfterCommit(): Promise<boolean> {
    const ok = await sync.push({ afterCommit: true })
    if (!ok && sync.failure) {
      failure.value = { step: 'push', reason: sync.failure.reason, gitMessage: sync.failure.gitMessage }
    }
    return ok
  }

  /** „Commit & Push“: erst der Commit, nur wenn er gelang der Push. */
  async function commitAndPush(): Promise<boolean> {
    return (await commit()) && pushAfterCommit()
  }

  /** Der Betreff des letzten Commits für die Rückfrage, wenn der Verlauf ihn kennt. */
  function lastSubject(): string | undefined {
    return history.read.kind === 'read' ? history.read.history.line[0]?.subject : undefined
  }

  /**
   * „Letzten Commit ändern (Amend)“: Nachricht und vorgemerkte Dateien; ohne
   * Nachricht bleibt die alte. Ist der Commit schon gepusht, fragt es vorher:
   * Danach geht Push nur als „Force Push“ (I10, I22).
   */
  async function amend(): Promise<boolean> {
    if (lastCommitPushed(checkout.checkout)) {
      const texts = m().gitCommit.amendPushed
      const confirmed = await dialogs.confirm({
        title: texts.title,
        body: texts.body(lastSubject()),
        action: texts.action,
        destructive: true,
        name: 'amend-question'
      })
      if (!confirmed) return false
    }
    const text = cleanMessage(message.value)
    const done = await step('amend', text === undefined ? { kind: 'amend' } : { kind: 'amend', message: text }, true)
    if (done) message.value = ''
    return done
  }

  return { message, failure, busy, stage, unstage, commit, commitAndPush, amend }
})
