/**
 * `minimap serve` in der CLI (agenten-zugriff/31, 32): startet das Programm der App ohne Fenster und bleibt mit
 * ihm im Vordergrund. Der einzige Befehl der CLI, der etwas startet.
 *
 * Ablauf: Antwortet die Tür dieses Profils schon, läuft der Kern, und der Befehl endet mit 0. Sonst startet er den Kern
 * als Kind, meldet als Wort, sobald er bereit ist, und endet mit ihm. Strg+C geht als Zeile an den Kern, nie als
 * Signal: Der baut geordnet ab, oder er sagt, dass noch etwas läuft, und läuft weiter. Stirbt die CLI, endet die
 * Eingabe des Kerns, und er beendet sich selbst (`serve-core.ts`).
 *
 * Scheitert der Start, nennt sie einen Grund aus einer geschlossenen Menge (`ServeReason`): `app-not-found` mit
 * Exitcode 4, alles andere mit 1.
 */
import { CORE_STOP_LINE, readCoreEvent, type CoreEvent } from '../../shared/agent-api/core-events'
import { cliOutput, type CliOutput, type cliWordsOf } from '../../shared/agent-api/cli-face'
import { REASON_EXIT_CODES } from '../../shared/agent-api/define-operation'
import { refusedReply } from '../../shared/agent-api/door-frames'
import { doorListRequest } from '../../shared/agent-api/door-list'
import type { AgentDoorClosedReason } from '../../shared/agent-api/door-state'
import type { AgentDoorClient } from '../ports/agent-api-door'
import type { CoreEnd, CoreLauncher, CoreProcess } from '../ports/core-launcher'

type Words = ReturnType<typeof cliWordsOf>

/** Warum `minimap serve` keinen Kern hat; die Wörter stehen in `agentCli.reasons`. */
type ServeReason = 'app-not-found' | 'start-failed' | 'start-timeout' | 'core-ended' | AgentDoorClosedReason

export interface ServeParts {
  launcher: CoreLauncher
  /** Die Tür des Profils, in dem der Kern startet; nie die aus `MINIMAP_AGENT_DOOR`, die kann einem anderen gehören. */
  door: AgentDoorClient
  /** Die Signale der CLI: Strg+C und SIGTERM. */
  signals: Pick<NodeJS.EventEmitter, 'on' | 'off'>
  /** Schreibt sofort, nicht erst am Ende des Befehls. */
  say: { out(text: string): void; error(text: string): void }
  /** So lange darf der Kern bis „bereit“ brauchen; das Ziel sind 5 s (A26). Tests kürzen. */
  readyWithinMs?: number
  /** So lange darf ein Kern, der nicht bereit wurde, danach noch geordnet enden. */
  endWithinMs?: number
}

/** So lange wartet die Frage, ob schon ein Kern läuft. */
const ASK_WITHIN_MS = 5_000

/** Läuft in diesem Profil schon ein Kern? Auch einer, der die Frage annimmt und nicht antwortet, hält die Instanz. */
async function coreRuns(door: AgentDoorClient): Promise<boolean> {
  const asked = await door.ask(doorListRequest({}), { signal: AbortSignal.timeout(ASK_WITHIN_MS) })
  return 'reply' in asked || asked.reason !== 'app-not-running'
}

/** Der Grund als Wort. `errors`: was das Programm sagte, bevor es ohne „bereit“ endete, etwa dass eine Anzeige fehlt. */
function refused(reason: ServeReason, words: Words, errors = ''): CliOutput {
  const { stderr } = cliOutput(refusedReply(reason), false, words)
  const detail = errors.trim()
  return {
    stdout: '',
    stderr: detail ? `${stderr}${detail}\n` : stderr,
    exitCode: REASON_EXIT_CODES[reason === 'app-not-found' ? 'absent' : 'other']
  }
}

/** Was die CLI über den Kern weiß, während er läuft. */
interface Watched {
  ready: boolean
  /** Der Nutzer hat ihn um sein Ende gebeten. */
  stopping: boolean
  failed?: 'start-timeout' | AgentDoorClosedReason
}

/** Sagt ein Ereignis des Kerns als Wort und merkt sich, was am Ende zählt. */
function heard(event: CoreEvent | undefined, watched: Watched, say: ServeParts['say'], words: Words): void {
  if (event?.event === 'ready') {
    watched.ready = true
    say.out(`${words.serve.ready}\n`)
    if (event.server === 'off') say.error(`${words.reasons['server-disabled'] ?? 'server-disabled'}\n`)
  } else if (event?.event === 'busy') {
    watched.stopping = false
    say.error(`${words.serve.busy}\n`)
  } else if (event) watched.failed = event.reason
}

/** Wartet auf das Ende des Kerns; wird er nicht rechtzeitig bereit, bittet sie ihn darum und setzt es dann durch. */
async function endOf(core: CoreProcess, watched: Watched, parts: ServeParts): Promise<CoreEnd> {
  const { signals, readyWithinMs = 30_000, endWithinMs = 5_000 } = parts
  let forced: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    watched.stopping = true
    core.send(CORE_STOP_LINE)
  }
  const late = setTimeout(() => {
    if (watched.ready) return
    watched.failed ??= 'start-timeout'
    core.send(CORE_STOP_LINE)
    forced = setTimeout(() => core.kill(), endWithinMs)
  }, readyWithinMs)
  signals.on('SIGINT', stop)
  signals.on('SIGTERM', stop)
  try {
    return await core.ended
  } finally {
    clearTimeout(late)
    clearTimeout(forced)
    signals.off('SIGINT', stop)
    signals.off('SIGTERM', stop)
  }
}

/** Der Befehl von der Frage nach einem laufenden Kern bis zu dessen Ende. */
export async function runServe(parts: ServeParts, words: Words): Promise<CliOutput> {
  const already = { stdout: `${words.serve.running}\n`, stderr: '', exitCode: 0 }
  if (await coreRuns(parts.door)) return already
  const watched: Watched = { ready: false, stopping: false }
  const core = await parts.launcher.launch((line) => heard(readCoreEvent(line), watched, parts.say, words))
  if ('reason' in core) return refused(core.reason, words)
  const { code, errors } = await endOf(core, watched, parts)
  if (watched.failed) return refused(watched.failed, words)
  if (code === 0 && (watched.ready || watched.stopping)) return { stdout: '', stderr: '', exitCode: 0 }
  if (watched.ready) return refused('core-ended', words)
  // Ohne „bereit“ zu Ende: Ein anderer Start war schneller und hält die Instanz, oder der Kern startet hier nicht.
  return (await coreRuns(parts.door)) ? already : refused('start-failed', words, errors)
}
