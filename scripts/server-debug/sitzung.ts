/** Der Ablauf der Befehle: andocken, lauschen, messen. Uhr, Prozess und Ausgabe kommen herein, damit Tests nicht warten. */
import type { Call } from './aufruf.ts'
import { reportText, stepText } from './ausgabe.ts'
import { followLog } from './folgen.ts'
import { measurementOf, stepper, type Measurement, type Step } from './messung.ts'
import type { ServerState } from './prozess.ts'
import { entryIn, lastStart, reportOf, stallIn, type LogEntry } from './protokoll.ts'
import { createWatch, LIMITS } from './waechter.ts'

interface Surroundings {
  /** Der Ordner mit `main.log`. */
  logs: string
  read: () => ServerState
  now: () => number
  sleep: (ms: number) => Promise<unknown>
  print: (line: string) => void
}

const STEP_MS = 5_000
const LOOK_MS = 2_000
const MINUTE_MS = 60_000
type Reason = Extract<ServerState, { reason: string }>['reason']
export const MISSING: Record<Reason, string> = {
  'not-running': 'Kein Server läuft auf diesem Profil.',
  'not-measurable': 'Werte des Prozesses gibt es nur unter Linux; es bleibt das Protokoll.'
}

export function sessionOn({ logs, read, now, sleep, print }: Surroundings) {
  /** Neue Einträge des Protokolls seit dem vorigen Aufruf. */
  function newEntries(): () => LogEntry[] {
    const added = followLog(logs)
    return () => added().flatMap((line) => entryIn(line) ?? [])
  }

  return {
    async showState(version: string, entries: readonly LogEntry[]): Promise<void> {
      const step = stepper()
      const first = read()
      step(now(), first)
      if ('reason' in first) print(MISSING[first.reason])
      else {
        await sleep(LOOK_MS)
        print(`Server läuft, Prozess ${first.value.pid}, Stand ${version}`)
        print(stepText(step(now(), read())))
      }
      const start = lastStart(entries)
      print(reportText(reportOf(entries, start), start))
    },

    async listen({ minutes, once, stallMs }: Pick<Call, 'minutes' | 'once' | 'stallMs'>): Promise<void> {
      const watch = createWatch({ ...LIMITS, stallMs })
      const entries = newEntries()
      const step = stepper()
      const until = now() + minutes * MINUTE_MS
      const first = read()
      const isBlind = 'reason' in first && first.reason === 'not-measurable'
      let nextStep = isBlind ? Number.POSITIVE_INFINITY : 0

      function seen(): string[] {
        const at = now()
        if (at < nextStep) return []
        nextStep = at + STEP_MS
        return watch.saw(step(at, read()))
      }
      print(`LAUSCHT höchstens ${minutes} Minuten${isBlind ? `. ${MISSING['not-measurable']}` : ''}`)
      while (now() < until) {
        const said = [...entries().flatMap((entry) => watch.heard(entry) ?? []), ...seen()]
        for (const line of said) print(line)
        if (once && said.length) return
        await sleep(LOOK_MS)
      }
      print('ENDE DER ZEIT')
    },

    async measure(minutes: number): Promise<{ value: Measurement } | { reason: Reason }> {
      const state = read()
      if ('reason' in state) return state
      const entries = newEntries()
      const step = stepper()
      const steps: Step[] = []
      const stalls: { ms: number }[] = []
      const from = now()
      step(from, state)
      while (now() < from + minutes * MINUTE_MS) {
        await sleep(STEP_MS)
        steps.push(step(now(), read()))
        stalls.push(...entries().flatMap((entry) => stallIn(entry) ?? []))
      }
      return { value: measurementOf(steps, stalls, { from, to: now() }) }
    }
  }
}
