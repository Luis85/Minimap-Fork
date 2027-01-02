/**
 * Entscheidet, was ein lauschender Agent erfährt: je Ereignis eine Zeile, Zustände nur an ihrem Anfang und Ende. Rein.
 * Was bekannt und kurz ist, weckt niemanden; es steht weiter im Protokoll.
 */
import { clock, seconds, stallText } from './ausgabe.ts'
import type { Step } from './messung.ts'
import { isProblem, stallIn, textOf, type LogEntry } from './protokoll.ts'

interface Limits {
  /** Ab dieser Dauer meldet er einen Stillstand. */
  stallMs: number
  /** Ab dieser Last, wenn sie `busyForMs` anhält. */
  busyLoad: number
  busyForMs: number
  /** Darunter ist der Speicher knapp. Vorbei ist es erst mit einem Viertel mehr, sonst meldet er im Wechsel. */
  lowMb: number
}
export const LIMITS: Limits = { stallMs: 1_000, busyLoad: 80, busyForMs: 30_000, lowMb: 600 }
const EASED = 1.25

const LIFE: Record<string, (time: string) => string> = {
  'app.start': (time) => `START ${time}`,
  'app.quit': (time) => `ENDE ${time} geordnet`
}

function problemText({ at, level, operation, fields }: LogEntry): string {
  const text = textOf(fields)
  return `${level === 'warn' ? 'WARNUNG' : 'FEHLER'} ${clock(at)} ${operation}${text ? `: ${text}` : ''}`
}

export function createWatch(limits: Limits = LIMITS) {
  /** Lief er schon einmal, seit wir lauschen? Sonst ist er nicht verschwunden, sondern war nie da. */
  let hasSeen = false
  let isAway = false
  let busySince: number | undefined
  let isBusy = false
  let isLow = false

  function ofLoad({ at, load }: Step): string[] {
    if (load === undefined) return []
    if (load < limits.busyLoad) {
      const said = isBusy ? [`LAST VORBEI ${clock(at)} Hauptthread bei ${load} %`] : []
      busySince = undefined
      isBusy = false
      return said
    }
    busySince ??= at
    if (isBusy || at - busySince < limits.busyForMs) return []
    isBusy = true
    return [`LAST ${clock(at)} Hauptthread seit ${seconds(at - busySince)} über ${limits.busyLoad} %`]
  }

  function ofMemory({ at, freeMb }: Step): string[] {
    if (freeMb === undefined) return []
    if (!isLow && freeMb < limits.lowMb) {
      isLow = true
      return [`SPEICHER KNAPP ${clock(at)} noch ${freeMb} MB frei`]
    }
    if (!isLow || freeMb < limits.lowMb * EASED) return []
    isLow = false
    return [`SPEICHER WIEDER FREI ${clock(at)} ${freeMb} MB`]
  }

  return {
    /** Was diese Zeile des Protokolls zu melden gibt. */
    heard(entry: LogEntry): string | undefined {
      const stall = stallIn(entry)
      if (stall) return stall.ms < limits.stallMs ? undefined : `STILLSTAND ${clock(stall.at)} ${stallText(stall)}`
      return isProblem(entry) ? problemText(entry) : LIFE[entry.operation]?.(clock(entry.at))
    },
    /** Was dieser Blick auf den Prozess zu melden gibt. */
    saw(step: Step): string[] {
      if (step.memoryMb === undefined) {
        const said = isAway ? [] : [`${hasSeen ? 'SERVER WEG' : 'KEIN SERVER'} ${clock(step.at)}`]
        isAway = true
        busySince = undefined
        isBusy = false
        return said
      }
      const said = isAway ? [`SERVER DA ${clock(step.at)}`] : []
      isAway = false
      hasSeen = true
      return [...said, ...ofLoad(step), ...ofMemory(step)]
    }
  }
}
