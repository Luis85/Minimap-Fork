/**
 * Ein Zustellversuch behält seine Marke von der ersten Prüfung bis zum Ende des Wartens.
 * „Zurückhalten“ und „Verwerfen“ beenden ihn sofort, auch wenn eine Prüfung noch läuft.
 * Die Antwort auf die Abschaltfrage gilt damit nie für ein erneutes Senden danach.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { HandoffResult } from '../../shared/contract/studio-handoffs'
import type { Refused } from '../../shared/file-problem'
import type { HandoffRecord } from '../../shared/studio/handoff'

type Target = Pick<HandoffRecord, 'id' | 'prototype' | 'session'>
type Decision = 'held' | 'discarded'

interface Preparation extends Target {
  environment: AbsolutePath
  key: symbol
  decision?: Decision
  result?: Promise<HandoffResult>
}

export const stopped: Refused<'failed'> = { reason: 'failed' }

export function createHandoffPreparation(live: ReadonlyMap<string, { key: symbol }>, disposed: () => boolean) {
  const preparing = new Map<string, Preparation>()

  /** Zwei Klicks auf denselben Auftrag teilen sich die Arbeit und erfahren beide, wenn sie abbricht. */
  async function prepare(
    environment: AbsolutePath,
    target: Target,
    start: (work: Preparation) => Promise<HandoffResult>
  ): Promise<HandoffResult> {
    const { id, prototype, session } = target
    const current = preparing.get(id)
    if (current) return current.environment === environment && current.result ? current.result : { reason: 'gone' }
    const work: Preparation = { environment, id, prototype, session, key: live.get(id)?.key ?? Symbol() }
    preparing.set(id, work)
    work.result = run()
    return work.result

    async function run(): Promise<HandoffResult> {
      try {
        const result = await start(work)
        // Auch „Zurückgehalten“ mit ok würde im Fenster die Session fortsetzen.
        if (disposed()) return stopped
        // Der alte Klick erfährt seine eigene Antwort. Ein abgeschicktes Enter zählt in jedem Fall.
        if (work.decision && !('ok' in result && result.state === 'sent')) return { ok: true, state: work.decision }
        return result
      } catch (error) {
        if (disposed()) return stopped
        if (work.decision) return { ok: true, state: work.decision }
        throw error
      } finally {
        if (preparing.get(id) === work) preparing.delete(id)
      }
    }
  }

  function cancel(id: string, decision: Decision): void {
    const work = preparing.get(id)
    if (!work) return
    work.decision = decision
    preparing.delete(id)
  }

  /** Beim ersten Zustellversuch steht derselbe Auftrag noch in beiden Listen. */
  const runningKeys = () => [...new Set([...preparing.values(), ...live.values()].map(({ key }) => key))]

  return { prepare, preparing, cancel, runningKeys }
}
