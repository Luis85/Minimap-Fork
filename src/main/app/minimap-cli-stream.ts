/**
 * Ein Strom in der CLI `minimap` (agenten-zugriff/38): Jede Zeile der Tür geht sofort hinaus, nicht erst am Ende, mit
 * `--json` als Hülle, sonst als Wert. Die nächste holt sie erst, wenn die letzte geschrieben ist: Wer langsam liest,
 * bremst so den Strom bis in die App, statt dass sich Zeilen im Programm stauen.
 *
 * - **Strg+C** (und SIGTERM) bestellt ab: Die Verbindung schließt, der Kern meldet den Abonnenten ab, Exitcode 0. Liest
 *   gerade niemand (etwa ein Pager), hielte die angefangene Zeile den Prozess fest: Nach `LEAVE_WITHIN_MS` endet er
 *   trotzdem (STROM-1). Ein zweites Strg+C beendet das Programm wie jedes andere.
 * - **Geht der Leser** (`minimap … | head -1`), merkt das Programm es erst an der nächsten Zeile und bestellt dann ab,
 *   Exitcode 0 (STROM-2). Schweigt der Strom, bleibt der Abonnent bis dahin oder bis Strg+C: Das Ende einer Pipe, in
 *   die es nur schreibt, zeigt Node nicht von selbst.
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
  /** Schreibt sofort nach stdout und wartet, bis es hinaus ist; `false`, wenn der Leser gegangen ist. */
  write(text: string): Promise<boolean>
  signals: Pick<NodeJS.EventEmitter, 'on' | 'off'>
  /** Der Nutzer geht: Was noch nicht hinaus ist, hält das Programm nur noch kurz auf. */
  leave(): void
}

/** So lange hat ein Leser nach Strg+C noch Zeit, die angefangene Zeile abzuholen. */
const LEAVE_WITHIN_MS = 500

/** Was Node an stdout nicht öffentlich macht. */
interface StdoutInternals {
  _handle?: { setBlocking?: (blocking: boolean) => unknown } | null
  _write?: unknown
  _writev?: unknown
}

/**
 * Windows schreibt nach stdout in eine Pipe sonst blockierend: Liest niemand, stünde das ganze Programm und hörte auch
 * Strg+C nicht. Node stellt das an zwei Stellen ein (`lib/net.js`, gelesen und gemessen mit 24.20.0): am Griff, und
 * indem es `_write` an diesem einen Strom durch `fs.writeSync` ersetzt; der Griff allein ändert darum nichts. Ohne die
 * beiden eigenen Felder gilt wieder das Schreiben jeder anderen Pipe. Wo Node sie nicht setzt (macOS, Linux, Datei,
 * Terminal), und ohne den Griff, bleibt alles, wie es ist.
 */
function writeWithoutBlocking(stdout: StdoutInternals): void {
  const { _handle: handle } = stdout
  if (!handle?.setBlocking) return
  handle.setBlocking(false)
  if (!Object.hasOwn(stdout, '_write') || !Object.hasOwn(stdout, '_writev')) return
  delete stdout._write
  delete stdout._writev
}

/** Der Ausgang am laufenden Prozess; `exit` beendet ihn sofort, mit dem Exitcode, der schon feststeht. */
export function processOutlet(
  stdout: Pick<Writable, 'write' | 'on'>,
  signals: StreamOutlet['signals'],
  exit: () => void
): StreamOutlet {
  let heard = false
  return {
    signals,
    leave() {
      // Ohne `ref`: Ist alles geschrieben, endet das Programm von selbst und wartet nicht auf diese Frist.
      setTimeout(exit, LEAVE_WITHIN_MS).unref()
    },
    write(text) {
      if (!heard) {
        // Ein geschlossener Leser (EPIPE) meldet sich auch als Ereignis; ungehört endete das Programm mit einem Wurf.
        stdout.on('error', () => {})
        writeWithoutBlocking(stdout as StdoutInternals)
      }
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
  const leave = () => {
    stop.abort()
    outlet.leave()
  }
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
