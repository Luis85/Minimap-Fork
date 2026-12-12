/**
 * Was die Oberfläche an Aufträgen zeigt und anbietet (design-studio/17, Q10,
 * N2, N5, Clickdummy C07, C12): welcher Knopf die Vorschau abschließt und was
 * die Zeile über der Liste zum letzten Auftrag des Prototyps sagt. Ohne Vue.
 */
import type { Session } from '../../../shared/session'
import type { HandoffRecord, HandoffState } from '../../../shared/studio/handoff'

/** `send`: frei, gleich hinaus; `enqueue`: läuft oder braucht dich, „Wartet“; `resume`: erst fortsetzen. */
export type PreviewAction = 'send' | 'enqueue' | 'resume'

type SessionNow = Pick<Session, 'status' | 'location'> | undefined

/** Muss die Session erst fortgesetzt werden: beendet, oder sie läuft woanders (Q10). */
export const needsResume = (session: SessionNow): boolean =>
  !session || session.status === 'ended' || session.location === 'terminal'

export function previewAction(session: SessionNow): PreviewAction {
  if (needsResume(session)) return 'resume'
  return session?.status === 'free' ? 'send' : 'enqueue'
}

/** Die Aktionen der Zeile über der Liste. */
export type StripAction = 'hold' | 'discard' | 'deliver' | 'resume'

export interface HandoffStrip {
  id: string
  /** Das Wort zum Zustand; `ended`: „Session beendet“ an einem wartenden Auftrag. */
  word: HandoffState | 'ended'
  /** Amber: Er wartet auf etwas. */
  strong: boolean
  actions: StripAction[]
}

/** Der letzte Auftrag des Prototyps, der nicht verworfen ist; `undefined`, wenn es keinen gibt. */
export function latestHandoff(
  handoffs: readonly HandoffRecord[],
  prototype: string | undefined
): HandoffRecord | undefined {
  return handoffs.find((record) => record.prototype === prototype && record.state !== 'discarded')
}

export function handoffStrip(record: HandoffRecord, session: SessionNow): HandoffStrip {
  const { id, state } = record
  if (state === 'waiting' && needsResume(session)) return { id, word: 'ended', strong: false, actions: ['resume'] }
  if (state === 'waiting') return { id, word: state, strong: true, actions: ['hold'] }
  if (state === 'held') return { id, word: state, strong: false, actions: ['discard', 'deliver'] }
  return { id, word: state, strong: false, actions: [] }
}
