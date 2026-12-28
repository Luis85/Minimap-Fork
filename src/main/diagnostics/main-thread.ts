/**
 * Der Wächter des Hauptthreads (remote-control/313): Bleibt der Hauptprozess länger als eine Sekunde blockiert, wartet
 * so lange jede Anfrage, auch die vom Handy. Dann steht im Protokoll eine Zeile `main-thread.blocked`:
 *
 * - `ms`: wie lange nichts anderes lief, bis zu `BEAT_MS` zu viel.
 * - `cpuMs`: Rechenzeit des Prozesses darin. Viel weniger als `ms` heißt: Er wartete, etwa auf die Platte.
 * - `during`: welche benannten Vorgänge liefen, zuerst der mit der längsten Arbeit am Stück. Nur Namen aus dem Code,
 *   nie Inhalte oder Pfade. Ist die Liste leer, war es Arbeit, die noch niemand benennt.
 *
 * Er misst mit einem Zeitgeber: Kommt der zu spät dran, war der Thread so lange belegt. Vorgänge benennen Router, Tor der
 * Agenten-API und Zusammenbau (`named`); die Fachmodule wissen nichts davon.
 */
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import { rateLimit } from './rate-limit'
import type { MethodOf } from './request-context'

const BEAT_MS = 250
/** Ab dieser Lücke zwischen zwei Schlägen steht es im Protokoll. */
const BLOCKED_MS = 1_000
/** Eine so lange Lücke fast ohne Rechenzeit ist ein Rechner, der schlief. */
const ASLEEP_MS = 10_000
const ASLEEP_SHARE = 0.01
const MOST_NAMES = 5
const LINES_PER_MINUTE = 10

interface Work {
  name: string
  /** Bis zur Rückgabe am Stück, bei einem Promise also bis zu seinem ersten Warten. */
  atOnce: number
}

const processClock = {
  now: () => performance.now(),
  cpuMs() {
    const { user, system } = process.cpuUsage()
    return (user + system) / 1_000
  }
}

export function createMainThreadWatch(log: Pick<Logger, 'warn'>, clock = processClock) {
  const running = new Set<Work>()
  /** Was seit dem letzten Schlag endete. */
  let ended: Work[] = []
  const limit = rateLimit(LINES_PER_MINUTE, 60_000)

  function during<T>(name: string, run: () => T): T {
    const work: Work = { name, atOnce: 0 }
    const began = clock.now()
    const end = () => {
      if (running.delete(work)) ended.push(work)
    }
    running.add(work)
    let result: T
    try {
      result = run()
    } catch (error) {
      end()
      throw error
    } finally {
      work.atOnce = clock.now() - began
    }
    if (result instanceof Promise) result.then(end, end)
    else end()
    return result
  }

  /** Die Namen der Vorgänge seit dem letzten Schlag, jeder einmal. */
  function names(): string[] {
    const works = [...ended, ...running].toSorted((a, b) => b.atOnce - a.atOnce)
    return [...new Set(works.map(({ name }) => name))].slice(0, MOST_NAMES)
  }

  function report(ms: number, cpuMs: number): void {
    if (ms <= BLOCKED_MS || (ms >= ASLEEP_MS && cpuMs < ms * ASLEEP_SHARE)) return
    const { allowed, droppedBefore } = limit.take(clock.now())
    if (!allowed) return
    log.warn('main-thread.blocked', {
      ms: Math.round(ms),
      cpuMs: Math.round(cpuMs),
      during: names(),
      ...(droppedBefore > 0 && { skipped: droppedBefore })
    })
  }

  return {
    /** Führt `run` als Vorgang `name` aus und gibt das Ergebnis unverändert weiter; ein Promise zählt bis zu seinem Ende. */
    during,
    /** Das Teil, dessen genannte Methoden als Vorgang mit diesem Namen laufen. Alles andere bleibt, wie es ist. */
    named<T extends object>(part: T, methods: Partial<Record<MethodOf<T>, string>>): T {
      const watched: T = { ...part }
      for (const [method, name] of Object.entries<string | undefined>(methods)) {
        const original: unknown = Reflect.get(part, method)
        if (typeof original !== 'function' || name === undefined) continue
        Object.assign(watched, {
          [method]: (...args: unknown[]): unknown => during(name, () => Reflect.apply(original, part, args))
        })
      }
      return watched
    },
    start(): Disposable {
      let at = clock.now()
      let cpu = clock.cpuMs()
      const timer = setInterval(() => {
        const [now, used] = [clock.now(), clock.cpuMs()]
        report(now - at, used - cpu)
        at = now
        cpu = used
        ended = []
      }, BEAT_MS)
      timer.unref()
      return { dispose: () => clearInterval(timer) }
    }
  }
}

export type MainThreadWatch = ReturnType<typeof createMainThreadWatch>
