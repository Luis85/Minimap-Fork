/**
 * Die gelesenen Quellen eines Imports, je Halter höchstens eine (workflow-board/76). Ihre Texte liegen im Worker des
 * Planers; hier steht, wann er sie loslässt. Was nach dem Ende des Halters oder der Umgebung erst fertig gelesen ist,
 * wird sofort frei.
 */
import type { Refused } from '../../shared/file-problem'
import type { Disposable } from '../ports/disposable'
import type { PlannerSource } from '../ports/import-planner'

/** Wer eine Quelle hält, als Kennung. Zwei Fenster sind zwei Halter: Keiner gibt dem anderen etwas frei. */
type ImportHolder = string

/** Wessen Quelle, ihr voller Pfad und wie dieser Halter sie liest. */
interface SourceOf<O extends Opened, R extends string> {
  holder: ImportHolder
  source: string
  read(): Promise<O | Refused<R>>
}

interface Opened {
  source: string
  planned: PlannerSource
}

interface Reading<O extends Opened, R extends string> {
  source: string
  answer?: Promise<O | Refused<R>>
}

/** Was ein Halter hat: die gelesene Quelle und die, die er gerade liest. */
interface Place<O extends Opened, R extends string> {
  held?: O | undefined
  reading?: Reading<O, R> | undefined
}

interface HeldSources<O extends Opened, R extends string> extends Disposable {
  /** Liest neu; gelingt es, ersetzt die Quelle die vorige des Halters. */
  open(ref: SourceOf<O, R>): Promise<O | Refused<R>>
  /** Die gehaltene Quelle, sonst neu gelesen. */
  take(ref: SourceOf<O, R>): Promise<O | Refused<R>>
  /**
   * Ein Import mit dieser Quelle: Gibt der Halter sie inzwischen frei, bleibt sie bis zu seinem Ende. Hat er
   * geschrieben (kein `reason`), wird sie danach frei.
   */
  importing<Ran extends object>(ref: SourceOf<O, R>, run: (opened: O) => Promise<Ran>): Promise<Ran | Refused<R>>
  /** Liest neu, nur für diesen einen Aufruf: Danach ist die Quelle frei, und niemand hält sie. */
  once<Answer>(ref: Pick<SourceOf<O, R>, 'read'>, run: (opened: O) => Promise<Answer>): Promise<Answer | Refused<R>>
  release(holder: ImportHolder): void
}

export function createHeldSources<O extends Opened, R extends string>(): HeldSources<O, R> {
  const places = new Map<ImportHolder, Place<O, R>>()
  /** Mit diesen Quellen läuft gerade ein Import. */
  const used = new Set<O>()
  let ended = false

  const letGo = (opened: O | undefined): void => {
    if (opened && !used.has(opened)) opened.planned.release()
  }

  async function readInto(place: Place<O, R>, { holder, read }: SourceOf<O, R>, reading: Reading<O, R>) {
    const current = () => !ended && places.get(holder) === place && place.reading === reading
    try {
      const opened = await read()
      if ('reason' in opened) return opened
      if (!current()) letGo(opened)
      else {
        const previous = place.held
        place.held = opened
        letGo(previous)
      }
      return opened
    } finally {
      if (current()) place.reading = undefined
      if (places.get(holder) === place && !place.held && !place.reading) places.delete(holder)
    }
  }

  function open(ref: SourceOf<O, R>): Promise<O | Refused<R>> {
    const place = places.get(ref.holder) ?? {}
    places.set(ref.holder, place)
    const reading: Reading<O, R> = { source: ref.source }
    place.reading = reading
    const answer = readInto(place, ref, reading)
    reading.answer = answer
    return answer
  }

  async function take(ref: SourceOf<O, R>): Promise<O | Refused<R>> {
    const { held, reading } = places.get(ref.holder) ?? {}
    if (reading?.source === ref.source && reading.answer) return reading.answer
    return held?.source === ref.source ? held : open(ref)
  }

  /** Der Import ist vorbei: Hat er geschrieben oder hält sie niemand mehr, ist die Quelle frei. */
  function done(holder: ImportHolder, opened: O, written: boolean): void {
    used.delete(opened)
    const place = places.get(holder)
    const held = place?.held === opened
    if (held && !written) return
    if (place && held) {
      place.held = undefined
      if (!place.reading) places.delete(holder)
    }
    opened.planned.release()
  }

  return {
    open,
    take,
    async once({ read }, run) {
      const opened = await read()
      if ('reason' in opened) return opened
      // Endete die Umgebung beim Lesen, antwortet der Planer wie bei jeder Quelle, die er nicht mehr hält.
      if (ended) opened.planned.release()
      else used.add(opened)
      try {
        return await run(opened)
      } finally {
        if (used.delete(opened)) opened.planned.release()
      }
    },
    async importing(ref, run) {
      // Ohne Warten vorgemerkt: Gibt der Halter eine gehaltene Quelle gleich darauf frei, bleibt sie dem Import.
      const { held } = places.get(ref.holder) ?? {}
      const opened = held?.source === ref.source ? held : await take(ref)
      if ('reason' in opened) return opened
      used.add(opened)
      let written = false
      try {
        const ran = await run(opened)
        written = !('reason' in ran)
        return ran
      } finally {
        done(ref.holder, opened, written)
      }
    },
    release(holder) {
      const place = places.get(holder)
      places.delete(holder)
      letGo(place?.held)
    },
    dispose() {
      ended = true
      const held = [...places.values()].flatMap((place) => place.held ?? [])
      for (const opened of new Set([...used, ...held])) opened.planned.release()
      places.clear()
    }
  }
}
