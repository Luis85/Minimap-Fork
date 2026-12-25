/** Rechnet aus den gelesenen Laufdateien, wo das Vorhaben steht: Stufen, Fortschritt, Fragen und Auffälliges. Ohne Node. */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { STAGES, type Stage, type Status, TEXT } from './beschriftung.ts'
import {
  type Department,
  type DepartmentFile,
  type Finding,
  FINDING_STATES,
  type Pack,
  type Question,
  type Run,
  SEVERITIES,
  type Strand
} from './schema.ts'

const HOUR = 3_600_000
const STALE_HOURS = 2
const MAX_UNREVIEWED = 4
const RELEASES = ['product', 'ux', 'architecture'] as const

/** Ohne Stufe hat das Review den Befund noch nicht eingetragen; bis dahin kennt ihn nur, wer ihn behebt. */
const severe = ({ severity }: Finding): boolean => severity === 'P0' || severity === 'P1'
const among = (words: readonly string[], word: string | null | undefined): boolean => !word || words.includes(word)
/** Eine Schwere, die es nicht gibt, hält das Paket auf: Lieber eine Prüfung zu viel als ein verschwiegener Fehler. */
const holding = (finding: Finding): boolean => severe(finding) || !among(SEVERITIES, finding.severity)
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

/** Die Befunde aller Dateien. Führt ein Fachbereich den Befund, schließt nur er ihn, nicht `lauf.json`. */
function findingsOf(run: Run, files: readonly WithFile[]): Finding[] {
  const theirs = files.flatMap((file) => file.findings)
  const ids = new Set(theirs.map(({ id }) => id))
  const own = run.findings.map((one) => (isOpen(one) || !ids.has(one.id) ? one : { ...one, state: undefined }))
  return merged([...own, ...theirs]).filter(isOpen)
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

/** Was das Paket aufhält, als Satz; leer, wenn nichts. `finding` schreibt einen offenen Befund. */
function holdOf(pack: Pack, blocking: readonly Finding[], finding: (one: Finding) => string): string {
  const { holds, releases } = TEXT
  if (blocking.length) return blocking.map(finding).join('; ')
  if (outdated(pack.review, pack.commit)) return holds.review
  if (pack.review?.verdict === 'hält') return holds.refused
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
  return merged([...run.packages, ...files.flatMap((file) => file.packages)]).map((pack) => {
    const blocking = findings.filter((one) => one.package === pack.id && holding(one))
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
}

interface Situation {
  run: Run
  departments: readonly Department[]
  findings: readonly Finding[]
  packages: readonly PackView[]
  questions: ReturnType<typeof questionsOf>
  lost: readonly string[]
  now: number
  behind: number
}

const isStale = (run: Run, updated: string | null | undefined, now: number): boolean =>
  !(Date.parse(updated ?? '') >= now - (run.staleHours ?? STALE_HOURS) * HOUR)
const same = (text: string): Warning => ({ text, printed: text })

function departmentWarnings({ run, departments, now }: Situation): Warning[] {
  const files = departments.filter(readable)
  const silent = files.filter((one) => one.state !== 'fertig' && one.updated && isStale(run, one.updated, now))
  const hours = (updated: string | null | undefined): number => Math.floor((now - Date.parse(updated ?? '')) / HOUR)
  return [
    ...departments
      .filter((one) => !readable(one))
      .map(({ title, problem }) => ({ text: `${title}: ${problem ?? ''}`, printed: `${title}: ${TEXT.print.unread}` })),
    ...files.flatMap(({ title, warnings = [] }) => warnings.map((warning) => ({ text: `${title}: ${warning}` }))),
    ...silent.map((one) => same(`${one.title}: ${TEXT.warnings.silent(hours(one.updated))}`))
  ]
}

function findingWarnings({ departments, findings, packages }: Situation): Warning[] {
  const { severity: strange, state, unowned, lost, lostPrinted } = TEXT.warnings
  const known = new Set<unknown>(departments.map(({ id }) => id))
  const ids = new Set<unknown>(packages.map(({ id }) => id))
  return [
    ...findings
      .filter((f) => !among(SEVERITIES, f.severity))
      .map(({ id, severity }) => ({ text: strange(id, severity ?? '') })),
    ...findings
      .filter((f) => !among(FINDING_STATES, f.state))
      .map((f) => ({ text: state(f.id, f.state ?? '', FINDING_STATES.join(', ')) })),
    ...findings.filter((f) => f.severity && !known.has(f.owner)).map(({ id }) => ({ text: unowned(id) })),
    ...findings
      .filter((f) => severe(f) && !ids.has(f.package))
      .map((f) => ({ text: lost(f.title ?? f.id, f.severity ?? ''), printed: lostPrinted(f.title ?? f.id) }))
  ]
}

function warningsOf(situation: Situation): Warning[] {
  const { run, packages, questions, lost, now, behind } = situation
  const { summary, clash, relay, waiting, waitingPrinted, behind: moved, behindPrinted } = TEXT.warnings
  const { length: unreviewed } = packages.filter(
    (p) => p.stage === 'gebaut' && !(p.review?.verdict && !outdated(p.review, p.commit))
  )
  return [
    ...departmentWarnings(situation),
    ...(isStale(run, run.summary?.updated, now) ? [{ text: summary }] : []),
    ...questions.clashes.map((id) => ({ text: clash(id) })),
    ...questions.relay.map(({ id, to }) => ({ text: relay(id, to.join(', ')) })),
    ...findingWarnings(situation),
    ...(unreviewed > (run.maxUnreviewed ?? MAX_UNREVIEWED)
      ? [{ text: waiting(unreviewed), printed: waitingPrinted(unreviewed) }]
      : []),
    ...(behind ? [{ text: moved(behind), printed: behindPrinted(behind) }] : []),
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
    return { title: strand.title, benefit: strand.benefit, metrics: strand.metrics, milestones, ...sums(milestones) }
  })
  return { progress: { strands, ...sums(strands) }, lost: read.flatMap(({ own }) => own.lost) }
}

/** Ein Wort für den Zustand: Wartet etwas nur auf den Nutzer, geht das vor. */
function statusOf(questions: readonly QuestionView[], findings: readonly Finding[]): Status {
  if (questions.some(({ blocks }) => blocks)) return 'Braucht dich'
  return findings.some(({ severity }) => severity === 'P0') ? 'Hakt' : 'Läuft'
}

/** Ein kurzer Fingerabdruck; er muss nur unterscheiden, nicht schützen. */
function fingerprint(text: string): string {
  let sum = 5381
  for (const char of text) sum = (Math.imul(sum, 33) ^ (char.codePointAt(0) ?? 0)) >>> 0
  return sum.toString(36)
}
const SPELLED: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }
const LONGEST = 60

/**
 * Die Kennung einer Frage, wie sie auch die Datenbank der Seite benutzt. Ginge dabei ein Buchstabe oder das Ende verloren,
 * hängt ein Fingerabdruck daran, damit zwei Fragen nie dieselbe bekommen.
 */
export const questionId = ({ id, text }: { id?: string | null | undefined; text?: string }): string => {
  const given = (id ?? text ?? '').toLowerCase().normalize('NFC')
  const spelled = given
    .replace(/[äöüß]/gu, (char) => SPELLED[char] ?? char)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
  const plain = spelled.replace(/[^a-z0-9]+/gu, '-')
  if (!given) return 'frage'
  if (plain.length <= LONGEST && /[a-z0-9]/u.test(plain) && !/[^\P{L}a-z]|[^\P{N}0-9]/u.test(spelled)) return plain
  return `${plain.slice(0, LONGEST - 8)}-${fingerprint(given)}`.replace(/-{2,}/gu, '-')
}

interface QuestionView extends Question {
  id: string
  /** Wer fragt. */
  from: string
  /** Fachbereiche, in deren Datei die Frage noch ohne Antwort steht. */
  askedBy: string[]
}

/** Gleich ist eine Frage auch dann, wenn einer von beiden Zugangsdaten darin ausgeblendet hat. */
export const sameText = (a: string | null | undefined, b: string): boolean =>
  a === b || (!!a && maskText(a) === maskText(b))

/**
 * Die Fragen aller Dateien. Dieselbe Frage steht einmal da, in der Fassung des Art-Directors; formuliert er um, steht der
 * Text des Fachbereichs in `asks`. Was eine Fassung unter `blocks` nennt, gilt für beide. Eine andere Frage unter derselben
 * Kennung verschwindet nie: Sie bekommt eine eigene, die sich aus ihrem Text ergibt, und wird gemeldet.
 */
function questionsOf(run: Run, files: readonly WithFile[]) {
  const byId = new Map<string, QuestionView>()
  const clashes = new Map<string, string>()
  const put = (one: Question, id: string, title?: string): void => {
    const askedBy = title && !one.answer ? [title] : []
    const held = byId.get(id)
    if (!held) byId.set(id, { ...one, id, from: title ?? TEXT.lead, askedBy })
    else if (sameText(held.text, one.text) || sameText(held.asks, one.text)) {
      held.blocks ||= one.blocks
      held.answer ||= one.answer
      held.askedBy.push(...askedBy)
    } else if (!one.answer) {
      const own = `${id.slice(0, LONGEST - 8)}-${fingerprint(`${id} ${one.text}`)}`
      clashes.set(own, id)
      put(one, own, title)
    }
  }
  for (const one of run.questions) put(one, questionId(one))
  for (const { title, questions } of files) for (const one of questions) put(one, questionId(one), title)
  const all = [...byId.values()]
  const open = all.filter(({ answer }) => !answer)
  return {
    open,
    clashes: [...new Set(open.flatMap(({ id }) => clashes.get(id) ?? []))],
    /** Beantwortet, aber der Fachbereich weiß es noch nicht. */
    relay: all.filter(({ answer, askedBy }) => answer && askedBy.length).map(({ id, askedBy }) => ({ id, to: askedBy }))
  }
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
  const findings = findingsOf(run, files)
  const packages = packagesOf(run, files, findings, new Map(departments.map(({ id, title }) => [id, title])))
  const questions = questionsOf(run, files)
  const { progress, lost } = progressOf(run, departments)
  const warnings = warningsOf({ run, departments, findings, packages, questions, lost, now, behind })
  return safe({
    title: run.title,
    goal: run.goal ?? '',
    page: run.page ?? '',
    summary: {
      headline: run.summary?.headline || run.goal || run.title,
      where: run.summary?.where ?? [],
      stuck: run.summary?.stuck ?? [],
      status: statusOf(questions.open, findings),
      /** Nur wenn sie zu alt ist: von wann die Sätze stammen. */
      outdated: isStale(run, run.summary?.updated, now) ? (run.summary?.updated ?? '') : ''
    },
    progress,
    cost: run.cost,
    recent: run.recent,
    updated: new Date(now).toISOString(),
    counts: STAGES.map((stage) => ({ stage, count: packages.filter((pack) => pack.stage === stage).length })),
    packages,
    questions: questions.open,
    relay: questions.relay,
    pace: run.pace,
    departments: departments.map((one) => ({
      title: one.title,
      problem: one.problem,
      ...(readable(one) && { state: one.state, doing: one.doing, updated: one.updated, session: one.session })
    })),
    findings,
    warnings: warnings.map(({ text }) => text),
    /** Was davon auch jemanden angeht, der nur den Bericht liest. */
    warningsPrinted: warnings.flatMap(({ printed }) => printed ?? [])
  })
}
export type Overview = ReturnType<typeof overview>
