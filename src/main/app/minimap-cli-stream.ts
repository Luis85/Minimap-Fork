/**
 * Ein Strom in der CLI `minimap` (agenten-zugriff/38): Jede Zeile der Tür geht sofort hinaus, nicht erst am Ende, mit
 * `--json` als Hülle, sonst als Wert. Die nächste holt sie erst, wenn die letzte geschrieben ist: Wer langsam liest,
 * bremst so den Strom bis in die App, statt dass sich Zeilen im Programm stauen.
 *
 * - **Strg+C** (und SIGTERM) bestellt ab: Die Verbindung schließt, der Kern meldet den Abonnenten ab, Exitcode 0. Ein
 *   zweites Strg+C beendet das Programm wie jedes andere.
 * - **Liest niemand mehr** (`minimap … | head -1`): ebenso abbestellt, Exitcode 0.
 * - **Endet der Strom von selbst**, ist der Grund die letzte Ausgabe, mit seinem Exitcode wie bei einem Aufruf.
 */
import type { Writable } from 'node:stream'
import { cliOutput, type CliOutput } from '../../shared/agent-api/cli-face'
import type { OperationCatalog } from '../../shared/agent-api/define-operation'
import { doorReplyOfAsked, refusedReply } from '../../shared/agent-api/door-frames'
import { untilAborted } from '../../shared/util/until-aborted'
import type { AgentDoorStreams } from '../ports/agent-api-door'

/** Wohin ein Strom schreibt, und was ihn abbestellt. */
export interface StreamOutlet {
  /** Schreibt sofort nach stdout und wartet, bis es hinaus ist; `false`, wenn niemand mehr liest. */
  write(text: string): Promise<boolean>
  signals: Pick<NodeJS.EventEmitter, 'on' | 'off'>
}

/** Der Ausgang am laufenden Prozess. */
export function processOutlet(stdout: Pick<Writable, 'write' | 'on'>, signals: StreamOutlet['signals']): StreamOutlet {
  let heard = false
  return {
    signals,
    write(text) {
      // Ein geschlossener Leser (EPIPE) meldet sich auch als Ereignis; ungehört endete das Programm mit einem Wurf.
      if (!heard) stdout.on('error', () => {})
      heard = true
      return new Promise((resolve) => stdout.write(text, (error) => resolve(!error)))
    }
  }
}

interface Followed {
  json: boolean
  words: Parameters<typeof cliOutput>[2]
  operations: OperationCatalog
}

/** Abonniert den Strom und gibt ihn aus; das Ergebnis ist, was danach noch auszugeben ist, und der Exitcode. */
export async function followStream(
  door: Partial<AgentDoorStreams>,
  frame: object,
  outlet: StreamOutlet | undefined,
  { json, words, operations }: Followed
): Promise<CliOutput> {
  const quiet: CliOutput = { stdout: '', stderr: '', exitCode: 0 }
  if (!door.subscribe || !outlet) return cliOutput(refusedReply('operation-failed'), json, words, [], operations)
  const stop = new AbortController()
  const leave = () => stop.abort()
  outlet.signals.on('SIGINT', leave)
  outlet.signals.on('SIGTERM', leave)
  try {
    for await (const line of door.subscribe(frame, { signal: stop.signal })) {
      const said = cliOutput(doorReplyOfAsked(line), json, words, [], operations)
      if (said.exitCode !== 0) return said
      // Auch ein Leser, der hängt, hält Strg+C nicht auf.
      if (!(await untilAborted(outlet.write(String(said.stdout)), stop.signal, false))) return quiet
    }
    return quiet
  } finally {
    outlet.signals.off('SIGINT', leave)
    outlet.signals.off('SIGTERM', leave)
  }
}
