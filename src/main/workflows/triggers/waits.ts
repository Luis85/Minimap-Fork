/**
 * Die Warteknoten aller Läufe einer Umgebung: Ein Ereignis, das Öffnen und die Uhr bieten jedem wartenden Lauf an
 * weiterzugehen. Was dabei noch zu lesen bleibt, merkt sich diese Stelle bis zum nächsten Durchgang.
 */
import type { AbsolutePath, EventId } from '../../../shared/brands'
import type { WorkflowNode } from '../../../shared/workflows/model'
import type { createDispatch } from '../monitor/dispatch'
import type { createWorkflowRuns } from '../runs'
import { resumeDecisions, type DecisionSource } from './decision-wait'
import type { createFactsWait } from './facts-wait'
import type { TriggerSources } from './sources'
import { resumeWaits } from './wait'
import { resumeWindow } from './window-wait'

interface Parts {
  environment: AbsolutePath
  source: TriggerSources
  runs: ReturnType<typeof createWorkflowRuns>
  accept: ReturnType<typeof createDispatch>['accept']
  decisions: DecisionSource
  resumeFacts: ReturnType<typeof createFactsWait>['resume']
  owns?: (() => boolean) | undefined
  /** Ob ein Auftrag dieser Aufgabe jetzt beginnen könnte: Er braucht kein Fenster, oder eines ist da und geladen. */
  hasPlace(node: WorkflowNode): boolean
}

export function createWaits(parts: Parts) {
  const { environment, source, runs, accept } = parts
  let remaining = new Map<string, EventId>()
  return async function waits(mode: Parameters<typeof resumeWaits>[4]) {
    const all = runs.list()
    if ('reason' in all) return
    const next = mode.kind === 'event' ? remaining : new Map<string, EventId>()
    const owns = () => !parts.owns || parts.owns()
    const checks = { ...source, environment, all: all.runs, previous: remaining, next, owns }
    for (const run of all.runs) {
      if (!owns()) return
      await resumeWaits(checks, run, runs, accept, mode)
      // Benannte Entscheidungen und geprüfte Bedingungen fragt die Uhr, kein Ereignis.
      if (mode.kind !== 'tick' || !owns()) continue
      await resumeDecisions(parts.decisions, environment, run, runs, accept, owns)
      resumeWindow(run, runs, accept, parts.hasPlace)
      await parts.resumeFacts(environment, run, runs, accept, owns)
    }
    if (mode.kind !== 'event') remaining = next
  }
}
