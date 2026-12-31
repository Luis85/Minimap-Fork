/** Entwürfe und Versandstand in der Oberfläche (release/08). */
import {
  FEEDBACK_LIMITS,
  type FeedbackDraft,
  type FeedbackFields,
  type FeedbackPost,
  type FeedbackSummary
} from '../../../shared/feedback'
import type { HostInfo } from '../../../shared/host'
import { currentLocale, m } from '../composables/use-i18n'

export function blankFeedback(): FeedbackFields {
  return { kind: 'problem', title: '', description: '', steps: '', includeVersion: true, includeSystem: true }
}

export function sameFields(a: FeedbackFields, b: FeedbackFields): boolean {
  return (
    a.kind === b.kind &&
    a.title === b.title &&
    a.description === b.description &&
    a.steps === b.steps &&
    a.includeVersion === b.includeVersion &&
    a.includeSystem === b.includeSystem
  )
}

/** Die Textfelder bleiben auch bei zu großem eingefügtem Text vollständig sichtbar und kopierbar. */
export function tooLong(fields: FeedbackFields) {
  return (
    fields.title.length > FEEDBACK_LIMITS.title ||
    fields.description.length > FEEDBACK_LIMITS.body ||
    fields.steps.length > FEEDBACK_LIMITS.body
  )
}

export function summaryOf({ id, revision, fields, status, updatedAt }: FeedbackDraft): FeedbackSummary {
  return { id, revision, updatedAt, title: fields.title, state: status.kind }
}

export function feedbackDate(when: number): string {
  return new Date(when).toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' })
}

export function copyOf({ title, body }: Pick<FeedbackPost, 'title' | 'body'>): string {
  return title ? title + '\n\n' + body : body
}

/** Keine Meldungen der CLI, Pfade oder interne Fehler ins Fenster übernehmen. */
export function feedbackNotice(reason: string | undefined, platform: HostInfo['id']): string {
  if (!reason) return ''
  const words = m().feedback
  if (reason === 'gh-missing') return platform === 'win32' ? words.missingWindows : words.missingUnix
  if (reason === 'over-limit') return words.overLimit
  if (reason === 'unconfirmed') return words.unconfirmed
  if (reason === 'feedback-incomplete') return words.incomplete
  if (reason === 'feedback-too-long') return words.tooLong
  if (reason === 'unclear') return words.unknown
  if (reason === 'feedback-released') return words.released
  const messages: Readonly<Record<string, string>> = words.errors
  return Object.hasOwn(messages, reason) ? messages[reason]! : words.failed
}
