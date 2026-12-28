/**
 * Port „Minimap-Agenten“ (agents-actors-and-personas/71): was die Oberfläche und der Rest des Kerns von der Laufzeit
 * der Agenten sehen. Nur der Zusammenbau importiert `src/main/agents/`; alle anderen nehmen diesen Port.
 */
import type { AgentProfile } from '../../shared/agent-profiles/model'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentOverview, AgentThoughtRef } from '../../shared/contract/minimap-agents'
import type { Disposable } from './disposable'

export interface MinimapAgents {
  /** Nur die Inbox startet Projektagenten, solange die Laufzeit deren Turn-Optionen nicht vollständig übernimmt. */
  projectInbox?: {
    active(root: AbsolutePath, profile: AgentProfile): Promise<boolean>
    onChange(listener: (root: AbsolutePath) => void): Disposable
  }
  /**
   * Die Agenten der Umgebung mit Status und „Warum?“; ohne Inbox oder ohne offene Umgebung keine. Ob sie denken können,
   * fragt es neu; mit `recent` genügt ein Stand der letzten Minute.
   */
  overview(environment: AbsolutePath, options?: { recent?: boolean }): Promise<AgentOverview[]>
  /** Bricht einen laufenden oder auf sein geschlossenes Fenster wartenden Gedanken ab; `false`: Es gibt ihn nicht (mehr). */
  stop(environment: AbsolutePath, thought: AgentThoughtRef): boolean
  /** Meldet, dass sich der Stand eines Agenten geändert hat; das Ergebnis meldet ab. */
  onChange(listener: () => void): Disposable
}
