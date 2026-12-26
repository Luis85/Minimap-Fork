/** Rechnet aus den gelesenen Laufdateien, wo das Vorhaben steht: Stufen, Fortschritt, Fragen und Auffälliges. Ohne Node. */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { type Closed, findingsOf, findingWarnings, holding, isAgreed, severe } from './befunde.ts'
import { STAGES, type Stage, type Status, TEXT } from './beschriftung.ts'
import { hidesFindings, misnamedInRun } from './feldnamen.ts'
import { holdsUp, type QuestionView, questionsOf } from './fragen.ts'
import { costsByDepartment, quotaView, type QuotaView } from './kontingent-sicht.ts'
import { computedSentences } from './kurzfassung.ts'
import type { Cut, Department, DepartmentFile, Finding, Pack, Run, Strand } from './schema.ts'
import { grouped, joined } from './vereinen.ts'
import { overruled } from './urteile.ts'
import { byText, HOUR, isAhead } from './zahlen.ts'

const STALE_HOURS = 2
const MAX_UNREVIEWED = 4
const MOST_STUCK = 3
const RELEASES = ['product', 'ux', 'architecture'] as const

const sameCommit = (a?: string | null, b?: string | null): boolean => !!a && !!b && (a.startsWith(b) || b.startsWith(a))

type WithFile = Extract<Department, DepartmentFile>
const readable = (department: Department): department is WithFile => department.problem === undefined

/** Ein Paket aus seinen Teilen. Begonnen bleibt es, sobald ein Teil es sagt: Ein späteres `false` nimmt das nicht zurück. */
const packOf = (parts: readonly Pack[]): Pack => ({
  ...joined(parts),
  ...(parts.some(({ started }) => started) && { started: true })
})

const partsOf = (run: Run, files: readonly WithFile[]): Pack[] => [run, ...files].flatMap(({ packages }) => packages)

/** Alle Pakete, jedes aus den Teilen, die die Dateien dazu liefern. */
const packsOf = (run: Run, files: readonly WithFile[]): Pack[] =>
  [...grouped(partsOf(run, files), ({ id }) => id).values()].map(packOf)

const isApproved = ({ review, cutReview, commit }: Pack): boolean =>
  cutReview?.verdict !== 'hält' && review?.verdict === 'frei' && sameCommit(review.commit, commit)
const isReleased = ({ release, commit }: Pack): boolean =>
  sameCommit(release?.commit, commit) && RELEASES.every((who) => release?.[who] === 'frei')

/** Je Meilenstein der Stand zur Freigabe; nennen ihn mehrere Dateien, gilt je Feld die spätere. */
const cutsOf = (run: Run, files: readonly WithFile[]): Cut[] =>
  [
    ...grouped(
      [run, ...files].flatMap(({ cut }) => cut ?? []),
      ({ milestone }) => milestone
    ).values()
  ].map(joined)

/** Die Stufe rechnet sich aus Belegen; ein Urteil gilt nur für den Commit, zu dem es gefällt wurde. */
function stageOf(pack: Pack, blocked: boolean): Stage {
  if (!pack.commit) return pack.started ? 'im Bau' : 'geplant'
  if (blocked || !isApproved(pack)) return 'gebaut'
  if (!isReleased(pack)) return 'geprüft'
  return sameCommit(pack.delivered, pack.commit) ? 'übertragen' : 'freigegeben'
}

const outdated = (judged: { commit: string } | null | undefined, commit: Pack['commit']): boolean =>
  !!judged && !!commit && !sameCommit(judged.commit, commit)

/** Was das Paket aufhält, als Satz; leer, wenn nichts. `finding` schreibt einen offenen Befund. */
function holdOf(pack: Pack, blocking: readonly Finding[], finding: (one: Finding) => string): string {
  const { holds, releases } = TEXT
  if (blocking.length) return blocking.map(finding).join('; ')
  if (outdated(pack.review, pack.commit)) return holds.review
  if (pack.review?.verdict === 'hält') return holds.refused
  if (pack.cutReview?.verdict === 'hält') return holds.refusedCut
  if (outdated(pack.release, pack.commit)) return holds.release
  const no = RELEASES.filter((who) => pack.release?.[who] === 'nicht frei')
  return no.length ? holds.notReleased(no.map((who) => releases[who]).join(', ')) : ''
}

interface PackView extends Pack {
  stage: Stage
  hold: string
  /** Dasselbe für den Bericht, ohne Kürzel. */
  holdPrinted: string
}

function packagesOf(
  run: Run,
  files: readonly WithFile[],
  findings: readonly Finding[],
  titles: ReadonlyMap<string, string>
): PackView[] {
  const { holds } = TEXT
  const owner = (one: Finding): string => titles.get(one.owner ?? '') ?? one.owner ?? holds.unowned
  const short = (one: Finding): string => holds.finding(one.title ?? one.id, one.severity ?? '', owner(one))
  const printed = (one: Finding): string => holds.printed(one.title ?? one.id, one.severity ?? '', owner(one))
  // Was nach Vereinbarung nichts aufhält, bleibt unter „Wo es hakt“ zu sehen.
  const held = grouped(
    findings.filter((one) => holding(one) && !isAgreed(one, run)),
    (one) => one.package
  )
  return packsOf(run, files).map((pack) => {
    const blocking = held.get(pack.id) ?? []
    return {
      ...pack,
      stage: stageOf(pack, blocking.length > 0),
      hold: holdOf(pack, blocking, short),
      holdPrinted: holdOf(pack, blocking, printed)
    }
  })
}

/** Etwas Auffälliges; `printed` ist der Satz für den Bericht und fehlt, wenn es nur angeht, wer den Leitstand pflegt. */
interface Warning {
  text: string
  printed?: string
  /** Der Satz für den Bericht sagt nicht, was zu tun ist: Dann steht `text` auch unter den Hinweisen zur Pflege. */
  isTask?: boolean
}

/** Wie weit ein Stand-Branch hinter dem Haupt-Branch liegt. */
export interface Distance {
  stand: string
  main: string
  /** `undefined`: Git kennt einen der beiden nicht. */
  commits: number | undefined
  /** Der Strang, dem dieser Stand allein gehört. */
  strand?: string | undefined
}

interface Situation {
  run: Run
  departments: readonly Department[]
  found: ReturnType<typeof findingsOf>
  packages: readonly PackView[]
  questions: ReturnType<typeof questionsOf>
  lost: readonly string[]
  now: number
  behind: readonly Distance[]
  shallow: boolean
  quota: QuotaView
}

const isFuture = (updated: string | null | undefined, now: number): boolean => isAhead(Date.parse(updated ?? ''), now)
/** Eine Uhrzeit aus der Zukunft belegt nicht, dass etwas frisch ist. */
const isStale = (run: Run, updated: string | null | undefined, now: number): boolean =>
  isFuture(updated, now) || !(Date.parse(updated ?? '') >= now - (run.staleHours ?? STALE_HOURS) * HOUR)
const same = (text: string): Warning => ({ text, printed: text })

function departmentWarnings({ run, departments, now }: Situation): Warning[] {
  const files = departments.filter(readable)
  // Wer auf Wunsch des Nutzers anhält, schweigt mit Recht, bis das Tempo wieder „weiter“ heißt.
  const mayRest = ({ state }: WithFile): boolean =>
    state === 'fertig' || (state === 'angehalten' && run.pace !== 'weiter')
  const silent = files.filter((one) => !mayRest(one) && one.updated && isStale(run, one.updated, now))
  const { silent: since, ahead } = TEXT.warnings
  const age = (updated: string | null | undefined): string =>
    isFuture(updated, now) ? ahead : since(Math.floor((now - Date.parse(updated ?? '')) / HOUR))
  return [
    ...departments
      .filter((one) => !readable(one))
      .map(({ title, problem }) => ({ text: `${title}: ${problem ?? ''}`, printed: `${title}: ${TEXT.print.unread}` })),
    ...departments.flatMap(({ title, warnings = [] }) => warnings.map((warning) => ({ text: `${title}: ${warning}` }))),
    ...silent.map((one) => same(`${one.title}: ${age(one.updated)}`))
  ]
}

/** Was dem Stand aus dem Haupt-Branch fehlt; kennt Git einen Branch nicht, ist das keine Null. */
const behindWarnings = (behind: readonly Distance[]): Warning[] =>
  behind.flatMap(({ stand, main, commits, strand }): Warning[] => {
    const { behind: moved, behindPrinted, unknownBranch } = TEXT.warnings
    if (commits === undefined) return [{ text: unknownBranch(stand, main) }]
    return commits ? [{ text: moved(commits, strand), printed: behindPrinted(commits, strand) }] : []
  })

/** Antworten, die noch nicht überall stehen, und solche, die einer anderen Frage galten. */
function answerWarnings({ relay, borrowed }: Situation['questions']): Warning[] {
  const { relay: tell, borrowed: hint, borrowedPrinted } = TEXT.warnings
  return [
    ...borrowed.map(({ id, text, from }) => ({ text: hint(id, from), printed: borrowedPrinted(text), isTask: true })),
    ...relay.map(({ id, to }) => ({ text: tell(id, to.join(', ')) }))
  ]
}

function warningsOf(situation: Situation): Warning[] {
  const { run, departments, found, packages, questions, lost, now, behind, shallow, quota } = situation
  const { summary, summaryAhead, clash, waiting, waitingPrinted } = TEXT.warnings
  const idsOf = (items: readonly { id: string }[]) => new Set(items.map(({ id }) => id))
  const { length: unreviewed } = packages.filter(
    (p) => p.stage === 'gebaut' && !(p.review?.verdict && !outdated(p.review, p.commit))
  )
  return [
    ...misnamedInRun(run).map((text) => ({ text })),
    ...departmentWarnings(situation),
    ...(isStale(run, run.summary?.updated, now)
      ? [{ text: isFuture(run.summary?.updated, now) ? summaryAhead : summary }]
      : []),
    ...questions.clashes.map((id) => ({ text: clash(id) })),
    ...answerWarnings(questions),
    ...overruledVerdicts(run, departments).map((text) => ({ text })),
    ...findingWarnings(found, idsOf(departments), idsOf(packages)),
    ...(unreviewed > (run.maxUnreviewed ?? MAX_UNREVIEWED)
      ? [{ text: waiting(unreviewed), printed: waitingPrinted(unreviewed) }]
      : []),
    ...quota.warnings.map(same),
    ...behindWarnings(behind),
    ...(shallow ? [{ text: TEXT.warnings.shallow }] : []),
    ...lost.map((text) => ({ text }))
  ]
}

/** Zahlen in Tickets; `built` enthält die belegten, `proven` die im Hauptprojekt. */
export interface Tally {
  total: number
  built: number
  proven: number
  delivered: number
}
type Milestone = Strand['milestones'][number]
export interface MilestoneView extends Tally {
  title: string
}
export interface StrandView extends Tally {
  title: string
  benefit?: string | null | undefined
  metrics?: Strand['metrics']
  milestones: MilestoneView[]
}

const sums = (parts: readonly Tally[]): Tally => {
  const sum = (key: keyof Tally): number => parts.reduce((all, part) => all + part[key], 0)
  return { total: sum('total'), built: sum('built'), proven: sum('proven'), delivered: sum('delivered') }
}

/** Zu welchem Meilenstein ein Eintrag aus `progress` gehört: seine Kennung, seine Nummer am Ende („M2“), sonst sein Platz. */
function milestoneAt(key: string, place: number, milestones: readonly Milestone[]): number {
  const byId = milestones.findIndex(({ id }) => id === key)
  if (byId >= 0) return byId
  const number = /(?<!\d)(\d+)$/.exec(key)?.[1]
  return number === undefined ? place : Number(number) - 1
}

/** Die Zahlen, die der Fachbereich eines Strangs selbst meldet; sie gehen von Hand gesetzten in `lauf.json` vor. */
function reported(strand: Strand, departments: readonly Department[]) {
  const own = departments.filter(readable).find(({ id }) => id === strand.id)
  const entries = Object.entries(own?.progress ?? {})
  const placed = entries.map(([key, counts], place) => ({
    key,
    counts,
    at: milestoneAt(key, place, strand.milestones)
  }))
  return {
    of: new Map(placed.map(({ at, counts }) => [at, counts])),
    lost: placed
      .filter(({ at }) => !strand.milestones[at])
      .map(({ key }) => `${own?.title ?? ''}: ${TEXT.warnings.progress(key)}`)
  }
}

type Counts = Partial<Pick<Milestone, 'built' | 'proven' | 'delivered'>>

/** Wer seine Tickets nennt, dessen Zahlen sind gezählt; sie gehen dem vor, was der Fachbereich meldet. */
function milestoneView(one: Milestone | Strand, more: Counts = {}): MilestoneView {
  const total = one.total ?? one.tickets?.length ?? 0
  const [first, second] = one.tickets?.length ? [one, more] : [more, one]
  const capped = (key: keyof Counts): number => Math.min(first[key] ?? second[key] ?? 0, total)
  const delivered = capped('delivered')
  const proven = Math.max(capped('proven'), delivered)
  return { title: one.title, total, built: Math.max(capped('built'), proven), proven, delivered }
}

function progressOf(run: Run, departments: readonly Department[]) {
  const read = run.strands.map((strand) => ({ strand, own: reported(strand, departments) }))
  const strands = read.map(({ strand, own }): StrandView => {
    const milestones = strand.milestones.map((one, at) => milestoneView(one, own.of.get(at)))
    const whole = strand.tickets?.length || !milestones.length ? milestoneView(strand) : sums(milestones)
    return { ...whole, title: strand.title, benefit: strand.benefit, metrics: strand.metrics, milestones }
  })
  return { progress: { strands, ...sums(strands) }, lost: read.flatMap(({ own }) => own.lost) }
}

/** Ein Wort für den Zustand: Wartet etwas nur auf den Nutzer, geht das vor, dann sein Halt. „Läuft“ heißt, dass nichts hakt. */
function statusOf(
  { pace, strands }: Run,
  questions: readonly QuestionView[],
  findings: readonly Finding[],
  stuck: readonly string[]
): Status {
  // Ein Ticket für den Nutzer hält Bautickets auf, wie eine Frage.
  if (questions.some(holdsUp) || strands.some(({ metrics }) => metrics?.yours)) return 'Braucht dich'
  if (pace === 'anhalten') return 'Angehalten'
  return stuck.length || findings.some(({ severity }) => severity === 'P0') ? 'Hakt' : 'Läuft'
}

/**
 * Was der Art-Director unter „Wo es hakt“ schreibt, dazu die Zahl der schweren Befunde, falls er welche auslässt. Schweigt
 * er, stehen dort die Befunde selbst, die schwersten zuerst.
 */
function heavyOf(run: Run, findings: readonly Finding[]): string[] {
  const heavy = findings.filter(severe).toSorted((a, b) => byText(a.severity ?? '', b.severity ?? ''))
  if (run.summary?.stuck.length) {
    const worst = heavy.filter(({ severity }) => severity === 'P0').length
    return [...run.summary.stuck, ...(heavy.length ? [TEXT.computed.severe(heavy.length, worst)] : [])]
  }
  const named = heavy.slice(0, MOST_STUCK).map(({ id, title }) => title || id)
  return heavy.length > named.length ? [...named, TEXT.warnings.moreStuck(heavy.length - named.length)] : named
}

/**
 * Ohne die Datei eines Fachbereichs fehlen auch seine Befunde; „hakt nirgends“ wäre dann nur ungesehen. Dasselbe gilt für einen
 * Befund, dessen Schwere sich nicht lesen lässt.
 */
function stuckOf(run: Run, findings: readonly Finding[], departments: readonly Department[]): string[] {
  const unread = departments.flatMap((one) => (readable(one) ? [] : [one.title]))
  const { length: unrated } = findings.filter((one) => holding(one) && !severe(one))
  const hidden = [
    ...(hidesFindings(run) ? [TEXT.lead] : []),
    ...departments.flatMap((one) => (one.hidesFindings ? [one.title] : []))
  ]
  return [
    ...heavyOf(run, findings),
    ...(unrated ? [TEXT.computed.unrated(unrated)] : []),
    ...(hidden.length ? [TEXT.computed.hidden(hidden)] : []),
    ...(unread.length ? [TEXT.computed.unread(unread)] : [])
  ]
}

/** Zugangsdaten verlassen die Laufdateien nicht, egal wer sie hineingeschrieben hat. */
function safe<T>(value: T): T {
  if (typeof value === 'string') return maskText(value) as T
  if (Array.isArray(value)) return value.map(safe) as T
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, safe(part)])) as T
}

/**
 * Die Sätze ganz oben: erst die gerechneten, dann die Worte des Art-Directors. Schweigt er, steht dort, was sich aus dem
 * Übrigen ergibt.
 */
function summaryOf(
  run: Run,
  {
    questions,
    findings,
    departments,
    now,
    quota,
    progress
  }: {
    questions: readonly QuestionView[]
    findings: readonly Finding[]
    departments: readonly Department[]
    now: number
    quota: QuotaView
    progress: Parameters<typeof computedSentences>[0]
  }
) {
  const { headline, where = [], updated } = run.summary ?? {}
  const said = stuckOf(run, findings, departments)
  const stuck = [...said, ...quota.stuck.page]
  return {
    headline: headline || run.goal || run.title,
    where: [...computedSentences(progress, quota.brief), ...where],
    stuck,
    /** Dasselbe für den Bericht, ohne Anrede. */
    stuckPrinted: [...said, ...quota.stuck.print],
    status: statusOf(run, questions, findings, stuck),
    /** Nur wenn sie zu alt ist: von wann die Sätze stammen. */
    outdated: isStale(run, updated, now) ? (updated ?? '') : ''
  }
}

const departmentView = (one: Department, costs: ReturnType<typeof costsByDepartment>) => ({
  title: one.title,
  problem: one.problem,
  /** Gemessener Verbrauch seiner Sitzungen in US-Dollar. */
  usd: costs.get(one.id)?.usd,
  ...(readable(one) && { state: one.state, doing: one.doing, updated: one.updated, session: one.session })
})

interface Around {
  /** Jetzt, in Millisekunden; eine andere Uhr gibt es hier nicht. */
  now: number
  behind?: readonly Distance[]
  shallow?: boolean
}

/** Geschlossene Befunde, die ein Paket aufhielten: Für einen Schnitt zählt, ob ihre Behebung schon darin steckt. */
export const closedFindings = (run: Run, departments: readonly Department[]): Closed[] =>
  safe(findingsOf(run, departments.filter(readable)).closed)

/** Wo eine Laufdatei ein „hält“ mit „frei“ überschreibt, je ein Satz. */
export const overruledVerdicts = (run: Run, departments: readonly Department[]): string[] =>
  overruled(partsOf(run, departments.filter(readable)))

/** Der ganze Stand aus der Laufdatei und den gelesenen Fachbereichen. */
export function overview(run: Run, departments: readonly Department[], { now, behind = [], shallow = false }: Around) {
  const files = departments.filter(readable)
  const found = findingsOf(run, files)
  const { findings } = found
  const packages = packagesOf(run, files, findings, new Map(departments.map(({ id, title }) => [id, title])))
  const questions = questionsOf(run, files)
  const { progress, lost } = progressOf(run, departments)
  const quota = quotaView(run, now, progress)
  const costs = costsByDepartment((run.quota?.costs ?? []).filter(({ at }) => Date.parse(at) <= now))
  const warnings = warningsOf({ run, departments, found, packages, questions, lost, now, behind, shallow, quota })
  return safe({
    title: run.title,
    goal: run.goal ?? '',
    page: run.page ?? '',
    summary: summaryOf(run, { questions: questions.open, findings, departments, now, quota, progress }),
    progress,
    quota,
    recent: run.recent,
    updated: new Date(now).toISOString(),
    counts: STAGES.map((stage) => ({ stage, count: packages.filter((pack) => pack.stage === stage).length })),
    packages,
    cuts: cutsOf(run, files),
    questions: questions.open,
    relay: questions.relay,
    pace: run.pace,
    departments: departments.map((one) => departmentView(one, costs)),
    findings,
    warnings: warnings.map(({ text }) => text),
    /** Was davon auch jemanden angeht, der nur den Bericht liest. */
    warningsPrinted: warnings.flatMap(({ printed }) => printed ?? []),
    /** Was nur angeht, wer die Laufdateien pflegt. */
    upkeep: warnings.flatMap(({ text, printed, isTask }) => (printed && !isTask ? [] : text))
  })
}
export type Overview = ReturnType<typeof overview>
