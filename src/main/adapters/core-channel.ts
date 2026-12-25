/**
 * Adapter „Leitung zur CLI“ (agenten-zugriff/32): stdin, stdout und die Signale des laufenden Prozesses. Unter Windows
 * hat das Programm der App nur stdin und stdout, wenn es mit Pipes startet; so startet es die CLI (`core-launcher.ts`).
 */
import { createInterface } from 'node:readline'
import type { CoreChannel } from '../ports/core-channel'

export function processCoreChannel(): CoreChannel {
  const lines = createInterface({ input: process.stdin })
  // Ist die CLI fort, ist es auch ihre Pipe für stderr. Ohne Zuhörer wäre der nächste Schreibfehler eine Ausnahme; für
  // stdout hört `logUncaught` zu.
  process.stderr.on('error', () => {})
  return {
    onLine: (listener) => void lines.on('line', listener),
    onEnd: (listener) => void lines.once('close', listener),
    onSignal(listener) {
      const stop = (): void => listener('stop')
      process.on('SIGINT', stop).on('SIGTERM', stop)
      process.on('SIGHUP', () => listener('hangup'))
    },
    say: (line) => void process.stdout.write(`${line}\n`)
  }
}
