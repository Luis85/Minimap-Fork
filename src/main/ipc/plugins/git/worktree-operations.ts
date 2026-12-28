/**
 * Die Handler der Operationen `git.*` zu Worktrees, Prüfung und Einrichtung (git/12) über den Fragen aus
 * `src/main/git/worktree-reading.ts` und den Strömen aus `git-streams.ts`; hier steht nur die Form der Antwort. Fenster,
 * CLI und Agenten kommen alle durch das Tor hierher.
 */
import type { CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { CREDENTIAL_FILE } from '../../../../shared/credential-files'
import {
  MARKDOWN_HEAD_REASONS,
  REMOVE_ENTRIES_READ_REASONS,
  WORKTREE_COMMIT_READ_REASONS,
  WORKTREE_DIFF_READ_REASONS,
  WORKTREE_FOUND_REASONS
} from '../../../../shared/git/worktree-reasons'
import type { gitWorktreeOperations } from '../../../../shared/plugins/git/worktree-operations'
import type { GitStreams, WorktreeReadings } from '../../../git'
import type { HandlersOf } from '../core-operations'

type Said = { ok: true } | { ok: false; reason: string }
/** Diese zwei Gründe heißen überall gleich. */
type Shut = 'outside-scope' | typeof CREDENTIAL_FILE
const isShut = (reason: string): reason is Shut => reason === 'outside-scope' || reason === CREDENTIAL_FILE
/** Die eigenen Gründe einer Antwort, ohne `Shut`. */
type WordOf<Answer> = Answer extends { ok: false; reason: infer Word extends string } ? Exclude<Word, Shut> : never

/** Der Wert oder sein Grund in den Worten des Katalogs (`words`). */
function said<Answer extends Said, Words extends Readonly<Record<WordOf<Answer>, string>>>(
  answer: Answer,
  words: Words
): { ok: true; value: Extract<Answer, { ok: true }> } | { reason: Words[WordOf<Answer>] | Shut } {
  if (answer.ok) return { ok: true, value: answer as Extract<Answer, { ok: true }> }
  const { reason } = answer
  return { reason: isShut(reason) ? reason : words[reason as WordOf<Answer>] }
}

/** Für Fragen, deren Gründe schon die des Katalogs sind. */
function plain<T extends object, Reason extends string>(
  answer: T | { reason: Reason }
): { ok: true; value: T } | { reason: Reason } {
  return 'reason' in answer ? { reason: answer.reason as Reason } : { ok: true, value: answer }
}

/** Das Ziel jeder Frage: die Umgebung des Aufrufers, ohne Fenster. */
const scope = async ({ caller }: { caller: CallerInEnvironment }) => ({
  environment: caller.environment,
  pageIncluded: true
})

interface Asked {
  caller: CallerInEnvironment
  scope: { environment: AbsolutePath }
}

export function worktreeHandlers({
  worktreeReading,
  streams
}: {
  worktreeReading: WorktreeReadings
  streams: Pick<GitStreams, 'branch' | 'checkout' | 'worktrees'>
}): HandlersOf<typeof gitWorktreeOperations> {
  const ask = ({ caller, scope: { environment } }: Asked) => worktreeReading(environment, caller)
  return {
    'git.watch-branch': { scope, open: ({ caller, scope: { environment } }) => streams.branch(environment, caller) },
    'git.watch-checkout': {
      scope,
      open: ({ caller, scope: { environment } }) => streams.checkout(environment, caller)
    },
    'git.watch-worktrees': {
      scope,
      open: ({ caller, signal, scope: { environment } }) => streams.worktrees(environment, caller, signal)
    },
    'git.worktree-details': {
      scope,
      run: async (call) => said(await ask(call).details(call.input.path), WORKTREE_FOUND_REASONS)
    },
    'git.worktree-commit': {
      scope,
      run: async (call) =>
        said(await ask(call).commit(call.input.worktree, call.input.hash), WORKTREE_COMMIT_READ_REASONS)
    },
    'git.worktree-diff': {
      scope,
      run: async (call) => said(await ask(call).diff(call.input), WORKTREE_DIFF_READ_REASONS)
    },
    'git.review-diff': { scope, run: async (call) => plain(await ask(call).reviewDiff(call.input)) },
    'git.worktree-text': { scope, run: async (call) => plain(await ask(call).reviewText(call.input)) },
    'git.file-review': { scope, run: async (call) => plain(await ask(call).fileReview(call.input)) },
    'git.markdown-head': {
      scope,
      async run(call) {
        const answer = await ask(call).markdownHead(call.input.path)
        if (!('reason' in answer)) return { ok: true, value: answer }
        const { reason } = answer
        return { reason: isShut(reason) ? reason : MARKDOWN_HEAD_REASONS[reason] }
      }
    },
    'git.setup-approval': { scope, run: async (call) => ({ ok: true, value: ask(call).setupApproval() }) },
    'git.clean-up-preview': {
      scope,
      run: async (call) => said(await ask(call).cleanUpPreview(call.input.path), WORKTREE_FOUND_REASONS)
    },
    'git.remove-entries-preview': {
      scope,
      run: async (call) => said(await ask(call).removeEntriesPreview(), REMOVE_ENTRIES_READ_REASONS)
    }
  }
}
