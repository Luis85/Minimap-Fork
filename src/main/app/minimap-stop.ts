/**
 * `minimap stop` in der CLI (agenten-zugriff/33, ADR 0059): bittet den Kern aus `minimap serve` an der Tür um sein Ende.
 * Hält ihn etwas (E263), nennt der Befehl den Grund, und nichts endet. Er setzt nie etwas durch; das tut nur ein zweites
 * Strg+C im Terminal von `minimap serve`.
 *
 * Die Antwort kommt, bevor der Kern endet. Der Befehl wartet danach, bis die Tür zu ist: Der nächste Befehl findet dann
 * `app-not-running`, und `minimap serve` kann wieder starten.
 */
import { cliOutput, type CliOutput } from '../../shared/agent-api/cli-face'
import { doorReplyOfAsked, doorStopRequest, stopCauseOf } from '../../shared/agent-api/door-frames'
import { doorListRequest } from '../../shared/agent-api/door-list'
import type { AgentDoorClient } from '../ports/agent-api-door'
import { ownRefusal, type Words } from './own-command'

interface StopParts {
  /** Die Tür des Profils, nie die aus `MINIMAP_AGENT_DOOR`: Die kann einem anderen gehören. */
  door: AgentDoorClient
  /** So lange darf der Kern bis zum Ende brauchen; seine Schritte haben selbst Grenzen (`quit-flow.ts`). */
  closedWithinMs?: number
}

const LOOK_AGAIN_MS = 100
const ASK_WITHIN_MS = 1_000

/** Wartet, bis niemand mehr an der Tür antwortet. */
async function closed(door: AgentDoorClient, withinMs: number): Promise<boolean> {
  const until = performance.now() + withinMs
  while (performance.now() < until) {
    const asked = await door.ask(doorListRequest({}), { signal: AbortSignal.timeout(ASK_WITHIN_MS) })
    if ('reason' in asked && asked.reason === 'app-not-running') return true
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
  }
  return false
}

export async function runStop({ door, closedWithinMs = 30_000 }: StopParts, words: Words): Promise<CliOutput> {
  const asked = await door.ask(doorStopRequest())
  const reply = doorReplyOfAsked(asked)
  if (!reply.ok) {
    // Auch ein Grund aus einer anderen Fassung der App bekommt sein Wort und seinen Exitcode.
    const cause = stopCauseOf(asked)
    return cliOutput(reply, false, words, cause && [words.causes[cause]])
  }
  if (!(await closed(door, closedWithinMs))) return ownRefusal('stop-timeout', words)
  return { stdout: `${words.stop.done}\n`, stderr: '', exitCode: 0 }
}
