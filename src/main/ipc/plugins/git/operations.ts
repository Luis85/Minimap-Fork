/**
 * Die Handler der Operationen `git.*` (git/08) über den Fragen aus `src/main/git/git-reading.ts`; hier steht nur die Form
 * der Antwort. Fenster, CLI und Agenten kommen alle durch das Tor hierher.
 */
import type { Caller, CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { CREDENTIAL_FILE } from '../../../../shared/credential-files'
import { GIT_READ_REASONS } from '../../../../shared/git/git-bar'
import type { gitOperations } from '../../../../shared/plugins/git/operations'
import type { Answer, GitReadings } from '../../../git'
import type { HandlersOf } from '../core-operations'

/** Der Wert ohne die Marke `ok` der Leiste oder ihr Grund in den Worten des Katalogs. */
function found<T extends object>(answer: Answer<T>) {
  if (answer.ok) return { ok: true as const, value: answer }
  const { reason } = answer
  return { reason: reason === 'outside-scope' || reason === CREDENTIAL_FILE ? reason : GIT_READ_REASONS[reason] }
}

/** Dasselbe für eine Frage, deren Eingabe nichts nennt, das fehlen könnte. */
function read<T extends object>(answer: Answer<T>) {
  const said = found(answer)
  if (!('reason' in said)) return said
  return { reason: said.reason === 'not-found' ? GIT_READ_REASONS.git : said.reason }
}

/** Das Ziel jeder Frage: die Umgebung des Aufrufers, ohne Fenster. */
const scope = async <By extends Caller>({
  caller
}: {
  caller: By
}): Promise<{ environment: By['environment']; pageIncluded: boolean }> => ({
  environment: caller.environment,
  pageIncluded: true
})

export function gitHandlers({ reading, requirement }: GitReadings): HandlersOf<typeof gitOperations> {
  const git = ({
    caller,
    scope: { environment }
  }: {
    caller: CallerInEnvironment
    scope: { environment: AbsolutePath }
  }) => reading(environment, caller)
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
      scope,
      open: ({ caller, input, scope: { environment } }) => requirement(environment, caller, input.refresh)
    }
  }
}
