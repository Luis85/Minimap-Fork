/**
 * Die Handler der Operationen `git.*` (git/08) über den Fragen aus `src/main/git/git-reading.ts`; hier steht nur die Form
 * der Antwort. Fenster, CLI und Agenten kommen alle durch das Tor hierher.
 */
import type { CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { GIT_READ_REASONS } from '../../../../shared/git/git-bar'
import type { gitOperations } from '../../../../shared/plugins/git/operations'
import { callerScope, type OperationHandlers } from '../../../agent-api'
import type { Answer, GitReadings } from '../../../git'

/** Der Wert ohne die Marke `ok` der Leiste oder ihr Grund in den Worten des Katalogs. */
function found<T extends object>(answer: Answer<T>) {
  if (answer.ok) return { ok: true as const, value: answer }
  const { reason } = answer
  return { reason: reason === 'outside-scope' ? reason : GIT_READ_REASONS[reason] }
}

/** Dasselbe für eine Frage, deren Eingabe nichts nennt, das fehlen könnte. */
function read<T extends object>(answer: Answer<T>) {
  const said = found(answer)
  if (!('reason' in said)) return said
  return { reason: said.reason === 'not-found' ? GIT_READ_REASONS.git : said.reason }
}

export function gitHandlers({ reading, requirement }: GitReadings): OperationHandlers<typeof gitOperations> {
  const git = ({ caller, scope }: { caller: CallerInEnvironment; scope: { environment: AbsolutePath } }) =>
    reading(scope.environment, caller)
  const scope = callerScope
  return {
    'git.working-state': { scope, run: async (call) => read(await git(call).workingState()) },
    'git.history': {
      scope,
      run: async (call) => read(await git(call).history(call.input.count, call.input.scope))
    },
    'git.show-commit': { scope, run: async (call) => read(await git(call).commit(call.input.hash)) },
    'git.diff': { scope, run: async (call) => found(await git(call).diff(call.input.target)) },
    'git.compare': { scope, run: async (call) => found(await git(call).compare(call.input)) },
    'git.inspect': { scope, run: async (call) => found(await git(call).inspect(call.input.query)) },
    'git.stashes': { scope, run: async (call) => read(await git(call).stashes()) },
    'git.stash-files': { scope, run: async (call) => read(await git(call).stashFiles(call.input)) },
    'git.sync-info': { scope, run: async (call) => read(await git(call).syncInfo()) },
    'git.branches': { scope, run: async (call) => read(await git(call).branches()) },
    'git.discard-preview': {
      scope,
      async run(call) {
        const preview = await git(call).discardPreview(call.input)
        return 'reason' in preview ? preview : { ok: true, value: preview }
      }
    },
    'git.sessions-in-folder': {
      scope,
      async run(call) {
        const listed = await git(call).sessionsInFolder()
        return 'reason' in listed ? listed : { ok: true, value: listed }
      }
    },
    'git.watch-requirement': {
      scope: callerScope,
      open: ({ caller, input, scope: { environment } }) => requirement(environment, caller, input.refresh)
    }
  }
}
