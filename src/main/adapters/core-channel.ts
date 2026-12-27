/**
 * Adapter „Leitung zur CLI“ (agenten-zugriff/32): stdin, stdout und die Signale des laufenden Prozesses. Unter Windows
 * hat das Programm der App nur stdin und stdout, wenn es mit Pipes startet; so startet es die CLI (`core-launcher.ts`).
 * `process.stdin` taugt dort trotzdem nicht: Woher die Eingabe kommt, entscheidet `core-input.ts`.
 */
import { CORE_LINE_MAX } from '../../shared/agent-api/core-events'
import type { CoreChannel } from '../ports/core-channel'
import type { PlatformId } from '../ports/host-platform'
import { boundedLines } from './bounded-lines'
import { cliInput } from './core-input'

export function processCoreChannel(system: PlatformId): CoreChannel {
  const stdin = cliInput(system)
  stdin.setEncoding('utf8')
  // Ein Lesefehler beendet die Eingabe wie ihr Ende; `close` folgt auf beides.
  stdin.on('error', () => {})
  // Ist die CLI fort, ist es auch ihre Pipe für stderr. Ohne Zuhörer wäre der nächste Schreibfehler eine Ausnahme; für
  // stdout hört `logUncaught` zu.
  process.stderr.on('error', () => {})
  return {
    onLine: (listener) => void stdin.on('data', boundedLines(CORE_LINE_MAX, listener)),
    onEnd(listener) {
      let ended = false
      const end = (): void => {
        if (ended) return
        ended = true
        listener()
      }
      stdin.once('end', end).once('close', end)
    },
    onSignal(listener) {
      const stop = (): void => listener('stop')
      process.on('SIGINT', stop).on('SIGTERM', stop)
      process.on('SIGHUP', () => listener('hangup'))
    },
    say: (line) => void process.stdout.write(`${line}\n`)
  }
}
