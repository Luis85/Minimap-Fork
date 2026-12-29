/** Gemeinsamer Bestand aller Rückmeldungen des Profils. Eine ID benennt genau einen Entwurf. */
import type { FeedbackDraft } from '../../shared/feedback'
import type { AtomicStore } from './atomic-store'

export type FeedbackRestart =
  | { value: { reason: 'corrupt' | 'unsupported-version'; restart: () => 'saved' | 'changed' | 'unavailable' } }
  | { reason: 'unavailable' | 'changed' }

export type FeedbackDraftStore = AtomicStore<
  {
    drafts: FeedbackDraft[]
    /** Offene Versuche, zu denen auch ein gelöschter Beleg passen könnte. */
    ambiguous?: string[]
  },
  'unsupported-version'
> & {
  /** Nur für unbrauchbare Bestände. Erst `restart` sichert genau diesen Stand und ersetzt ihn einmalig. */
  prepareRestart?(): FeedbackRestart
}
