/**
 * Die Checkpoints der Gäste im Rahmen (Ticket 09, architektur.md „Speicher und
 * Konflikte“): je Frage der zuletzt gemeldete Zustand des Gastes mit der
 * Fassung, die er zeigte. Nach einem Neustart steht er nur in der gespeicherten
 * Ansicht. Eine neue Fassung übernimmt ihn (Ticket 17); ein Checkpoint einer anderen Fassung gilt nicht.
 */
import { canonicalJson } from '../../shared/interactions/canonical-json'
import type { CheckpointView } from '../../shared/interactions/checkpoint'
import type { GuestCheckpoint, GuestState } from '../../shared/interactions/guest-checkpoint'
import type { InteractionId } from '../../shared/interactions/ids'

export function createGuestStates(viewOf: (id: InteractionId) => CheckpointView | undefined) {
  const kept = new Map<InteractionId, GuestCheckpoint>()

  /** Der Checkpoint der Frage aus diesem Lauf, sonst aus dem Speicher. */
  const stored = (id: InteractionId): GuestCheckpoint | undefined => kept.get(id) ?? viewOf(id)?.guest

  return {
    /** Der Checkpoint dieser Fassung, für die gespeicherte Ansicht; `undefined` für eine andere. */
    checkpoint(id: InteractionId, version: number): GuestCheckpoint | undefined {
      const checkpoint = stored(id)
      return checkpoint?.version === version ? checkpoint : undefined
    },
    /** Der Zustand, den ein neuer Gast dieser Fassung zurückbekommt. */
    of(id: InteractionId, version: number): GuestState | undefined {
      const checkpoint = stored(id)
      return checkpoint?.version === version ? checkpoint.state : undefined
    },
    /** Merkt den Zustand; `false`, wenn derselbe schon gilt (dann schreibt der Rahmen nicht neu). */
    keep(id: InteractionId, version: number, state: GuestState): boolean {
      const before = stored(id)
      if (before?.version === version && canonicalJson(before.state) === canonicalJson(state)) return false
      kept.set(id, { version, state })
      return true
    },
    /** Eine neue Fassung: Der Checkpoint wandert als Leseposition mit (Ticket 17, wie `carryView` im Speicher). */
    settle(id: InteractionId, version: number): void {
      const before = kept.get(id)
      if (before && before.version < version) kept.set(id, { version, state: before.state })
    }
  }
}
