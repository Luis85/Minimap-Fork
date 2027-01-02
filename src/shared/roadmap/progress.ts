/**
 * Der Fortschritt eines Vorhabens aus den Tickets des Boards (remote-control/570), für die App und `npm run ueberblick`.
 * Nennt es ein Release, zählt dessen Umfang, sonst die Tickets seiner Epics und Bereiche, auch die alten; jede Zahl sagt
 * mit `basis`, woher sie stammt. Rein: Derselbe Bestand ergibt immer dasselbe.
 */
import type { ReadRelease } from '../releases/model'
import {
  countedTickets,
  releaseEntries,
  scopeProgress,
  ticketsOf,
  type ScopeTicket,
  type ShippedProgress,
  type TicketProgress
} from '../releases/scope'
import { isReleaseVersion } from '../releases/version'
import { columnOf, reviewColumn } from '../workflow/board'
import type { Feature, Ticket, WorkflowConfig } from '../workflow/model'
import type { Reference, Undertaking } from './parser'

/** Was eine Spalte des Boards bedeutet, unabhängig von ihrem Titel; `other`: keine der bekannten. */
export const COLUMN_ROLES = ['triage', 'clarify', 'ready', 'build', 'review', 'done', 'other'] as const
export type ColumnRole = (typeof COLUMN_ROLES)[number]

/** So viele Tickets stehen in einer Spalte. */
export interface ColumnCount {
  title: string
  role: ColumnRole
  count: number
}

/** Der Teil eines Bereichs (im Code `Feature`), den die Auswertung braucht. */
export type Area = Pick<Feature, 'id' | 'epic' | 'sunset'>
export type CountedTicket = ScopeTicket & Pick<Ticket, 'type' | 'stage'>

/** Das Board, aus dem gezählt wird. */
export interface ProgressBoard {
  config: WorkflowConfig
  areas: readonly Area[]
  tickets: readonly CountedTicket[]
}

function roleOfColumn(column: string, config: WorkflowConfig): ColumnRole {
  if (column === reviewColumn(config)?.id) return 'review'
  const { mapping } = config
  const roles: [string, ColumnRole][] = [
    [mapping.resolved, 'done'],
    [mapping['needs-triage'], 'triage'],
    [mapping['needs-info'], 'clarify'],
    [mapping['ready-for-agent'], 'ready'],
    [mapping.claimed, 'build']
  ]
  return roles.find(([id]) => id === column)?.[1] ?? 'other'
}

/** Was die Spalte eines Tickets bedeutet. */
export const roleOf = (ticket: Pick<Ticket, 'status' | 'stage'>, config: WorkflowConfig): ColumnRole =>
  roleOfColumn(columnOf(ticket, config), config)

/** Die Tickets je Spalte, in der Reihenfolge des Boards, ohne leere Spalten. */
export function countColumns(
  tickets: readonly Pick<Ticket, 'status' | 'stage'>[],
  config: WorkflowConfig
): ColumnCount[] {
  const counts = new Map<string, number>()
  for (const ticket of tickets) {
    const column = columnOf(ticket, config)
    counts.set(column, (counts.get(column) ?? 0) + 1)
  }
  return config.columns
    .map(({ id, title }) => ({ title, role: roleOfColumn(id, config), count: counts.get(id) ?? 0 }))
    .filter(({ count }) => count > 0)
}

/** Die Bereiche hinter den Verweisen; ein Epic steht für alle seine Bereiche. */
export function areasOf(references: readonly Reference[], areas: readonly Pick<Area, 'id' | 'epic'>[]): Set<string> {
  return new Set(
    references.flatMap((reference) => {
      if (reference.kind === 'area') return [reference.id]
      return reference.kind === 'epic' ? areas.filter(({ epic }) => epic === reference.id).map(({ id }) => id) : []
    })
  )
}

/** Ob ein Ticket zu den Verweisen gehört. */
export function belongsTo(
  references: readonly Reference[],
  areas: readonly Pick<Area, 'id' | 'epic'>[]
): (ticket: Pick<Ticket, 'feature' | 'type'>) => boolean {
  const own = areasOf(references, areas)
  const without = new Set(references.flatMap((reference) => (reference.kind === 'without' ? [reference.id] : [])))
  const has = (kind: Reference['kind']) => references.some((reference) => reference.kind === kind)
  const [all, bugs] = [has('all'), has('bugs')]
  return ({ feature, type }) => !without.has(feature) && (all || (bugs && type === 'bug') || own.has(feature))
}

/** Warum es zum Release eines Vorhabens keine Zahlen gibt. */
export const PLAN_PROBLEMS = ['invalid-version', 'missing', 'unreadable'] as const
type PlanProblem = (typeof PLAN_PROBLEMS)[number]

/** Die Plandatei eines Release (`<Basisordner>/releases/plan/<version>.md`), oder warum sie nicht zählt. */
export type ReleasePlan = ReadRelease | { state: 'missing' } | { state: 'unreadable' }

/**
 * Die Zahlen eines Vorhabens mit ihrer Herkunft:
 * - `release`: der Umfang des genannten Release; `missing` Einträge darin gibt es auf dem Board nicht, `partly`: Ein Teil
 *   der Plandatei ist ungültig und zählt nicht. Nur hier ist ein Anteil aussagekräftig. `without` wirkt hier nicht: Was
 *   zum Release gehört, sagt allein seine Plandatei.
 * - `shipped`: Das Release ist veröffentlicht, die Zahl steht fest.
 * - `release-unavailable`: Es nennt ein Release, dessen Umfang sich nicht lesen ließ. Die Bereiche zählen dann nicht
 *   ersatzweise, sonst sähe eine andere Zahl aus wie die des Release.
 * - `references`: alle Tickets, auf die es zeigt, auch alte.
 * - `none`: Es zeigt auf keine Tickets.
 */
export type Progress =
  | ({ basis: 'release'; columns: ColumnCount[]; missing: number; partly: boolean } & TicketProgress)
  | ({ basis: 'shipped'; columns: ColumnCount[]; partly: boolean } & ShippedProgress)
  | { basis: 'release-unavailable'; reason: PlanProblem }
  | { basis: 'references'; columns: ColumnCount[]; total: number }
  | { basis: 'none' }

function planOf(version: string, planned: ReleasePlan | undefined) {
  if (!isReleaseVersion(version)) return { reason: 'invalid-version' } as const
  if (!planned || planned.state === 'missing') return { reason: 'missing' } as const
  if (planned.state === 'unreadable' || planned.state === 'invalid') return { reason: 'unreadable' } as const
  return planned
}

/** Der Fortschritt aus dem Umfang eines Release. */
function releaseCounts(
  version: string,
  { config, areas, tickets }: ProgressBoard,
  planned: ReleasePlan | undefined
): Progress {
  const plan = planOf(version, planned)
  if ('reason' in plan) return { basis: 'release-unavailable', reason: plan.reason }
  const board = { features: areas, tickets, epics: config.epics }
  const partly = plan.state === 'partly-invalid'
  // Einmal aufgelöst, für Spalten und Fortschritt.
  const entries = releaseEntries(plan.release, board)
  const own = ticketsOf(entries)
  if (plan.release.status === 'released')
    return {
      basis: 'shipped',
      columns: countColumns(own, config),
      partly,
      shipped: new Set(plan.release.shipped).size
    }
  // Verworfenes steht nur unter `discarded`: So ergeben die Spalten zusammen `total`.
  const columns = countColumns(countedTickets(own, board), config)
  return { basis: 'release', columns, partly, ...scopeProgress(entries, board) }
}

/** Die Verweise, die Tickets meinen; ein Pull Request ist keines, und `without` nimmt nur weg. */
const pointsAtTickets = ({ kind }: Reference): boolean => kind !== 'pull-request' && kind !== 'without'

/** Der Fortschritt eines Vorhabens. `planned`: die Plandatei seines Release, nur nötig, wenn es eines nennt. */
export function undertakingProgress(
  { release, references }: Pick<Undertaking, 'release' | 'references'>,
  board: ProgressBoard,
  planned?: ReleasePlan
): Progress {
  if (release) return releaseCounts(release, board, planned)
  if (!references.some(pointsAtTickets)) return { basis: 'none' }
  const own = board.tickets.filter(belongsTo(references, board.areas))
  return { basis: 'references', columns: countColumns(own, board.config), total: own.length }
}
