/**
 * Was die Seite zum Prozess sagt, fertig als Sätze: Seite, Bericht und Terminal zeigen dieselbe Ansicht und können sich
 * darum nicht widersprechen.
 */
import type { Stage } from './beschriftung.ts'
import type { Process, Voice } from './prozess.ts'
import type { Metric, MetricId } from './prozess-gesundheit.ts'
import { isKnown, type LimitId, LIMIT_IDS, LIMITS, RULES, type Word, worst } from './prozess-schwellen.ts'
import type { Spot, Spread } from './prozess-spuren.ts'
import {
  dative,
  DOUBTS,
  duration,
  gapText,
  limitText,
  moment,
  packs,
  type Phrases,
  phrases,
  spreadText,
  waitedFor,
  WORDS
} from './prozess-worte.ts'
import { HOUR } from './zahlen.ts'

export interface Station {
  stage: Stage
  count: number
  /** Von `count` die, die nach einem Urteil in der Behebung sind; nur bei „gebaut“. */
  fixing: number
  notes: string[]
  neck: boolean
  /** Fehlt, wo nichts zu beurteilen ist. */
  word?: Word | undefined
}

export interface MetricLine {
  id: MetricId
  label: string
  value: string
  details: string[]
  word: Word
  /** Warum es noch keine Aussage gibt. */
  doubt: string
}

interface StageRow {
  stage: Stage
  count: number
  longest: string
  dwell: string
  moved: string
}

export interface ProcessView {
  text: Phrases
  word: Word
  /** Das Wort, wie es dasteht. */
  title: string
  sentence: string
  /** Der Engpass mit Namen und danach, was dort liegt und was hilft; ohne Engpass nur `text`. */
  neck: { name: string; text: string }
  stations: Station[]
  loop: string
  /** Die Wartestelle des Nutzers. */
  user: MetricLine & { count: number; neck: boolean; /** Kennung der ältesten Frage. */ question?: string | undefined }
  /** Die offenen Kennzahlen; mit der des Nutzers höchstens sechs. */
  metrics: MetricLine[]
  /** Eingeklappt. */
  more: MetricLine[]
  rows: StageRow[]
  notes: string[]
  definitions: { label: string; text: string }[]
}

const nameIn = (names: ReadonlyMap<string, string>, id: string): string => names.get(id) ?? id

/** `am längsten 2 Std.`, oder nichts, wenn dort nichts wartet. */
const longest = ({ waiting: [oldest] }: Spot, { now }: Process, t: Phrases): string[] =>
  oldest ? [t.longest(waitedFor(oldest, now))] : []

type Values = Pick<MetricLine, 'value' | 'details'>

function severeOf({ findings, now }: Process, t: Phrases): Values {
  const some = (['p0', 'p1'] as const).filter((id) => findings[id].waiting.length)
  const ages = some.flatMap((id) => {
    const [oldest] = findings[id].waiting
    return oldest ? [t.values.severeOldest[id](waitedFor(oldest, now))] : []
  })
  // Erst das Alter, denn danach richtet sich das Wort; „14 schwer, läuft“ läse sich wie ein Widerspruch.
  const counts = some.map((id) => t.values.severe[id](findings[id].waiting.length)).join(', ')
  return { value: ages.join(', ') || t.values.none, details: counts ? [t.values.severeOpen(counts)] : [] }
}

/** Dass nichts zu lange wartet, heißt nicht, dass nichts Schweres offen ist: Das steht daneben, ohne Alarm. */
function severeSentence({ findings: { p0, p1 }, now }: Process, t: Phrases): string[] {
  const [oldest] = [...p0.waiting, ...p1.waiting].toSorted((a, b) => a.since - b.since)
  return oldest
    ? [t.health.severe(p0.waiting.length + p1.waiting.length, p0.waiting.length, dative(waitedFor(oldest, now)))]
    : []
}

function reworkOf({ rework, names }: Process, t: Phrases): Values {
  const { rounds, held, perPackage, most } = rework
  if (!rounds) return { value: t.values.none, details: [] }
  const middle = !perPackage.median ? [] : [t.values.perPackage(perPackage.median)]
  const top = most ? [t.values.most(nameIn(names.packages, most.id), most.held)] : []
  return { value: t.values.rounds(rounds), details: [t.values.because(held, rounds - held), ...middle, ...top] }
}

const leadOf = (spread: Spread & { unknownStart: number }, t: Phrases): Values => ({
  value: spreadText(spread),
  details: spread.unknownStart ? [t.values.unknownStart(spread.unknownStart)] : []
})

function departmentsOf({ departments }: Process, t: Phrases): Values {
  const of = <K extends Voice['kind']>(kind: K) =>
    departments.filter((one): one is Extract<Voice, { kind: K }> => one.kind === kind)
  const said = (some: readonly Voice[], write: (n: number) => string): string[] =>
    some.length ? [write(some.length)] : []
  const reports = of('reports')
  const unreadable = of('unreadable').map(({ title }) => title)
  const [quiet] = reports.toSorted((a, b) => b.age - a.age)
  const values = [
    ...said(reports, t.values.reporting),
    ...said(of('told'), t.values.told),
    ...said(of('rests'), t.values.resting)
  ]
  return {
    value: values.join(', ') || t.values.none,
    details: [
      ...(quiet ? [t.values.lastReport(quiet.title, duration(quiet.age))] : []),
      ...(unreadable.length ? [t.values.unreadable(unreadable)] : [])
    ]
  }
}

function findingsOf(process: Process, t: Phrases): Values {
  const { open, inWork, delivered, all, done } = process.findings
  const count = (spot: Spot): number => spot.waiting.length
  const [oldest] = delivered.waiting
  return {
    value: t.values.findings(count(open), count(inWork), count(delivered), done),
    details: [...(oldest ? [t.values.recheck(waitedFor(oldest, process.now))] : []), t.moved(all.entered, all.left)]
  }
}

function valuesOf(id: MetricId, process: Process, t: Phrases): Values {
  const { waits, maxUnreviewed, lead } = process
  const queue = (spot: Spot): Values => ({
    value: spot.waiting.length ? packs(spot.waiting.length) : t.values.none,
    details: longest(spot, process, t)
  })
  switch (id) {
    case 'user': {
      const { waiting, dwell } = waits.user
      const answers = dwell.values.length ? [t.answered(spreadText(dwell))] : []
      const value = waiting.length ? t.user(waiting.length) : t.userNone
      return { value, details: [...longest(waits.user, process, t), ...answers] }
    }
    case 'review':
      return { ...queue(waits.review), value: t.values.review(waits.review.waiting.length, maxUnreviewed) }
    case 'severe':
      return severeOf(process, t)
    case 'rework':
      return reworkOf(process, t)
    case 'lead':
      return leadOf(lead.checked, t)
    case 'released':
      return leadOf(lead.released, t)
    case 'departments':
      return departmentsOf(process, t)
    case 'recheck':
      return findingsOf(process, t)
    default:
      return queue(waits[id])
  }
}

/** Worauf ein Paket in einer Stufe wartet. Wo es noch nicht begonnen hat oder schon angekommen ist, wartet nichts. */
const WAITS_IN: Record<Stage, readonly ('build' | 'review' | 'fix' | 'release' | 'transfer')[]> = {
  geplant: [],
  'im Bau': ['build'],
  gebaut: ['review', 'fix'],
  geprüft: ['release'],
  freigegeben: ['transfer'],
  übertragen: []
}

/** Was in „gebaut“ liegt, nach dem, worauf es wartet. */
const splitOf = (process: Process, t: Phrases): string[] =>
  (['review', 'fix'] as const).flatMap((id) => {
    const spot = process.waits[id]
    return spot.waiting.length ? [[t.split[id](spot.waiting.length), ...longest(spot, process, t)].join(', ')] : []
  })

function notesAt(stage: Stage, spot: Spot, process: Process, t: Phrases): string[] {
  const moved = spot.entered || spot.left ? [t.moved(spot.entered, spot.left)] : []
  if (stage === 'gebaut') return [...splitOf(process, t), ...moved]
  return WAITS_IN[stage].length ? [...longest(spot, process, t), ...moved] : moved
}

function stationsOf(process: Process, t: Phrases): Station[] {
  const { stages, waits, metrics, bottleneck } = process
  const slowed = (ids: readonly MetricId[]): Word | undefined => {
    const word = worst(metrics.filter(({ id }) => ids.includes(id)).map((one) => one.word))
    return word === 'stockt' || word === 'steht' ? word : undefined
  }
  return stages.map(({ stage, spot }) => ({
    stage,
    count: spot.waiting.length,
    fixing: stage === 'gebaut' ? waits.fix.waiting.length : 0,
    notes: notesAt(stage, spot, process, t),
    neck: bottleneck.kind === 'found' && WAITS_IN[stage].some((id) => id === bottleneck.at),
    word: slowed(WAITS_IN[stage])
  }))
}

function rowsOf(process: Process, t: Phrases): StageRow[] {
  return process.stages.map(({ stage, spot }) => {
    const [oldest] = spot.waiting
    const { values } = spot.dwell
    const unknown = spot.unknownStart ? [t.unknownDwell(spot.unknownStart)] : []
    const dwell = values.length || !spot.unknownStart ? [spreadText(spot.dwell)] : []
    return {
      stage,
      count: spot.waiting.length,
      // Was angekommen ist, wartet auf nichts mehr.
      longest:
        oldest && stage !== 'übertragen'
          ? `${nameIn(process.names.packages, oldest.id)}, ${waitedFor(oldest, process.now)}`
          : '–',
      dwell: [...dwell, ...unknown].join('; '),
      moved: `${spot.entered} / ${spot.left}`
    }
  })
}

function neckOf({ bottleneck, names, now }: Process, t: Phrases): ProcessView['neck'] {
  if (bottleneck.kind === 'none') return { name: '', text: t.neck.none }
  if (bottleneck.kind === 'few-data') return { name: '', text: t.neck.fewData }
  const { at, count, oldest } = bottleneck
  const { name, what, solve, who } = t.help[at]
  const title = nameIn(at === 'user' ? names.questions : names.packages, oldest.id)
  const text = [what(count, title, dative(waitedFor(oldest, now))), solve(title), t.neck.turn(who)].join(' ')
  return { name: t.neck.found(name), text }
}

function healthSentence(process: Process, lines: readonly MetricLine[], t: Phrases): string {
  const { health, paused, departments, now, last = now } = process
  const { word, because, open, doubt, silent } = health
  const of = (ids: readonly MetricId[]): MetricLine[] => lines.filter(({ id }) => ids.includes(id))
  const holds = of(because).map(({ label }) => label)
  const unread = departments.flatMap((one) => (one.kind === 'unreadable' ? [one.title] : []))
  const isPartly = [open, silent, unread].some(({ length }) => length)
  const fine = isPartly ? t.health.soFar : t.health.fine
  const unknown = { idle: t.health.idle, quiet: t.health.quiet(dative(duration(now - last))) }
  const main = word === 'läuft' ? fine : doubt ? unknown[doubt] : t.health.none
  return [
    holds.length ? t.health.holds(holds) : main,
    ...(word === 'läuft' ? severeSentence(process, t) : []),
    ...(open.length && isKnown(word) ? [t.health.open(of(open).map(({ label }) => label))] : []),
    // Bei einem anderen Wort genügt die Zeile der Fachbereiche; „läuft“ allein wäre zu viel gesagt.
    ...(silent.length && word === 'läuft' ? [t.health.silent(silent)] : []),
    ...(unread.length && word === 'läuft' ? [t.health.unread(unread)] : []),
    ...(paused ? [t.paused] : [])
  ].join(' ')
}

/** Welche Schwellen über eine Kennzahl entscheiden. */
const LIMITS_OF: Partial<Record<MetricId, LimitId[]>> = { review: ['load', 'review'], severe: ['p0', 'p1'] }
const SEVERITY: Partial<Record<LimitId, string>> = { p0: 'P0: ', p1: 'P1: ' }

function definitionsOf(process: Process, t: Phrases): ProcessView['definitions'] {
  const limitsOf = (id: MetricId): string => {
    const ids = LIMITS_OF[id] ?? LIMIT_IDS.filter((one) => one === id)
    return ids
      .map((one) => `${SEVERITY[one] ?? ''}${limitText(one, process.limits[one], process)} ${LIMITS[one].why}`)
      .join(' ')
  }
  return process.metrics.map(({ id }) => ({
    label: t.metrics[id].label,
    text: `${t.metrics[id].means} ${limitsOf(id)}`
  }))
}

function notesOf({ gaps, start, moments, ignoredLimits, now }: Process, t: Phrases): string[] {
  const isShort = start !== undefined && now - start < RULES.windowHours * HOUR
  return [
    ...gaps.map(gapText),
    ...(start === undefined ? [] : [t.window(isShort ? moment(start) : undefined), t.source(moments, moment(start))]),
    ...(ignoredLimits.length ? [t.ignoredLimits(ignoredLimits)] : [])
  ]
}

const OPEN: readonly MetricId[] = ['review', 'severe', 'rework', 'lead', 'departments']

/** Die Ansicht des Prozesses; mit `print` in den Worten des Berichts. */
export function viewOf(process: Process, { print = false } = {}): ProcessView {
  const t = phrases(print)
  const lineOf = ({ id, word, doubt }: Metric): MetricLine => ({
    id,
    label: t.metrics[id].label,
    ...valuesOf(id, process, t),
    word,
    doubt: doubt ? DOUBTS[doubt] : ''
  })
  const [first, ...others] = process.metrics
  const user = lineOf(first)
  const lines = others.map(lineOf)
  const { health, bottleneck, waits, rework } = process
  return {
    text: t,
    word: health.word,
    title: WORDS[health.word],
    sentence: healthSentence(process, [user, ...lines], t),
    neck: neckOf(process, t),
    stations: stationsOf(process, t),
    loop: t.loop(rework.held),
    user: {
      ...user,
      count: waits.user.waiting.length,
      neck: bottleneck.kind === 'found' && bottleneck.at === 'user',
      question: waits.user.waiting[0]?.id
    },
    metrics: lines.filter(({ id }) => OPEN.includes(id)),
    more: lines.filter(({ id }) => !OPEN.includes(id)),
    rows: rowsOf(process, t),
    notes: notesOf(process, t),
    definitions: definitionsOf(process, t)
  }
}

const flat = (text: string): string => text.replace(/[\s\p{Cc}]+/gu, ' ').trim()

/** Dieselbe Ansicht als Zeilen für das Terminal. */
export function processLines(view: ProcessView): string[] {
  const { text: t, user } = view
  const line = ({ label, value, details, word, doubt }: MetricLine): string =>
    `- ${label}: ${word}${doubt && ` (${doubt})`}. ${[value, ...details].join('; ')}`
  return [
    `## ${t.title}`,
    `${view.title}. ${view.sentence}`,
    `${view.neck.name} ${view.neck.text}`,
    ...view.stations.map(({ stage, count, notes, neck, word }) =>
      [`- ${count} ${stage}`, ...notes, ...(word ? [word] : []), ...(neck ? [t.neck.mark] : [])].join(', ')
    ),
    `- ${view.loop}`,
    line(user),
    ...view.metrics.map(line),
    ...view.more.map(line),
    ...view.notes
  ].map(flat)
}
