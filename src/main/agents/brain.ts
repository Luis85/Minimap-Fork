/**
 * Kann der Agent in einer Umgebung gerade denken, und wenn nicht, warum (REL-5)? Vor jedem Beschluss fragt die Laufzeit
 * neu; für die Anzeige gilt ein Stand eine Minute lang, außer jemand öffnet das Verzeichnis oder die Anmeldung ändert sich
 * (`forget`). Den Grund nennen Status und Antwort (AGENT-30).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { BrainStop } from '../../shared/contract/minimap-agents'
import type { AgentThoughts } from './thought'

const SHOWN_MS = 60_000

export function createBrain(
  thoughts: Pick<AgentThoughts, 'connected'>,
  { now, changed }: { now(): number; changed(): void }
) {
  const known = new Map<AbsolutePath, { stop: BrainStop | undefined; asked: number }>()

  /** Fragt neu; ein anderer Grund als der zuletzt gezeigte ändert den Stand für jedes Fenster. */
  async function ask(at: AbsolutePath): Promise<BrainStop | undefined> {
    const answer = await thoughts.connected(at).catch(() => ({ reason: 'unavailable' }) as const)
    const stop = answer === true ? undefined : answer.reason
    const before = known.get(at)
    known.set(at, { stop, asked: now() })
    if (before && before.stop !== stop) changed()
    return stop
  }

  /** Für die Anzeige: der Stand der letzten Minute, sonst ein neuer. */
  async function recent(at: AbsolutePath): Promise<BrainStop | undefined> {
    const last = known.get(at)
    return last && now() - last.asked < SHOWN_MS ? last.stop : ask(at)
  }

  return {
    ask,
    recent,
    /** Warum es eben keinen Gedanken gab; geht es inzwischen wieder, war der Anbieter gerade nicht da. */
    why: async (at: AbsolutePath): Promise<BrainStop> => (await recent(at)) ?? 'unavailable',
    forget(): void {
      known.clear()
      changed()
    }
  }
}
export type AgentBrain = ReturnType<typeof createBrain>
