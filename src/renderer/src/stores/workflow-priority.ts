/**
 * Die Priorität schreiben (workflow-board/61): eine Bewegung im Feature Backlog
 * schreibt genau eine Liste der Workflow-Konfiguration, über dasselbe Speichern
 * mit Schutz gegen gleichzeitige Änderungen wie „Workflow konfigurieren“.
 * Bewegungen gehen nacheinander hinaus; jede baut auf dem Stand nach der
 * vorigen auf, sonst käme die zweite mit dem alten Stand der Datei als
 * „geändert“ zurück.
 */
import type { Feature, WorkflowConfig } from '../../../shared/workflow/model'
import {
  withEpicOrder,
  withFeatureOrder,
  type PriorityList,
  type PriorityRefusal
} from '../../../shared/workflow/priority-moves'

type ConfigOutcome = { kind: 'saved' | 'invalid' | 'changed' | 'failed' }

/** `ok`: geschrieben; sonst der Grund aus einer geschlossenen Menge, die Ansicht nennt ihn als Wort. */
export type PriorityMove = { ok: true } | { ok: false; reason: PriorityRefusal }

interface Deps {
  config: () => WorkflowConfig | undefined
  features: () => readonly Feature[]
  saveConfig: (next: WorkflowConfig) => Promise<ConfigOutcome>
}

export function priorityActions({ config, features, saveConfig }: Deps) {
  let queue: Promise<unknown> = Promise.resolve()

  async function write(list: PriorityList, next: readonly string[]): Promise<PriorityMove> {
    const current = config()
    if (!current) return { ok: false, reason: 'not-ready' }
    const changed =
      list.kind === 'epics'
        ? { config: withEpicOrder(current, next) }
        : withFeatureOrder(current, features(), list.epic, next)
    if ('reason' in changed) return { ok: false, reason: changed.reason }
    const outcome = await saveConfig(changed.config).catch(() => ({ kind: 'failed' as const }))
    return outcome.kind === 'saved' ? { ok: true } : { ok: false, reason: outcome.kind }
  }

  /** Schreibt die neue Folge einer Liste, nach allen Bewegungen davor. */
  function move(list: PriorityList, next: readonly string[]): Promise<PriorityMove> {
    const result = queue.then(() => write(list, next))
    queue = result
    return result
  }

  return { move }
}
