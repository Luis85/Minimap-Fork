/**
 * Alle Schwellen der Prozessgesundheit an einer Stelle, jede mit ihrem Grund, dazu die Worte, die sich daraus ergeben.
 * `lauf.json` darf sie je Vorhaben ändern (`processLimits`); die Seite zeigt, welche gelten.
 */
import * as v from 'valibot'
import { isRecord } from '../../src/shared/util/as-object.ts'

export const HOUR = 3_600_000

/** Vom besten zum schlechtesten; „noch keine Aussage“ steht daneben, nicht dazwischen. */
type Known = 'läuft' | 'stockt' | 'steht'
export type Word = Known | 'noch keine Aussage'

export interface Limit {
  /** Ab hier „stockt“. */
  slow: number
  /** Ab hier „steht“. */
  stop: number
}

interface Rule extends Limit {
  /** In Stunden, Runden oder als Vielfaches dessen, was `lauf.json` erlaubt. */
  unit: 'hours' | 'rounds' | 'maxUnreviewed' | 'staleHours'
  /** Warum gerade diese Zahlen. */
  why: string
}

export const LIMITS = {
  build: {
    slow: 6,
    stop: 24,
    unit: 'hours',
    why: 'Ein Paket ist so geschnitten, dass eine Sitzung es an einem halben Tag baut.'
  },
  review: { slow: 2, stop: 8, unit: 'hours', why: 'Das Review läuft neben dem Bau; über Nacht liegen heißt stehen.' },
  load: {
    slow: 1,
    stop: 2,
    unit: 'maxUnreviewed',
    why: 'Mehr ungeprüfte Pakete als erlaubt stauen sich; beim Doppelten holt das Review nicht mehr auf.'
  },
  fix: { slow: 4, stop: 16, unit: 'hours', why: 'Ein Befund ist kleiner als ein Paket und soll zuerst weg.' },
  release: { slow: 4, stop: 12, unit: 'hours', why: 'Drei Urteile lassen sich nebeneinander fällen.' },
  transfer: { slow: 4, stop: 12, unit: 'hours', why: 'Freigegebene Arbeit altert, weil sich das Hauptprojekt bewegt.' },
  user: {
    slow: 2,
    stop: 8,
    unit: 'hours',
    why: 'Eine Antwort passt in eine Pause; über Nacht steht, was daran hängt.'
  },
  p0: { slow: 1, stop: 4, unit: 'hours', why: 'Ein sehr schwerer Befund geht allem anderen vor.' },
  p1: { slow: 4, stop: 16, unit: 'hours', why: 'Ein schwerer Befund hält sein Paket auf wie eine Behebung.' },
  rework: { slow: 3, stop: 5, unit: 'rounds', why: 'Ab der dritten Runde liegt es meist am Schnitt oder am Auftrag.' },
  recheck: { slow: 4, stop: 12, unit: 'hours', why: 'Eine ungeprüfte Behebung ist noch keine.' },
  lead: { slow: 24, stop: 72, unit: 'hours', why: 'Ein Paket soll am nächsten Tag geprüft sein.' },
  released: { slow: 48, stop: 120, unit: 'hours', why: 'Bis zur Freigabe kommen drei Urteile dazu.' },
  departments: {
    slow: 1,
    stop: 3,
    unit: 'staleHours',
    why: 'Wer sich länger nicht meldet als erlaubt, fällt auf; beim Dreifachen ist die Sitzung wohl zu Ende.'
  }
} as const satisfies Record<string, Rule>

export type LimitId = keyof typeof LIMITS
export type Limits = Readonly<Record<LimitId, Limit>>
export const LIMIT_IDS = Object.keys(LIMITS) as LimitId[]

/** Die übrigen festen Zahlen der Rechnung. */
export const RULES = {
  /** So weit zurück reichen Zu- und Abgang. */
  windowHours: 4,
  /** Mit weniger Zeitpunkten gibt es weder Verlauf noch Engpass. */
  fewestMoments: 3,
  /** Kürzer wartet etwas nur im normalen Gang der Dinge; darunter ist nichts ein Engpass. */
  bottleneckHours: 1,
  /** Mit weniger Werten sagt ein Median nichts; dann stehen die Werte selbst da. */
  fewestValues: 3
} as const

const POSITIVE = 'Zahl ab 0'
const positive = v.pipe(v.number(POSITIVE), v.finite(POSITIVE), v.minValue(0, POSITIVE))
const limit = v.pipe(
  v.object({ slow: positive, stop: positive }, 'Objekt mit slow und stop'),
  v.check(({ slow, stop }) => slow <= stop, 'slow höchstens so groß wie stop')
)
type LimitEntries = Record<LimitId, v.NullishSchema<typeof limit, undefined>>
/** `processLimits` in `lauf.json`: je Schwelle beide Grenzen. Eine unbekannte bleibt stehen, und die Seite nennt sie. */
export const limitsSchema = v.looseObject(
  Object.fromEntries(LIMIT_IDS.map((id) => [id, v.nullish(limit)])) as LimitEntries,
  'Objekt'
)
const isLimitId = (key: string): key is LimitId => LIMIT_IDS.some((id) => id === key)

/**
 * Die Schwellen des Vorhabens: `value` ist `processLimits` aus `lauf.json`, etwa `{"review":{"slow":3,"stop":10}}`. Was
 * nicht lesbar ist oder nicht passt, steht in `ignored`; dafür gilt weiter die Vorgabe.
 */
export function limitsFrom(value: unknown): { limits: Limits; ignored: string[] } {
  const limits: Record<LimitId, Limit> = { ...LIMITS }
  if (value === undefined || value === null) return { limits, ignored: [] }
  if (!isRecord(value)) return { limits, ignored: ['processLimits'] }
  const ignored = Object.keys(value).filter((key) => {
    if (value[key] === null || value[key] === undefined) return false
    const read = v.safeParse(limit, value[key])
    if (!read.success || !isLimitId(key)) return true
    limits[key] = read.output
    return false
  })
  return { limits, ignored }
}

/** Das Wort zu einem Wert, in derselben Einheit wie die Schwelle. */
export function wordFor(value: number, { slow, stop }: Limit): Known {
  if (value >= stop) return 'steht'
  return value >= slow ? 'stockt' : 'läuft'
}

/** Mehr als erlaubt, nicht schon genau so viel: So warnt auch die Seite vor ungeprüften Paketen. */
export function wordAbove(value: number, { slow, stop }: Limit): Known {
  if (value > stop) return 'steht'
  return value > slow ? 'stockt' : 'läuft'
}

const RANK: Record<Known, number> = { läuft: 0, stockt: 1, steht: 2 }
export const isKnown = (word: Word): word is Known => word !== 'noch keine Aussage'

/** Das schlechteste Wort, das sich belegen lässt; ohne eines gibt es keine Aussage. */
export const worst = (words: readonly Word[]): Word =>
  words
    .filter(isKnown)
    .reduce<Word>((held, one) => (isKnown(held) && RANK[held] >= RANK[one] ? held : one), 'noch keine Aussage')
