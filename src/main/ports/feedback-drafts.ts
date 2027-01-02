/** Gemeinsamer Bestand aller Rückmeldungen des Profils. Eine ID benennt genau einen Entwurf. */
import type { FeedbackDraft } from '../../shared/feedback'
import type { AtomicStore } from './atomic-store'

export type FeedbackRestart =
  | { value: { kind: 'move'; path: string } }
  | {
      value: {
        kind: 'backup'
        path: string
        source: string
        reason: 'corrupt' | 'unsupported-version'
        restart: () => 'saved' | 'changed' | 'unavailable'
      }
    }
  | { reason: 'unavailable' | 'changed' }

export type FeedbackDraftStore = AtomicStore<
  {
    drafts: FeedbackDraft[]
  },
  'unsupported-version'
> & {
  /** Der Nutzer verschiebt eine verknüpfte Entwurfsdatei selbst. Sonst sichert erst `restart` den Stand am genannten Ort. */
  prepareRestart?(): FeedbackRestart
}
