/**
 * Das View-Model des Dialogs „Anforderungen importieren“ (workflow-board/61), ohne Vue: was die Quelle liefert
 * (`SourceScan`), die Wahl des Nutzers (`ImportChoices`), die Vorschau (`Preview`) und der Schritt (`ImportPhase`).
 * Die Vorbelegung folgt der Spec (Entscheidungen 3 und 4). Die echte Rechnung macht der Plan aus 59 unter
 * `src/shared/workflow/import/`; hier steht nur, was der Clickdummy zum Zählen braucht. Beim Bau zieht der Teil mit
 * den Typen nach `src/renderer/src/workflow/`, die Rechnung ersetzt der Plan.
 */
import { ticketTypes, type TriageStatus } from '@src/shared/workflow/model'
import type { FileReason } from '@src/shared/file-problem'

export type TicketType = (typeof ticketTypes)[number]
export type TypeTarget = 'epic' | 'feature' | 'ticket' | 'skip'
export const typeTargets: readonly TypeTarget[] = ['epic', 'feature', 'ticket', 'skip']

/** Die Felder der Frontmatter, aus denen der Import liest. */
export interface FieldNames {
  type: string
  parent: string
  status: string
  name: string
  description: string
  order: string
}
export const fieldKeys: readonly (keyof FieldNames)[] = ['type', 'parent', 'status', 'name', 'description', 'order']
export const defaultFields: FieldNames = {
  type: 'type',
  parent: 'parent',
  status: 'status',
  name: 'title',
  description: 'description',
  order: 'order'
}

/** Ein gefundener Typ; `name: null` sind die Dateien ohne Typ. `imported`: davon schon einmal importiert. */
export interface FoundType {
  name: string | null
  count: number
  imported: number
}

/** Ein gefundener Status der Tickets; `''` ist der leere. */
export interface FoundStatus {
  value: string
  count: number
}

export type ProblemKind = 'parentMissing' | 'duplicateNames' | 'withoutFeature'
export const problemKinds: readonly ProblemKind[] = ['parentMissing', 'duplicateNames', 'withoutFeature']

/** Was das Lesen der Quelle liefert. */
export interface SourceScan {
  path: string
  files: number
  types: readonly FoundType[]
  statuses: readonly FoundStatus[]
  /** Epics, deren ID oder Titel es schon gibt (Entscheidung 7). */
  existingEpics: number
  problems: Readonly<Record<ProblemKind, readonly string[]>>
}

export interface TypeChoice {
  target: TypeTarget
  kind: TicketType
}

export interface ImportChoices {
  fields: FieldNames
  types: Record<string, TypeChoice>
  statuses: Record<string, TriageStatus>
}

/** Schlüssel eines Typs in der Wahl; Dateien ohne Typ haben einen eigenen. */
export const typeKey = (type: FoundType): string => type.name ?? '\u0000'

/** Vorbelegung nach Entscheidung 3, ohne Groß- und Kleinschreibung. */
export function defaultTypeChoice(name: string | null): TypeChoice {
  const lower = name?.toLowerCase() ?? ''
  if (lower === 'epic') return { target: 'epic', kind: 'task' }
  if (lower === 'feature') return { target: 'feature', kind: 'task' }
  if (lower === 'bug' || lower === 'issue') return { target: 'ticket', kind: 'bug' }
  if (['pbi', 'userstory', 'story', 'task'].includes(lower)) return { target: 'ticket', kind: 'task' }
  return { target: 'skip', kind: 'task' }
}

const statusDefaults: Record<string, TriageStatus> = {
  done: 'resolved',
  closed: 'resolved',
  resolved: 'resolved',
  removed: 'wontfix',
  rejected: 'wontfix',
  'in progress': 'claimed',
  'in test': 'ready-for-human',
  'in review': 'ready-for-human',
  ready: 'ready-for-agent'
}

/** Vorbelegung nach Entscheidung 4; alles andere und der leere Status: `needs-triage`. */
export const defaultStatus = (value: string): TriageStatus => statusDefaults[value.toLowerCase()] ?? 'needs-triage'

export function defaultChoices(scan: SourceScan, fields: FieldNames = defaultFields): ImportChoices {
  return {
    fields: { ...fields },
    types: Object.fromEntries(scan.types.map((type) => [typeKey(type), defaultTypeChoice(type.name)])),
    statuses: Object.fromEntries(scan.statuses.map(({ value }) => [value, defaultStatus(value)]))
  }
}

export interface PreviewProblem {
  kind: ProblemKind
  files: readonly string[]
}

export interface Preview {
  epics: { fresh: number; reused: number }
  features: number
  tickets: number
  skipped: number
  alreadyImported: number
  problems: readonly PreviewProblem[]
  /** Dateien, die „Importieren“ schreibt: `spec.md` je Feature, dazu „Ohne Feature“, und die Tickets. */
  writes: number
}

/** Zählt nach der Wahl: neue Dateien je Stufe, Übersprungenes, schon Importiertes und die Problemzeilen. */
export function previewOf(scan: SourceScan, choices: ImportChoices): Preview {
  const sum = (target: TypeTarget, pick: (type: FoundType) => number): number =>
    scan.types
      .filter((type) => choices.types[typeKey(type)]?.target === target)
      .reduce((total, type) => total + pick(type), 0)
  const fresh = (type: FoundType): number => type.count - type.imported
  const epics = sum('epic', (type) => type.count)
  const epicsNew = sum('epic', fresh)
  const reused = Math.min(epics, epics - epicsNew + scan.existingEpics)
  const features = sum('feature', fresh)
  const tickets = sum('ticket', fresh)
  const problems = tickets
    ? problemKinds.filter((kind) => scan.problems[kind].length).map((kind) => ({ kind, files: scan.problems[kind] }))
    : []
  const loose = problems.some(({ kind }) => kind === 'withoutFeature') ? 1 : 0
  return {
    epics: { fresh: epics - reused, reused },
    features,
    tickets,
    skipped: sum('skip', (type) => type.count),
    alreadyImported: sum('feature', (type) => type.imported) + sum('ticket', (type) => type.imported),
    problems,
    writes: features + tickets + loose
  }
}

export interface Failure {
  path: string
  reason: FileReason
}

/** Der Schritt des Dialogs. */
export type ImportPhase =
  | { kind: 'choose' }
  | { kind: 'reading' }
  | { kind: 'mapping' }
  | { kind: 'writing'; done: number; total: number }
  | { kind: 'done'; epics: number; features: number; tickets: number; created: number; failed: readonly Failure[] }

export type ImportResult = Extract<ImportPhase, { kind: 'done' }>

/** Das Ergebnis aus der Vorschau: Gescheiterte `spec.md` fehlen bei den Features, die übrigen bei den Tickets. */
export function resultOf(preview: Preview, failed: readonly Failure[]): ImportResult {
  const loose = preview.problems.some(({ kind }) => kind === 'withoutFeature') ? 1 : 0
  const failedSpecs = failed.filter(({ path }) => path.endsWith('/spec.md')).length
  return {
    kind: 'done',
    epics: preview.epics.fresh,
    features: preview.features + loose - failedSpecs,
    tickets: preview.tickets - (failed.length - failedSpecs),
    created: preview.writes - failed.length,
    failed
  }
}

/** Alles, was der Dialog zeigt; die Daten kommen als Props, die Wahl geht als Ereignis zurück. */
export interface ImportDialogView {
  phase: ImportPhase
  scan: SourceScan | null
  /** Der gewählte Ordner, auch während er gelesen wird. */
  path: string | null
  choices: ImportChoices
  fieldsOpen: boolean
  /** `null`: noch keine oder eine veraltete Vorschau; „Importieren“ ist dann aus. */
  preview: Preview | null
  /** Problemzeilen, die aufgeklappt sind. */
  openProblems: readonly ProblemKind[]
}

/** „Vorschau“ geht, sobald gelesen ist und es Dateien gibt. */
export const canPreview = (view: ImportDialogView): boolean =>
  view.phase.kind === 'mapping' && !!view.scan?.files && !view.preview

/** „Importieren“ geht erst mit frischer Vorschau, die etwas zu schreiben hat. */
export const canImport = (view: ImportDialogView): boolean =>
  view.phase.kind === 'mapping' && !!view.preview && view.preview.writes > 0
