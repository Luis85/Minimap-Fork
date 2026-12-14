import type { AbsolutePath, SessionId } from '../../shared/brands'
import { stripVTControlCharacters } from '../../shared/terminal/vt-control'
import { Failed, failureOf } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import { timeOperation } from '../../shared/util/timing'
import type { StartPhase } from '../../shared/session-progress'
import type { AttachId, Backgrounded, StartInput } from '../ports/claude-cli'
import type { RunInTerminal, NewSessionDependencies } from './new-session'
import {
  backgroundedAttachId,
  bypassDisclaimerArguments,
  commandNames,
  newSessionArguments
} from '../../shared/claude/claude-cli'

/** Zusätzliche Umgebungsvariablen für `claude`, etwa die des Worktrees. */
type ExtraEnvironment = Readonly<Record<string, string>> | undefined

/** So oft schaut die App nach, ob der Hinweis zu `bypassPermissions` bestätigt ist. */
const BYPASS_POLL_MS = 250

/**
 * Vor einem Start mit `bypassPermissions` im Terminal: `claude --bg` verlangt
 * den bestätigten Hinweis, zeigt ihn aber nie selbst, auch nicht in einem
 * Terminal. Darum fragt die App erst ohne Terminal. Verlangt Claude Code den
 * Hinweis, zeigt es ihn interaktiv im Terminal; sobald der Nutzer bestätigt,
 * beendet die App diesen Prozess, und der Start geht weiter.
 *
 * Gibt die Session zurück, wenn sie schon ohne Terminal startete. `undefined`:
 * Der Start geht im Terminal weiter, etwa weil der Ordner noch bestätigt werden muss.
 */
async function confirmBypassDisclaimer(
  run: RunInTerminal,
  { cli, data }: Pick<NewSessionDependencies, 'cli' | 'data'>,
  input: StartInput,
  cwd: string,
  env: ExtraEnvironment
): Promise<Backgrounded | undefined> {
  try {
    return await cli.startInBackground(input, cwd, env)
  } catch (error) {
    // Etwas anderes, etwa der Ordner: Der Start im Terminal fragt danach.
    if (failureOf(error).kind !== 'bypass-disclaimer') return undefined
  }
  const accepted = new AbortController()
  const timer = setInterval(() => {
    if (data.bypassDisclaimerAccepted()) accepted.abort()
  }, BYPASS_POLL_MS)
  try {
    await run(bypassDisclaimerArguments, cwd, accepted.signal, env)
  } finally {
    clearInterval(timer)
  }
  if (!data.bypassDisclaimerAccepted()) {
    throw new Failed('cli-failed', messages().failures.newSession.bypassDeclined)
  }
  return undefined
}

/** Wie `startInBackground`, aber im Terminal: Rückfragen beantwortet der Nutzer dort. */
async function runInTerminal(
  run: RunInTerminal,
  dependencies: Pick<NewSessionDependencies, 'cli' | 'data'>,
  input: StartInput,
  cwd: string,
  env: ExtraEnvironment
): Promise<Backgrounded> {
  if (input.permissionMode === 'bypassPermissions') {
    const started = await confirmBypassDisclaimer(run, dependencies, input, cwd, env)
    if (started) return started
  }
  const args = newSessionArguments(input)
  const { stdout, exitCode } = await run(args, cwd, undefined, env)
  const attachId = exitCode === 0 ? backgroundedAttachId(stdout, true) : undefined
  if (!attachId) {
    throw new Failed('ended-in-terminal', messages().failures.newSession.endedInTerminal(commandNames.start, exitCode))
  }
  return { attachId, output: stripVTControlCharacters(stdout) }
}

export async function launch(
  dependencies: NewSessionDependencies,
  filled: StartInput,
  cwd: AbsolutePath,
  env: ExtraEnvironment,
  {
    progress,
    viaTerminal,
    accepted
  }: { progress: (phase: StartPhase) => void; viaTerminal: RunInTerminal | undefined; accepted: (id: AttachId) => void }
): Promise<{ sessionId: SessionId; attachId: AttachId; cwd: AbsolutePath }> {
  const { platform, cli, data, sessionIdOf } = dependencies
  if (dependencies.canLaunch && !(await dependencies.canLaunch()))
    throw new Failed('gone', messages().failures.common.launchDenied)
  progress('launching')
  const launchedAt = Date.now()
  const { attachId, output } = await timeOperation('sessions:start.cli', () =>
    viaTerminal ? runInTerminal(viaTerminal, dependencies, filled, cwd, env) : cli.startInBackground(filled, cwd, env)
  )
  accepted(attachId)
  // Die App führt jede Session unter ihrer vollen ID.
  const text = messages().failures.newSession
  progress('discovering')
  if (platform.id === 'win32') {
    const found = await timeOperation('sessions:start.job-state', () =>
      data.startedSessionId(attachId, cwd, launchedAt)
    )
    if (found) return { sessionId: found, attachId, cwd }
  }
  const sessionId = await timeOperation('sessions:start.identify', () => sessionIdOf(attachId)).catch(
    (error: unknown) => {
      throw new Failed('cli-failed', `${text.listFailed(attachId)}\n${String(error)}`)
    }
  )
  if (!sessionId) throw new Failed('cli-failed', `${text.notListed(attachId)}\n${output}`)
  return { sessionId, attachId, cwd }
}
