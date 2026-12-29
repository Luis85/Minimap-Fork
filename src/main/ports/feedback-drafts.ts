/** Gemeinsamer Bestand aller Rückmeldungen des Profils. Eine ID benennt genau einen Entwurf. */
import type { FeedbackDraft } from '../../shared/feedback'
import type { AtomicStore } from './atomic-store'

export type FeedbackDraftStore = AtomicStore<{ drafts: FeedbackDraft[] }, 'unsupported-version'>
