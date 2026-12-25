/** Rechnet aus den gelesenen Laufdateien, wo das Vorhaben steht: Stufen, Fortschritt, Fragen und Auffälliges. Ohne Node. */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { STAGES, type Stage, type Status, TEXT } from './beschriftung.ts'
import type { Department, DepartmentFile, Finding, Pack, Question, Run, Strand } from './schema.ts'

const HOUR = 3_600_000
const STALE_HOURS = 2
const MAX_UNREVIEWED = 4
const RELEASES = ['product', 'ux', 'architecture'] as const

/** Ohne Stufe hat das Review den Befund noch nicht eingetragen; bis dahin kennt ihn nur, wer ihn behebt. */
const severe = ({ severity }: Finding): boolean => severity === 'P0' || severity === 'P1'
const isOpen = ({ state }: Finding): boolean => state !== 'erledigt'
const sameCommit = (a?: string | null, b?: string | null): boolean => !!a && !!b && (a.startsWith(b) || b.startsWith(a))

type WithFile = Extract<Department, DepartmentFile>
const readable = (department: Department): department is WithFile => department.problem === undefined

/** Alle Angaben zu einer Kennung aus allen Dateien; jede Datei liefert nur ihren Teil. */
function merged<T extends { id: string }>(parts: readonly T[]): T[] {
  const byId = new Map<string, T>()
  for (const part of parts) byId.set(part.id, { ...byId.get(part.id), ...part })
  return [...byId.values()]
}

/** Die Stufe rechnet sich aus Belegen; ein Urteil gilt nur für den Commit, zu dem es gefällt wurde. */
function stageOf(pack: Pack, blocked: boolean): Stage {
  if (!pack.commit) return pack.started ? 'im Bau' : 'geplant'
  if (blocked || pack.review?.verdict !== 'frei' || !sameCommit(pack.review.commit, pack.commit)) return 'gebaut'
  const { release } = pack
  const released = sameCommit(release?.commit, pack.commit) && RELEASES.every((who) => release?.[who] === 'frei')
  if (!released) return 'geprüft'
  return sameCommit(pack.delivered, pack.commit) ? 'übertragen' : 'freigegeben'
}

const outdated = (judged: { commit: string } | null | undefined, commit: Pack['commit']): boolean =>
  !!judged && !!commit && !sameCommit(judged.commit, commit)

/** Was das Paket aufhält, als Satz für den Nutzer; leer, wenn nichts. */
function holdOf(pack: Pack, blocking: readonly Finding[]): string {
  const { holds, releases } = TEXT
  if (blocking.length)
    return blocking.map((f) => `${f.title ?? f.id} (${f.severity}, ${f.owner ?? holds.unowned})`).join('; ')
  if (outdated(pack.review, pack.commit)) return holds.review
  if (pack.review?.verdict === 'hält') return holds.refused
  if (outdated(pack.release, pack.commit)) return holds.release
  const no = RELEASES.filter((who) => pack.release?.[who] === 'nicht frei')
  return no.length ? holds.notReleased(no.map((who) => releases[who]).join(', ')) : ''
}

interface PackView extends Pack {
  stage: Stage
  hold: string
}

interface Situation {
  run: Run
  departments: readonly Department[]
  findings: readonly Finding[]
  packages: readonly PackView[]
  now: number
  behind: number
}

function departmentWarnings({ run, departments, now }: Situation): string[] {
  const hours = (one: WithFile): number => (now - Date.parse(one.updated)) / HOUR
  const files = departments.filter(readable)
  const silent = files.filter((one) => one.state !== 'fertig' && hours(one) > (run.staleHours ?? STALE_HOURS))
  return [
    ...departments.filter((one) => !readable(one)).map(({ title, problem }) => `${title}: ${problem ?? ''}`),
    ...files.flatMap(({ title, warnings = [] }) => warnings.map((warning) => `${title}: ${warning}`)),
    ...silent.map((one) => `${one.title}: ${TEXT.warnings.silent(Math.floor(hours(one)))}`)
  ]
}

function findingWarnings({ departments, findings, packages }: Situation): string[] {
  const known = new Set<unknown>(departments.map(({ id }) => id))
  const ids = new Set<unknown>(packages.map(({ id }) => id))
  return [
    ...findings.filter((f) => f.severity && !known.has(f.owner)).map(({ id }) => TEXT.warnings.unowned(id)),
    ...findings
      .filter((f) => severe(f) && !ids.has(f.package))
      .map((f) => TEXT.warnings.lost(f.title ?? f.id, f.severity ?? ''))
  ]
}

function warningsOf(situation: Situation): string[] {
  const { run, packages, now, behind } = situation
  const fresh = Date.parse(run.summary?.updated ?? '') >= now - (run.staleHours ?? STALE_HOURS) * HOUR
  const unreviewed = packages.filter(
    (p) => p.stage === 'gebaut' && !(p.review?.verdict && !outdated(p.review, p.commit))
  )
  return [
    ...departmentWarnings(situation),
    ...(fresh ? [] : [TEXT.warnings.summary]),
    ...findingWarnings(situation),
    ...(unreviewed.length > (run.maxUnreviewed ?? MAX_UNREVIEWED) ? [TEXT.warnings.waiting(unreviewed.length)] : []),
    ...(behind ? [TEXT.warnings.behind(behind)] : [])
  ]
}

/** Zahlen in Tickets; `built` enthält die belegten, `proven` die im Hauptprojekt. */
interface Tally {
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
  const number = /(\d+)$/.exec(key)?.[1]
  return number === undefined ? place : Number(number) - 1
}

/** Die Zahlen, die der Fachbereich eines Strangs selbst meldet; sie gehen den Zahlen in `lauf.json` vor. */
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

function milestoneView(
  one: Milestone,
  more: Partial<Pick<Milestone, 'built' | 'proven' | 'delivered'>> = {}
): MilestoneView {
  const total = one.total ?? one.tickets?.length ?? 0
  const capped = (key: 'built' | 'proven' | 'delivered'): number => Math.min(more[key] ?? one[key] ?? 0, total)
  const delivered = capped('delivered')
  const proven = Math.max(capped('proven'), delivered)
  return { title: one.title, total, built: Math.max(capped('built'), proven), proven, delivered }
}

function progressOf(run: Run, departments: readonly Department[]) {
  const read = run.strands.map((strand) => ({ strand, own: reported(strand, departments) }))
  const strands = read.map(({ strand, own }): StrandView => {
    const milestones = strand.milestones.map((one, at) => milestoneView(one, own.of.get(at)))
    return { title: strand.title, benefit: strand.benefit, milestones, ...sums(milestones) }
  })
  return { progress: { strands, ...sums(strands) }, lost: read.flatMap(({ own }) => own.lost) }
}

/** Ein Wort für den Zustand: Wartet etwas nur auf den Nutzer, geht das vor. */
function statusOf(questions: readonly QuestionView[], findings: readonly Finding[]): Status {
  if (questions.some(({ blocks }) => blocks)) return 'Braucht dich'
  return findings.some(({ severity }) => severity === 'P0') ? 'Hakt' : 'Läuft'
}

/** Die Kennung einer Frage, wie sie auch die Datenbank der Seite benutzt. */
export const questionId = ({ id, text }: { id?: string | null | undefined; text?: string }): string =>
  (id ?? text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .slice(0, 60) || 'frage'

export interface QuestionView extends Question {
  id: string
  /** Wer fragt. */
  from: string
}

/** Offene Fragen, jede einmal: Bei gleicher Kennung gilt die Fassung in `lauf.json`, auch wenn sie dort beantwortet ist. */
function questionsOf(run: Run, files: readonly WithFile[]): QuestionView[] {
  const all = [
    ...run.questions.map((one) => ({ ...one, from: TEXT.lead })),
    ...files.flatMap(({ title, questions }) =>
      questions.filter(({ answer }) => !answer).map((one) => ({ ...one, from: title }))
    )
  ].map((one) => ({ ...one, id: questionId(one) }))
  const once = new Map<string, QuestionView>()
  for (const one of all) if (!once.has(one.id)) once.set(one.id, one)
  return [...once.values()].filter(({ answer }) => !answer)
}

/** Zugangsdaten verlassen die Laufdateien nicht, egal wer sie hineingeschrieben hat. */
function safe<T>(value: T): T {
  if (typeof value === 'string') return maskText(value) as T
  if (Array.isArray(value)) return value.map(safe) as T
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, safe(part)])) as T
}

/** Der ganze Stand aus der Laufdatei und den gelesenen Fachbereichen. */
export function overview(
  run: Run,
  departments: readonly Department[],
  { now = Date.now(), behind = 0 }: { now?: number; behind?: number } = {}
) {
  const files = departments.filter(readable)
  const findings = merged([...run.findings, ...files.flatMap((file) => file.findings)]).filter(isOpen)
  const packages = merged([...run.packages, ...files.flatMap((file) => file.packages)]).map((pack): PackView => {
    const blocking = findings.filter((f) => f.package === pack.id && severe(f))
    return { ...pack, stage: stageOf(pack, blocking.length > 0), hold: holdOf(pack, blocking) }
  })
  const questions = questionsOf(run, files)
  const { progress, lost } = progressOf(run, departments)
  return safe({
    title: run.title,
    goal: run.goal ?? '',
    page: run.page ?? '',
    summary: {
      headline: run.summary?.headline || run.goal || run.title,
      where: run.summary?.where ?? [],
      stuck: run.summary?.stuck ?? [],
      status: statusOf(questions, findings)
    },
    progress,
    cost: run.cost,
    recent: run.recent,
    updated: new Date(now).toISOString(),
    counts: STAGES.map((stage) => ({ stage, count: packages.filter((pack) => pack.stage === stage).length })),
    packages,
    questions,
    departments: departments.map((one) => ({
      title: one.title,
      problem: one.problem,
      ...(readable(one) && { state: one.state, doing: one.doing, updated: one.updated, session: one.session })
    })),
    findings,
    warnings: [...warningsOf({ run, departments, findings, packages, now, behind }), ...lost]
  })
}
export type Overview = ReturnType<typeof overview>
