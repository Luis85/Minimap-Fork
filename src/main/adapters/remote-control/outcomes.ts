/**
 * Wie die Aufträge der Geräte ausgingen (remote-control/54). Reißt die Verbindung ab oder dauert es länger, fragt das
 * Handy mit der Kennung des Auftrags nach, statt ihn samt Bildern noch einmal zu schicken; kommt er doch ein zweites Mal
 * an, gilt der erste.
 */
import type { StartProgress, StartStep } from '../../../shared/remote/start-steps'

/** So lange nach seinem Ende lässt sich ein Auftrag noch nachfragen. */
const KEPT_MS = 10 * 60_000

export interface Outcome {
  status: number
  /** Als JSON. */
  data?: string
}

/** Wie weit ein laufender Auftrag ist (remote-control/296). */
export function progressOf() {
  let latest: StartProgress | undefined
  /** Wer auf den nächsten Schritt wartet. */
  let waiting: (() => void)[] = []
  const stopped = new AbortController()
  return {
    /** Das Handy will den Auftrag nicht mehr. */
    cancelled: stopped.signal,
    cancel: () => stopped.abort(),
    latest: () => latest,
    report(progress: StartProgress): void {
      latest = progress
      const woken = waiting
      waiting = []
      for (const wake of woken) wake()
    },
    /** Wartet, bis ein anderer Schritt läuft als `seen`. */
    async past(seen: StartStep): Promise<undefined> {
      while (!latest || latest.running === seen) await new Promise<void>((resolve) => waiting.push(resolve))
    }
  }
}
export type OrderProgress = ReturnType<typeof progressOf>

interface Kept {
  work: Promise<Outcome>
  until: number
  progress?: OrderProgress | undefined
}

export function outcomes(now: () => number = Date.now) {
  const works = new Map<string, Kept>()
  /** Je Gerät: Ein anderes erfährt nichts davon, auch wenn es die Kennung kennt. */
  const keyOf = (token: string, request: string): string => `${token} ${request}`
  function find(token: string, request: string): Promise<Outcome> | undefined {
    for (const [key, { until }] of works) if (now() >= until) works.delete(key)
    return works.get(keyOf(token, request))?.work
  }
  const progressIn = (token: string, request: string) => works.get(keyOf(token, request))?.progress
  /** Wirft die Arbeit, ist offen, was davon geschah: 500. Ein zweiter Aufruf erfährt die Schritte des ersten. */
  function keep(token: string, request: string, work: Promise<Outcome>, progress?: OrderProgress): Promise<Outcome> {
    const entry: Kept = {
      progress: progressIn(token, request) ?? progress,
      work: work.catch((): Outcome => ({ status: 500 })),
      until: Infinity
    }
    works.set(keyOf(token, request), entry)
    void entry.work.then(() => (entry.until = now() + KEPT_MS))
    return entry.work
  }
  return { find, keep, progressIn }
}
export type Outcomes = ReturnType<typeof outcomes>
