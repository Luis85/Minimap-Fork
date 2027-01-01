/**
 * Baustein „Beenden“: lässt eine Session im Hintergrund mit `claude stop`
 * aufhören. Die Unterhaltung bleibt. `claude attach` weckt eine gestoppte
 * Session wieder auf. Darum trennt die App erst ihr eigenes `attach` und hängt
 * sich währenddessen nicht neu an.
 */
import { stripVTControlCharacters } from '../../shared/terminal/vt-control'
import type { StopPhase } from '../../shared/session-progress'
import { messages } from '../../shared/i18n/current'
import { timeOperation } from '../../shared/util/timing'
import { Failed } from '../../shared/failure'
import type { AttachId } from '../ports/claude-cli'
import type { ListedNow } from '../../shared/sessions/listed-activity'
import type { StopSessionResult } from '../../shared/session'
import type { SessionId } from '../../shared/brands'

import type { StopDependencies } from '../quit'
/**
 * Beendet die Session, die unter genau dieser ID läuft. `stopped: false`: Die
 * geprüfte ID läuft nicht mehr. Scheitert das Beenden, steht der Grund im
 * Ergebnis: `busy` (das `attach` endete nicht), `elsewhere` (nicht im
 * Hintergrund), `cli-failed` (`claude stop`).
 */
export function stopRunning(
  deps: StopDependencies,
  sessionId: SessionId,
  progress: (phase: StopPhase) => void = () => {},
  justChecked?: ListedNow
): Promise<StopSessionResult> {
  // Läuft schon ein Beenden der Session, gilt dessen Ergebnis.
  return deps.terminals.stopSession(sessionId, () =>
    halt(deps, sessionId, progress, justChecked).finally(() => {
      deps.forgetLocation(sessionId)
      deps.schedulePush()
    })
  )
}

function detach(deps: StopDependencies, sessionId: SessionId, progress: (phase: StopPhase) => void) {
  if (deps.mayStop && !deps.mayStop(sessionId))
    return { kind: 'busy', message: messages().failures.rename.changing } as const
  progress('disconnecting')
  return timeOperation('sessions:stop.detach', async () => {
    await deps.pushNow()
    if (deps.mayStop && !deps.mayStop(sessionId))
      return { kind: 'busy', message: messages().failures.rename.changing } as const
    return deps.confirmForce
      ? deps.terminals.closeTerminal(sessionId, deps.confirmForce)
      : deps.terminals.closeTerminal(sessionId)
  })
}

async function halt(
  deps: StopDependencies,
  sessionId: SessionId,
  progress: (phase: StopPhase) => void,
  justChecked: ListedNow | undefined
): Promise<StopSessionResult> {
  if (deps.terminals.isDirectTerminal?.(sessionId)) {
    const failure = await detach(deps, sessionId, progress)
    return failure ? { ok: false, failure } : { ok: true, stopped: true }
  }
  let listed = justChecked
  // Ohne Attach kann `stop` direkt auf die frische Abfrage folgen. Nach einem
  // Trennen wird der Ort erneut abgefragt, damit kein alter Stand gilt.
  if (listed?.location !== 'background' || !listed.attachId || deps.terminals.hasTerminalWork(sessionId)) {
    const failure = await detach(deps, sessionId, progress)
    if (failure) return { ok: false, failure }
    progress('verifying')
    listed = await timeOperation('sessions:stop.verify', () => deps.listedAfresh(sessionId))
  }
  if (!listed) return { ok: true, stopped: false }
  const { location, attachId } = listed
  // Nur im Hintergrund. Eine Session in einem Terminal beendet die App nie.
  if (location !== 'background' || !attachId) {
    return { ok: false, failure: { kind: 'elsewhere', message: messages().failures.common.notInBackground } }
  }
  progress('stopping')
  return stopBackground(deps, sessionId, attachId)
}

async function stopBackground(
  deps: StopDependencies,
  sessionId: SessionId,
  attachId: AttachId
): Promise<StopSessionResult> {
  if (deps.mayStop && !deps.mayStop(sessionId))
    return { ok: false, failure: { kind: 'busy', message: messages().failures.rename.changing } }
  const ended = deps.stopping?.(sessionId)
  const result = await cliStop(deps, attachId)
  if (!result.ok || !ended) return result
  for (let count = 0; count < 12; count++) {
    if (ended()) return result
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  return ended() ? result : { ok: false, failure: { kind: 'busy', message: messages().failures.stop.unresponsive } }
}

/**
 * `claude stop` für die kurze ID; scheitert er, `cli-failed` mit seiner Ausgabe. Lässt sich der Aufruf nicht
 * zusammensetzen, kommt der Grund des Startdiensts mit seinem Wort (cli-aufrufe/08).
 */
async function cliStop(deps: StopDependencies, attachId: AttachId): Promise<StopSessionResult> {
  let ran
  try {
    ran = await timeOperation('sessions:stop.cli', () => deps.cli.stop(attachId))
  } catch (error) {
    if (error instanceof Failed) return { ok: false, failure: error.failure }
    throw error
  }
  const { stdout, stderr, exitCode } = ran
  if (exitCode === 0) return { ok: true, stopped: true }
  // Farben und andere Steuerfolgen gehören nicht in die Meldung (B11).
  const output = stripVTControlCharacters(`${stderr}${stdout}`).trim()
  const message = `${messages().failures.common.commandFailed('claude stop', exitCode)}\n${output}`
  return { ok: false, failure: { kind: 'cli-failed', message } }
}
