/**
 * Adapter „Leitung zur CLI“ (agenten-zugriff/32): stdin, stdout und die Signale des laufenden Prozesses. Unter Windows
 * hat das Programm der App nur stdin und stdout, wenn es mit Pipes startet; so startet es die CLI (`core-launcher.ts`).
 */
import { createInterface } from 'node:readline'
import type { CoreChannel } from '../ports/core-channel'

export function processCoreChannel(): CoreChannel {
  const lines = createInterface({ input: process.stdin })
  return {
    onLine: (listener) => void lines.on('line', listener),
    onEnd: (listener) => void lines.once('close', listener),
    onSignal: (listener) => void process.on('SIGINT', listener).on('SIGTERM', listener),
    say: (line) => void process.stdout.write(`${line}\n`)
  }
}
