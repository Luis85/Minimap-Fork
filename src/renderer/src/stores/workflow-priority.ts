/**
 * Die Priorität schreiben (workflow-board/61): eine Bewegung im Feature Backlog
 * ordnet genau eine Liste der Workflow-Konfiguration neu, über die Schlange aller
 * Schreibvorgänge der Konfiguration (`workflow-config-writes.ts`).
 *
 * Die Ansicht rechnet jede Bewegung aus der gezeigten Folge, also mit den
 * Bewegungen davor, die noch unterwegs sind. Wird eine abgelehnt, fallen die
 * Bewegungen derselben Liste weg, die schon hinter ihr warteten: Sie bauten auf
 * ihr auf und brächten sie sonst doch noch in die Datei. Die Karte springt auf
 * die gespeicherte Folge zurück, und nur die abgelehnte nennt ihren Grund.
 */
import type { Feature, WorkflowConfig } from '../../../shared/workflow/model'
import {
  withEpicOrder,
  withFeatureOrder,
  type PriorityList,
  type PriorityRefusal
} from '../../../shared/workflow/priority-moves'
import type { ConfigBuild } from './workflow-config-writes'

type ConfigOutcome = { kind: 'saved' | 'invalid' | 'changed' | 'failed' }

/** Warum eine Bewegung nicht galt: ein Grund für den Hinweis, oder `dropped` (still, s. o.). */
type MoveRefusal = PriorityRefusal | 'dropped'

/** `ok`: geschrieben; sonst der Grund aus einer geschlossenen Menge, die Ansicht nennt ihn als Wort. */
type PriorityMove = { ok: true } | { ok: false; reason: MoveRefusal }

interface Deps {
  features: () => readonly Feature[]
  update: (
    build: ConfigBuild<MoveRefusal>,
    settled: (outcome: ConfigOutcome | { kind: 'refused'; reason: MoveRefusal }) => void
  ) => Promise<ConfigOutcome | { kind: 'refused'; reason: MoveRefusal }>
}

const keyOf = (list: PriorityList): string => (list.kind === 'epics' ? 'epics' : `features:${list.epic}`)

export function priorityActions({ features, update }: Deps) {
  /** Je Liste: wie oft eine Bewegung abgelehnt wurde; was davor eingereiht wurde, fällt weg. */
  const refusals = new Map<string, number>()

  function build(list: PriorityList, next: readonly string[], current: WorkflowConfig | undefined) {
    if (!current) return { reason: 'not-ready' as const }
    const changed =
      list.kind === 'epics'
        ? { config: withEpicOrder(current, next) }
        : withFeatureOrder(current, features(), list.epic, next)
    return 'reason' in changed ? changed : changed.config
  }

  /** Schreibt die neue Folge einer Liste, nach allen Schreibvorgängen davor. */
  async function move(list: PriorityList, next: readonly string[]): Promise<PriorityMove> {
    const key = keyOf(list)
    const seen = refusals.get(key) ?? 0
    const outcome = await update(
      (current) => ((refusals.get(key) ?? 0) !== seen ? { reason: 'dropped' } : build(list, next, current)),
      (result) => {
        if (result.kind !== 'saved' && !(result.kind === 'refused' && result.reason === 'dropped')) {
          refusals.set(key, seen + 1)
        }
      }
    ).catch(() => ({ kind: 'failed' as const }))
    if (outcome.kind === 'saved') return { ok: true }
    return { ok: false, reason: outcome.kind === 'refused' ? outcome.reason : outcome.kind }
  }

  return { move }
}
