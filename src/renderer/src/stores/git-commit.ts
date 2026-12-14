import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { GitAction, GitActionReason } from '../../../shared/git/git-actions'
import type { CommitReview } from '../../../shared/git/working-changes'
import { cleanMessage } from '../git-bar/commit-rules'
import { useGitActionsStore } from './git-actions'
import { useGitHistoryStore } from './git-history'
import { useGitWorkingStore } from './git-working'

/** Der Schritt, der scheiterte; das Feld nennt ihn mit dem Grund als Wort. */
type CommitStep = 'stage' | 'unstage' | 'commit'

interface CommitFailure {
  step: CommitStep
  reason: GitActionReason
  /** Git's erste Zeile, nur zum Zeigen (Tooltip). */
  gitMessage?: string | undefined
}

/** Das Feld gibt genau die angezeigte Vormerkung frei. Push bleibt eine eigene Entscheidung. */
export const useGitCommitStore = defineStore('git-commit', () => {
  const actions = useGitActionsStore()
  const working = useGitWorkingStore()
  const history = useGitHistoryStore()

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

  async function commit(review: CommitReview | undefined): Promise<boolean> {
    const original = message.value
    const text = cleanMessage(original)
    if (text === undefined || !review) return false
    const done = await step('commit', { kind: 'commit', message: text, review }, true)
    if (done && original === message.value) message.value = ''
    return done
  }

  return { message, failure, busy, stage, unstage, commit }
})
