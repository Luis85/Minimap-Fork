/**
 * Das Leistungsprotokoll (remote-control/516): Solange es an ist, steht alle fünf Sekunden eine Zeile in
 * `performance.log`, neben `main.log` und mit denselben Grenzen. Der Prozess misst sich selbst, darum gibt es die Werte
 * auf jedem System gleich.
 *
 * - `load`: Anteil der Zeit, in der der Hauptthread rechnete, in Prozent.
 * - `pauseMs`: die längste Zeit, in der er seit der vorigen Zeile nichts anderes tun konnte; so lange wartet ein Handy.
 * - `memoryMb`, `freeMb`: was der Hauptprozess belegt und was der Rechner noch frei hat.
 * - `chats`: wie viele Chats gerade arbeiten.
 *
 * Nur Zahlen, keine Namen oder Inhalte. Welcher Vorgang bremst, sagt die Aufzeichnung (`recording.ts`).
 */
import { freemem } from 'node:os'
import type { Disposable } from '../ports/disposable'

const BEAT_MS = 250
const EVERY_MS = 5_000
const MB = 1024 * 1024

const processVitals = {
  now: () => performance.now(),
  /** Rechenzeit nur des Hauptthreads. */
  threadMs() {
    const { user, system } = process.threadCpuUsage()
    return (user + system) / 1_000
  },
  memory: () => process.memoryUsage.rss(),
  free: () => freemem()
}

interface PerformanceLogParts {
  write(sample: Record<'load' | 'memoryMb' | 'freeMb' | 'chats' | 'pauseMs', number>): void
  /** Wie viele Chats gerade arbeiten. */
  chats(): number
  vitals?: typeof processVitals
}

export interface PerformanceLog extends Disposable {
  /** Schaltet es ein oder aus; doppelt schadet nicht. */
  turn(on: boolean): void
}

export function createPerformanceLog({ write, chats, vitals = processVitals }: PerformanceLogParts): PerformanceLog {
  let timer: ReturnType<typeof setInterval> | undefined

  function start(): void {
    let from = vitals.now()
    let cpu = vitals.threadMs()
    let beat = from
    let pause = 0
    timer = setInterval(() => {
      const now = vitals.now()
      pause = Math.max(pause, now - beat - BEAT_MS)
      beat = now
      if (now - from < EVERY_MS) return
      const used = vitals.threadMs()
      write({
        load: Math.round(((used - cpu) / (now - from)) * 100),
        memoryMb: Math.round(vitals.memory() / MB),
        freeMb: Math.round(vitals.free() / MB),
        chats: chats(),
        pauseMs: Math.round(pause)
      })
      from = now
      cpu = used
      pause = 0
    }, BEAT_MS)
    timer.unref()
  }
  function stop(): void {
    clearInterval(timer)
    timer = undefined
  }
  return {
    turn(on) {
      if (!on) stop()
      else if (!timer) start()
    },
    dispose: stop
  }
}
