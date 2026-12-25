/** Aus den Zahlen des Prozesses je Kennzahl ein Wort und daraus das Wort für das Ganze. Kein Punktwert, keine Bewertung einzelner Agenten. */
import type { Process } from './prozess.ts'
import { isKnown, type Limit, type Word, wordAbove, wordFor, worst } from './prozess-schwellen.ts'
import type { Spot, Spread } from './prozess-spuren.ts'
import { HOUR } from './zahlen.ts'

export type MetricId =
  | 'user'
  | 'review'
  | 'severe'
  | 'rework'
  | 'lead'
  | 'departments'
  | 'build'
  | 'fix'
  | 'release'
  | 'transfer'
  | 'released'
  | 'recheck'

/** Warum es zu einer Kennzahl noch keine Aussage gibt. */
export type Doubt =
  /** Ohne lesbaren Verlauf ist nur bekannt, was jetzt ist. */
  | 'no-history'
  /** Es wartet schon seit vor der Beobachtung; wie lange, ist unbekannt. */
  | 'before-start'
  | 'few-values'
  /** Kein Fachbereich schreibt eine eigene Datei. */
  | 'none-reporting'
  | 'unreadable-report'
  /** Zu sehen ist nichts, aber nicht jede Laufdatei ist zu lesen: Dort könnte es stehen. */
  | 'missing-source'
  | 'future-report'

export interface Metric {
  id: MetricId
  word: Word
  doubt?: Doubt | undefined
  /** Es wartet nichts; das ist in Ordnung, aber kein Beleg, dass etwas fließt. */
  empty?: boolean | undefined
  /** Ob sie den Fluss aufhält und darum über das Ganze entscheidet. */
  flow: boolean
}

/** Nie leer, die erste gehört dem Nutzer. */
export type Metrics = readonly [Metric, ...Metric[]]

export interface Health {
  word: Word
  /** Die Kennzahlen, die das Wort bestimmen; leer, wenn es läuft. */
  because: MetricId[]
  /** Was den Fluss aufhalten könnte, aber noch keine Aussage hat. */
  open: MetricId[]
  /** Es wartet zwar nichts zu lange, aber das belegt nicht, dass etwas fließt. */
  doubt?: 'idle' | 'quiet' | undefined
  /** Fachbereiche, die länger still sind als erlaubt: Von ihnen fehlt vielleicht, was wartet. */
  silent: string[]
}

type Facts = Omit<Process, 'metrics' | 'health' | 'bottleneck'>
type Said = Pick<Metric, 'word' | 'doubt' | 'empty'>

/** Das Wort zum am längsten Wartenden. Reicht seine Wartezeit vor die Beobachtung, ist nur ein schlechtes Wort belegt. */
function waited({ waiting }: Spot, limit: Limit, { now, start }: Facts): Said {
  const [oldest] = waiting
  if (!oldest) return { word: 'läuft', empty: true }
  const word = wordFor((now - oldest.since) / HOUR, limit)
  if (word !== 'läuft' || !oldest.atLeast) return { word }
  return { word: 'noch keine Aussage', doubt: start === undefined ? 'no-history' : 'before-start' }
}

/** Ohne Quelle keine Null: Fehlt eine Laufdatei, ist „es wartet nichts“ nur ungesehen. */
const sourced = (said: Said, isMissing: boolean): Said =>
  isMissing && said.empty ? { word: 'noch keine Aussage', doubt: 'missing-source' } : said

/** Das schlechteste Wort; „läuft“ nur, wenn alle es sagen. */
function together(...said: Said[]): Said {
  const word = worst(said.map((one) => one.word))
  const unknown = said.find((one) => !isKnown(one.word))
  return unknown && (word === 'läuft' || !isKnown(word)) ? unknown : { word, empty: said.every(({ empty }) => empty) }
}

const times = ({ slow, stop }: Limit, factor: number): Limit => ({ slow: slow * factor, stop: stop * factor })

const middle = ({ median }: Spread, limit: Limit): Said =>
  median === undefined ? { word: 'noch keine Aussage', doubt: 'few-values' } : { word: wordFor(median / HOUR, limit) }

function voices({ departments, limits, staleHours }: Facts): Said {
  const limit = times(limits.departments, staleHours)
  const said = departments.flatMap((one): Said[] => {
    if (one.kind === 'reports') return [{ word: wordAbove(one.age / HOUR, limit) }]
    if (one.kind === 'unreadable') return [{ word: 'noch keine Aussage', doubt: 'unreadable-report' }]
    if (one.kind === 'misdated') return [{ word: 'noch keine Aussage', doubt: 'future-report' }]
    return one.kind === 'rests' ? [{ word: 'läuft' }] : []
  })
  return said.length ? together(...said) : { word: 'noch keine Aussage', doubt: 'none-reporting' }
}

function rounds({ rework, limits, start, missing }: Facts): Said {
  if (start === undefined) return { word: 'noch keine Aussage', doubt: 'no-history' }
  if (missing.files && !rework.rounds) return { word: 'noch keine Aussage', doubt: 'missing-source' }
  return { word: wordFor(rework.most?.held ?? 0, limits.rework) }
}

/** Alle Kennzahlen in der Reihenfolge, in der die Seite sie zeigt; die erste ist das Warten auf den Nutzer. */
export function metricsOf(facts: Facts): Metrics {
  const { waits, limits, findings, lead, maxUnreviewed, missing } = facts
  const { length } = waits.review.waiting
  const load = { word: wordAbove(length, times(limits.load, maxUnreviewed)), empty: !length }
  const flow = (id: MetricId, said: Said, isMissing = missing.files): Metric => ({
    id,
    flow: true,
    ...sourced(said, isMissing)
  })
  const beside = (id: MetricId, said: Said): Metric => ({ id, flow: false, ...said })
  return [
    flow('user', waited(waits.user, limits.user, facts)),
    flow('review', together(load, waited(waits.review, limits.review, facts))),
    flow(
      'severe',
      together(waited(findings.p0, limits.p0, facts), waited(findings.p1, limits.p1, facts)),
      missing.findings
    ),
    beside('rework', rounds(facts)),
    beside('lead', middle(lead.checked, limits.lead)),
    beside('departments', voices(facts)),
    flow('build', waited(waits.build, limits.build, facts)),
    flow('fix', waited(waits.fix, limits.fix, facts)),
    flow('release', waited(waits.release, limits.release, facts)),
    flow('transfer', waited(waits.transfer, limits.transfer, facts)),
    beside('released', middle(lead.released, limits.released)),
    beside('recheck', sourced(waited(findings.delivered, limits.recheck, facts), missing.findings))
  ]
}

/** Warum aus „es wartet nichts zu lange“ kein „läuft“ folgt: Es ist nichts da, oder seit Langem ändert niemand etwas. */
function doubtOf(flow: readonly Metric[], { now, last, limits, staleHours }: Facts): Health['doubt'] {
  if (flow.every(({ empty }) => empty)) return 'idle'
  const allowed = times(limits.departments, staleHours)
  return last !== undefined && wordAbove((now - last) / HOUR, allowed) !== 'läuft' ? 'quiet' : undefined
}

/**
 * Das Ganze ist das schlechteste belegte Wort unter den Kennzahlen, die den Fluss aufhalten. Ist überall, wo etwas wartet,
 * noch nichts zu sagen, gilt das auch für das Ganze, ebenso wenn nichts in Arbeit ist oder alle schweigen.
 */
export function healthOf(metrics: readonly Metric[], facts: Facts): Health {
  const flow = metrics.filter((one) => one.flow)
  const isOpen = flow.some((one) => !isKnown(one.word))
  const known = worst(flow.filter((one) => !(isOpen && one.empty)).map((one) => one.word))
  const doubt = known === 'läuft' ? doubtOf(flow, facts) : undefined
  const word = doubt ? 'noch keine Aussage' : known
  const allowed = times(facts.limits.departments, facts.staleHours)
  const ids = (some: readonly Metric[]): MetricId[] => some.map(({ id }) => id)
  return {
    word,
    because: word === 'läuft' || !isKnown(word) ? [] : ids(flow.filter((one) => one.word === word)),
    open: ids(flow.filter((one) => !isKnown(one.word))),
    doubt,
    silent: facts.departments.flatMap((one) =>
      one.kind === 'reports' && wordAbove(one.age / HOUR, allowed) !== 'läuft' ? [one.title] : []
    )
  }
}
