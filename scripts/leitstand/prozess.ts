/**
 * Der Prozess des Vorhabens in Zahlen: was in welcher Stufe liegt, wie lange es dort liegt, was zurückmuss und worauf
 * gewartet wird. Alles folgt aus dem Verlauf der Laufdateien und dem jetzigen Stand, ohne Uhr und ohne Git.
 */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { STAGES, type Stage } from './beschriftung.ts'
import { type Bottleneck, bottleneckOf } from './prozess-engpass.ts'
import { type Health, healthOf, type Metrics, metricsOf } from './prozess-gesundheit.ts'
import { type Limits, limitsFrom, RULES } from './prozess-schwellen.ts'
import { type Point, type Spot, spotOf, type Spread, spreadOf, type Track, tracksOf } from './prozess-spuren.ts'
import { type QuestionState, roundsOf, type Sight, sightsOf } from './prozess-zustaende.ts'
import type { Department, Run } from './schema.ts'
import type { Course, Gap, Moment } from './verlauf.ts'
import { hidesFindings } from './feldnamen.ts'
import { HOUR, isAhead } from './zahlen.ts'

/** Vorgaben wie in `rechnen.ts`, falls `lauf.json` nichts sagt. */
const STALE_HOURS = 2
const MAX_UNREVIEWED = 4

/** Wie ein Fachbereich von sich hören lässt. */
export type Voice =
  /** Schreibt eine eigene Datei; `age` in Millisekunden seit seiner letzten Meldung. */
  | { title: string; kind: 'reports'; age: number }
  /** Ist fertig oder hält auf Wunsch an und schweigt darum mit Recht. */
  | { title: string; kind: 'rests' }
  /** Seine Datei ist nicht zu lesen. */
  | { title: string; kind: 'unreadable' }
  /** Seine letzte Meldung liegt in der Zukunft: Ob er schweigt, ist nicht zu sehen. */
  | { title: string; kind: 'misdated' }
  /** Hat keine eigene Datei; über ihn schreibt der Delivery Manager. */
  | { title: string; kind: 'told' }

interface Lead extends Spread {
  /** So viele kamen an, ohne dass ihr Baubeginn zu sehen war. */
  unknownStart: number
}

export interface Process {
  now: number
  /** Beginn der Beobachtung; fehlt ohne Verlauf. */
  start?: number | undefined
  /** Wann sich zuletzt etwas änderte. */
  last?: number | undefined
  /** An so vielen Zeitpunkten änderte sich etwas. */
  moments: number
  gaps: readonly Gap[]
  /** Wie Pakete, Befunde und Fragen heißen; was keinen Titel hat, trägt seine Kennung. */
  names: { packages: ReadonlyMap<string, string>; questions: ReadonlyMap<string, string> }
  stages: { stage: Stage; spot: Spot }[]
  waits: { build: Spot; review: Spot; fix: Spot; release: Spot; transfer: Spot; user: Spot }
  maxUnreviewed: number
  staleHours: number
  lead: { checked: Lead; released: Lead }
  /**
   * `held` sind die Runden wegen eines Befunds oder Urteils; die übrigen brachten nur einen neuen Stand. `most` nennt das
   * Paket in Arbeit mit den meisten Runden der ersten Art.
   */
  rework: { rounds: number; held: number; perPackage: Spread; most?: { id: string; held: number } | undefined }
  findings: { open: Spot; inWork: Spot; delivered: Spot; all: Spot; done: number; p0: Spot; p1: Spot }
  departments: Voice[]
  /** Was gerade nicht zu lesen ist: ganze Laufdateien, und damit oder darüber hinaus Befunde. */
  missing: { files: boolean; findings: boolean }
  /** Auf Wunsch des Nutzers steht gerade alles. */
  paused: boolean
  limits: Limits
  ignoredLimits: string[]
  metrics: Metrics
  health: Health
  bottleneck: Bottleneck
}

/** Die Spuren dessen, was `read` aus jedem Zeitpunkt liest. */
const tracked = <S extends string>(sights: readonly Sight[], read: (sight: Sight) => Point<S>['states']): Track<S>[] =>
  tracksOf(sights.map((sight) => ({ at: sight.at, late: sight.late, states: read(sight) })))

/** Von wann an ein Paket ohne Rückfall mindestens in `stage` ist. */
function reachedAt({ stays }: Track<Stage>, stage: Stage): { at: number; early: boolean } | undefined {
  const goal = STAGES.indexOf(stage)
  const before = stays.findLastIndex(({ state }) => STAGES.indexOf(state) < goal)
  const first = stays[before + 1]
  return first && { at: first.from, early: first.early }
}

/** Vom Baubeginn bis zum letzten Mal, dass ein Paket `stage` erreichte: Nacharbeit dazwischen zählt mit. */
function leadTo(tracks: readonly Track<Stage>[], stage: Stage): Lead {
  const arrived = tracks.flatMap((track) => {
    const end = reachedAt(track, stage)
    return end && !end.early ? [{ end: end.at, begin: track.stays.find(({ state }) => state === 'im Bau') }] : []
  })
  const seen = arrived.flatMap(({ end, begin }) => (begin && !begin.early ? [end - begin.from] : []))
  return { ...spreadOf(seen), unknownStart: arrived.length - seen.length }
}

function voicesOf({ run, departments, at }: Moment): Voice[] {
  const own = new Set(run.departments.filter(({ branch }) => branch).map(({ id }) => id))
  return departments.map((one): Voice => {
    const { id } = one
    const title = maskText(one.title)
    if (!own.has(id)) return { title, kind: 'told' }
    if (one.problem !== undefined) return { title, kind: 'unreadable' }
    const rests = one.state === 'fertig' || (one.state === 'angehalten' && run.pace !== 'weiter')
    if (rests) return { title, kind: 'rests' }
    const age = at - Date.parse(one.updated ?? '')
    if (isAhead(-age, 0)) return { title, kind: 'misdated' }
    return Number.isNaN(age) ? { title, kind: 'unreadable' } : { title, kind: 'reports', age: Math.max(0, age) }
  })
}

function missingIn({ run, departments }: Moment): Process['missing'] {
  const files = departments.some(({ problem }) => problem !== undefined)
  return { files, findings: files || hidesFindings(run) || departments.some((one) => one.hidesFindings) }
}

function reworkOf(sights: readonly Sight[]): Process['rework'] {
  const rounds = roundsOf(sights)
  const waiting = sights.at(-1)?.waits
  const atWork = [...rounds].filter(([id]) => (waiting?.get(id) ?? 'none') !== 'none')
  const [most] = atWork.toSorted(([a, x], [b, y]) => y.held - x.held || (a < b ? -1 : 1))
  const all = [...rounds.values()]
  return {
    rounds: all.reduce((sum, { count }) => sum + count, 0),
    held: all.reduce((sum, { held }) => sum + held, 0),
    perPackage: spreadOf(all.map(({ count }) => count)),
    most: most?.[1].held ? { id: most[0], held: most[1].held } : undefined
  }
}

function findingsOf(sights: readonly Sight[], since: number): Process['findings'] {
  const states = tracked(sights, ({ findingStates }) => findingStates)
  const open = tracked(
    sights,
    ({ findingStates }) =>
      new Map([...findingStates].map(([id, state]) => [id, state === 'erledigt' ? 'done' : 'open'] as const))
  )
  const severity = sights.at(-1)?.findings
  const rated = (word: string) => open.filter(({ id }) => severity?.get(id)?.severity === word)
  return {
    open: spotOf(states, 'offen', since),
    inWork: spotOf(states, 'in Arbeit', since),
    delivered: spotOf(states, 'geliefert', since),
    all: spotOf(open, 'open', since),
    done: spotOf(open, 'done', since).waiting.length,
    p0: spotOf(rated('P0'), 'open', since),
    p1: spotOf(rated('P1'), 'open', since)
  }
}

/** Wie lange Antworten brauchten. Hält eine Frage inzwischen nur nichts mehr auf, hat sie niemand beantwortet. */
const answerTimes = (questions: readonly Track<QuestionState>[]): Spread =>
  spreadOf(
    questions.flatMap(({ stays }) =>
      stays.flatMap(({ state, from, to, early }, at) =>
        state === 'blocking' && to !== undefined && !early && stays[at + 1]?.state === 'answered' ? [to - from] : []
      )
    )
  )

function waitsOf(sights: readonly Sight[], since: number): Process['waits'] {
  const packs = tracked(sights, ({ waits }) => waits)
  const questions = tracked(sights, ({ questionStates }) => questionStates)
  return {
    build: spotOf(packs, 'build', since),
    review: spotOf(packs, 'review', since),
    fix: spotOf(packs, 'fix', since),
    release: spotOf(packs, 'release', since),
    transfer: spotOf(packs, 'transfer', since),
    user: { ...spotOf(questions, 'blocking', since), dwell: answerTimes(questions) }
  }
}

const namesOf = (sights: readonly Sight[]): Process['names'] => ({
  packages: new Map(sights.flatMap(({ packages }) => [...packages].map(([id, { title }]) => [id, title || id]))),
  questions: new Map(sights.flatMap(({ questions }) => [...questions].map(([id, one]) => [id, one.short || one.text])))
})

/**
 * Der Prozess zum Zeitpunkt `now`. `run` und `departments` sind der Stand, den auch die Seite zeigt; er geht jedem
 * Schnappschuss vor, und was sich seit dem letzten Commit änderte, gilt ab `now`.
 */
export function processOf(course: Course, run: Run, departments: readonly Department[], now: number): Process {
  const past = course.moments.filter(({ at }) => at < now)
  const current = { at: now, run, departments }
  const sights = sightsOf([...past, current])
  const since = now - RULES.windowHours * HOUR
  const stages = tracked(sights, (sight) => sight.stages)
  const { limits, ignored } = limitsFrom(run.processLimits)
  const facts = {
    now,
    start: past[0]?.at,
    last: past.at(-1)?.at,
    moments: past.length,
    gaps: course.gaps,
    names: namesOf(sights),
    stages: STAGES.map((stage) => ({ stage, spot: spotOf(stages, stage, since) })),
    waits: waitsOf(sights, since),
    maxUnreviewed: run.maxUnreviewed ?? MAX_UNREVIEWED,
    staleHours: run.staleHours ?? STALE_HOURS,
    lead: { checked: leadTo(stages, 'geprüft'), released: leadTo(stages, 'freigegeben') },
    rework: reworkOf(sights),
    findings: findingsOf(sights, since),
    departments: voicesOf(current),
    missing: missingIn(current),
    paused: run.pace === 'anhalten',
    limits,
    ignoredLimits: ignored.map(maskText)
  }
  const metrics = metricsOf(facts)
  return { ...facts, metrics, health: healthOf(metrics, facts), bottleneck: bottleneckOf(facts) }
}
