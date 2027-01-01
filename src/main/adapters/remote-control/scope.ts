/** Was eine Anfrage vom Handy mitbringt, und wie sie antwortet; gemeinsam für Lesen (`reads.ts`) und Aufträge (`orders.ts`). */
import type { RemoteChat } from '../../ports/remote-control'
import type { DraftCards } from './draft-cards'
import type { pairing } from './pairing'
import type { Outcomes } from './outcomes'

export type Devices = ReturnType<typeof pairing>
export type Finish = (status: number, data?: string | Buffer, kind?: string) => void
/**
 * Was nach einem 202 weiterläuft: Dieselbe Frage desselben Geräts holt es ab, statt von vorn zu lesen (remote-control/373).
 * Das Ergebnis ist eine Funktion: Was das Gerät davon sehen darf, zählt erst beim Abholen.
 */
export type Unfetched = Map<string, Promise<() => unknown>>
export interface RequestScope {
  token: string
  chat: RemoteChat
  devices: Devices
  finish: Finish
  patienceMs: number
  /** Zugang, seine Rechte in diesem Moment und die Adresse, für `unfetched`: Nach einem Entzug passt Fertiges nicht mehr (remote-control/398). */
  asked(): string
  unfetched: Unfetched
  outcomes: Outcomes
  cards: DraftCards
  /** Die Fassung der Seite, die der Server ausliefert. */
  version: string
  allowed(): boolean
}

/** Der Wert, oder nichts, wenn er nach `patienceMs` nicht da ist; die Arbeit läuft weiter. */
export async function soon<T>({ patienceMs }: RequestScope, work: Promise<T>): Promise<{ value: T } | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), patienceMs)
  })
  try {
    return await Promise.race([work.then((value) => ({ value })), late])
  } finally {
    clearTimeout(timer)
  }
}

/** So lange wartet Fertiges darauf, dass das Handy noch einmal fragt; länger wäre es alt. */
const UNFETCHED_MS = 3_000

/** Lässt `work` für die nächste gleiche Frage liegen. Was niemand abholt, verfällt; ein Fehler gilt nur dem, der ihn abholt. */
export function leave({ unfetched }: RequestScope, asked: string, work: Promise<() => unknown>): void {
  unfetched.set(asked, work)
  const forget = () => {
    setTimeout(() => {
      if (unfetched.get(asked) === work) unfetched.delete(asked)
    }, UNFETCHED_MS).unref()
  }
  void work.then(forget, forget)
}

/** Unterbrechen darf, wer Sessions starten oder laufende bedienen darf. */
export const mayInterrupt = ({ devices, token }: RequestScope) => devices.controls(token) || devices.starts(token)

/** Antwortet mit dem Gelesenen. Der Zugang kann während des Lesens enden: Dann geht nichts davon hinaus. */
export function reply({ allowed, finish }: RequestScope, value: unknown) {
  if (!allowed()) return finish(401)
  if (value === undefined) return finish(404)
  finish(200, JSON.stringify(value), 'application/json')
}
