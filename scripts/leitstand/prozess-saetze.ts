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
  /** Die Zeile zu denen in der Behebung; die Seite setzt das hohle Kästchen davor. */
  hollow?: string | undefined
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
  /** Leer, wo nichts wartet. */
  word: string
}

export interface ProcessView {
  text: Phrases
  word: Word
  /** Das Wort, wie es dasteht. */
  title: string
  sentence: string
  /** Der Engpass mit Namen und danach, was dort liegt und was hilft; ohne Engpass nur `text`. */
  neck: { name: string; text: string; chip: string }
  /** Für die Kurzfassung: ein Satz zum Ganzen und, wenn es woanders als beim Nutzer hakt, was dort liegt. */
  brief: { runs: string; jam?: string | undefined }
  /** Der Zeitraum hinter „dazu“ und „weg“. */
  period?: string | undefined
  stations: Station[]
  loop: string
  /** Die Wartestelle des Nutzers. */
  user: MetricLine & {
    count: number
    neck: boolean
    /** Kennungen der Fragen, die etwas aufhalten, die älteste zuerst. */
    questions: string[]
  }
  /** Die offenen Kennzahlen, was stockt oder steht zuerst; mit der des Nutzers höchstens sechs. */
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
  // Einmal zurück ist normal, und oft gleich bei mehreren Paketen.
  const top = most && most.held > 1 ? [t.values.most(nameIn(names.packages, most.id), most.held)] : []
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
  const misdated = of('misdated').map(({ title }) => title)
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
      ...(misdated.length ? [t.values.misdated(misdated)] : []),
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

function userOf(process: Process, t: Phrases): Values {
  const { user } = process.waits
  const answers = user.dwell.values.length ? [t.answered(spreadText(user.dwell))] : []
  const value = user.waiting.length ? t.user(user.waiting.length) : t.userNone
  return { value, details: [...longest(user, process, t), ...answers] }
}

function reviewOf(process: Process, t: Phrases): Values {
  const { waits, maxUnreviewed } = process
  return {
    value: t.values.review(waits.review.waiting.length, maxUnreviewed),
    details: longest(waits.review, process, t)
  }
}

const queueOf = (spot: Spot, process: Process, t: Phrases): Values => ({
  value: spot.waiting.length ? packs(spot.waiting.length) : t.values.none,
  details: longest(spot, process, t)
})

function valuesOf(id: MetricId, process: Process, t: Phrases): Values {
  const { waits, lead } = process
  switch (id) {
    case 'user':
      return userOf(process, t)
    case 'review':
      return reviewOf(process, t)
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
      return queueOf(waits[id], process, t)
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
const splitOf = (process: Process, t: Phrases, ids: readonly ('review' | 'fix')[] = ['review', 'fix']): string[] =>
  ids.flatMap((id) => {
    const spot = process.waits[id]
    return spot.waiting.length ? [[t.split[id](spot.waiting.length), ...longest(spot, process, t)].join(', ')] : []
  })

function notesAt(stage: Stage, spot: Spot, process: Process, t: Phrases): string[] {
  const moved = spot.entered || spot.left ? [t.moved(spot.entered, spot.left)] : []
  if (stage === 'gebaut') return [...splitOf(process, t), ...moved]
  return WAITS_IN[stage].length ? [...longest(spot, process, t), ...moved] : moved
}

/** Das schlechteste Wort unter dem, worauf in einer Stufe gewartet wird. */
const wordAt = (stage: Stage, { metrics }: Process): Word =>
  worst(metrics.filter(({ id }) => WAITS_IN[stage].some((one) => one === id)).map(({ word }) => word))

function stationsOf(process: Process, t: Phrases): Station[] {
  const { stages, waits, bottleneck } = process
  const slowed = (stage: Stage): Word | undefined => {
    const word = wordAt(stage, process)
    return word === 'stockt' || word === 'steht' ? word : undefined
  }
  return stages.map(({ stage, spot }) => ({
    stage,
    count: spot.waiting.length,
    fixing: stage === 'gebaut' ? waits.fix.waiting.length : 0,
    notes: notesAt(stage, spot, process, t),
    hollow: stage === 'gebaut' ? splitOf(process, t, ['fix'])[0] : undefined,
    neck: bottleneck.kind === 'found' && WAITS_IN[stage].some((id) => id === bottleneck.at),
    word: slowed(stage)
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
      moved: `${spot.entered} / ${spot.left}`,
      word: oldest && WAITS_IN[stage].length ? wordAt(stage, process) : '–'
    }
  })
}

function neckOf({ bottleneck, names, now }: Process, t: Phrases): ProcessView['neck'] {
  if (bottleneck.kind === 'none') return { name: '', text: t.neck.none, chip: '' }
  if (bottleneck.kind === 'few-data') return { name: '', text: t.neck.fewData, chip: '' }
  const { at, count, oldest } = bottleneck
  const { name, what, solve, who } = t.help[at]
  const title = nameIn(at === 'user' ? names.questions : names.packages, oldest.id)
  const text = [
    t.neck.longest(what(count), dative(waitedFor(oldest, now)), title),
    solve(title),
    t.neck.turn(who)
  ].join(' ')
  return { name: t.neck.found(name), text, chip: t.neck.chip(name) }
}

/** Was beim Nutzer liegt, steht oben in seinem eigenen Feld und darum nicht noch einmal unter „Wo es hakt“. */
function briefOf({ bottleneck, health, now }: Process, lines: readonly MetricLine[], t: Phrases): ProcessView['brief'] {
  const { word, because } = health
  if (bottleneck.kind === 'found') {
    const { at, count, oldest } = bottleneck
    const { place, what } = t.help[at]
    const jam = at === 'user' ? undefined : t.brief.jam(count, what(count), waitedFor(oldest, now))
    return { runs: t.brief.runs(word, place), jam }
  }
  const held = lines.filter(({ id }) => id !== 'user' && because.includes(id)).map(({ label }) => label)
  return { runs: t.brief.runs(word, ''), jam: held.length ? t.brief.holds(word, held) : undefined }
}

/** Fachbereiche, die nichts Verlässliches von sich sagen; bei einem anderen Wort als „läuft“ genügt ihre Zeile. */
function quietOnes({ health: { silent }, departments }: Process, t: Phrases): string[] {
  const named = (kind: Voice['kind']): string[] => departments.flatMap((one) => (one.kind === kind ? [one.title] : []))
  const [unread, misdated] = [named('unreadable'), named('misdated')]
  return [
    ...(silent.length ? [t.health.silent(silent)] : []),
    ...(unread.length ? [t.health.unread(unread)] : []),
    ...(misdated.length ? [t.health.misdated(misdated)] : [])
  ]
}

/** Der Satz zu „läuft“; mit `isPartly`, wenn zu einem Teil noch die Aussage fehlt. */
function fineSentence({ bottleneck }: Process, isPartly: boolean, t: Phrases): string {
  if (bottleneck.kind === 'found') return t.health.but(t.help[bottleneck.at].place, isPartly)
  return isPartly ? t.health.soFar : t.health.fine
}

/** Warum es zum Ganzen noch keine Aussage gibt. */
function unknownSentence({ health: { doubt }, now, last = now }: Process, t: Phrases): string {
  if (!doubt) return t.health.none
  return { idle: t.health.idle, quiet: t.health.quiet(dative(duration(now - last))) }[doubt]
}

/** Was hinter dem Satz zu „läuft“ steht: schwere Befunde und stille Fachbereiche; bei jedem anderen Wort nichts. */
const besideFine = (process: Process, quiet: readonly string[], t: Phrases) =>
  process.health.word === 'läuft' ? { severe: severeSentence(process, t), quiet } : { severe: [], quiet: [] }

function healthSentence(process: Process, lines: readonly MetricLine[], t: Phrases): string {
  const { word, because, open } = process.health
  const of = (ids: readonly MetricId[]): MetricLine[] => lines.filter(({ id }) => ids.includes(id))
  const holds = of(because).map(({ label }) => label)
  const quiet = quietOnes(process, t)
  const isPartly = open.length > 0 || quiet.length > 0
  const main = word === 'läuft' ? fineSentence(process, isPartly, t) : unknownSentence(process, t)
  const beside = besideFine(process, quiet, t)
  return [
    holds.length ? t.health.holds(holds) : main,
    ...beside.severe,
    ...(open.length && isKnown(word) ? [t.health.open(of(open).map(({ label }) => label))] : []),
    ...beside.quiet,
    ...(process.paused ? [t.paused] : [])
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

function periodOf({ start, now }: Process, t: Phrases): string | undefined {
  if (start === undefined) return undefined
  return t.window(now - start < RULES.windowHours * HOUR ? moment(start) : undefined)
}

function notesOf({ gaps, start, moments, ignoredLimits }: Process, t: Phrases): string[] {
  return [
    ...gaps.map(gapText),
    ...(start === undefined ? [] : [t.source(moments, moment(start))]),
    ...(ignoredLimits.length ? [t.ignoredLimits(ignoredLimits)] : [])
  ]
}

const OPEN: readonly MetricId[] = ['review', 'severe', 'rework', 'lead', 'departments']
/** Sie stehen schon beim Weg der Pakete und in der Tabelle je Stufe. */
const IN_STAGES: readonly MetricId[] = ['build', 'fix', 'release', 'transfer']
const URGENCY: Record<Word, number> = { steht: 0, stockt: 1, läuft: 2, 'noch keine Aussage': 3 }

/** Die Ansicht des Prozesses; mit `print` in den Worten des Berichts. */
export function viewOf(process: Process, { print = false } = {}): ProcessView {
  const t = phrases(print)
  const lineOf = ({ id, word, doubt }: Metric): MetricLine => ({
    id,
    label: t.metrics[id].label,
    ...valuesOf(id, process, t),
    ...(doubt === 'missing-source' && { value: t.values.unseen }),
    word,
    doubt: doubt ? DOUBTS[doubt] : ''
  })
  const [first, ...others] = process.metrics
  const user = lineOf(first)
  const lines = others.map(lineOf)
  const { health, bottleneck, waits, rework, lead, missing } = process
  // Eine Kennzahl ohne einen einzigen Wert sagt vorn nichts.
  const isOpen = ({ id }: MetricLine): boolean => OPEN.includes(id) && (id !== 'lead' || lead.checked.values.length > 0)
  return {
    text: t,
    word: health.word,
    title: WORDS[health.word],
    sentence: healthSentence(process, [user, ...lines], t),
    neck: neckOf(process, t),
    brief: briefOf(process, [user, ...lines], t),
    period: periodOf(process, t),
    stations: stationsOf(process, t),
    // Ohne jede Laufdatei ist auch hier keine Null belegt.
    loop: missing.files && !rework.held ? t.loopUnseen : t.loop(rework.held),
    user: {
      ...user,
      count: waits.user.waiting.length,
      neck: bottleneck.kind === 'found' && bottleneck.at === 'user',
      questions: waits.user.waiting.map(({ id }) => id)
    },
    metrics: lines.filter(isOpen).toSorted((a, b) => URGENCY[a.word] - URGENCY[b.word]),
    more: lines.filter((one) => !isOpen(one) && !IN_STAGES.includes(one.id)),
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
    ...(view.period ? [view.period] : []),
    line(user),
    ...view.metrics.map(line),
    ...view.more.map(line),
    ...view.notes
  ].map(flat)
}
