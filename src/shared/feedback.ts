/** Das feste Ziel und die sichtbaren Angaben einer öffentlichen Rückmeldung zu Minimap (release/08). */
import * as v from 'valibot'

export const FEEDBACK_REPOSITORY = 'MichaelKayos/Minimap'

const positive = v.pipe(v.number(), v.safeInteger(), v.minValue(1))

/** Die Konto-ID bleibt bei einer Umbenennung erhalten. Der sichtbare Name gehört zur Zustimmung. */
export const feedbackAccount = v.strictObject({
  id: positive,
  login: v.pipe(v.string(), v.regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/))
})
export type FeedbackAccount = v.InferOutput<typeof feedbackAccount>

/** Nur Links auf die angegebene Nummer im festen Ziel dürfen aus dem Profil ins Fenster gelangen. */
export const feedbackIssue = v.pipe(
  v.strictObject({ number: positive, url: v.string() }),
  v.check(({ number, url }) => url === `https://github.com/${FEEDBACK_REPOSITORY}/issues/${number}`)
)
export type FeedbackIssue = v.InferOutput<typeof feedbackIssue>

/** In der Vorschau und bei der späteren Suche steht derselbe Wortlaut wie beim Senden. */
const feedbackPost = v.strictObject({ author: feedbackAccount, title: v.string(), body: v.string() })
export type FeedbackPost = v.InferOutput<typeof feedbackPost>

/** Beim Sichern gilt die Grenze je Feld. Für ein Issue zählt der ganze Text samt Überschriften und Zusätzen. */
export const FEEDBACK_LIMITS = { title: 256, description: 65_536, steps: 65_536 } as const

export function feedbackTooLong({ title, body }: Pick<FeedbackPost, 'title' | 'body'>): boolean {
  return title.length > FEEDBACK_LIMITS.title || body.length > FEEDBACK_LIMITS.description
}

export const feedbackId = v.pipe(v.string(), v.uuid())
const feedbackRef = v.strictObject({ id: feedbackId, revision: positive })
export type FeedbackRef = v.InferOutput<typeof feedbackRef>

/** Titel und Beschreibung dürfen beim Schreiben und lokalen Sichern noch leer sein. */
const feedbackFields = v.strictObject({
  kind: v.picklist(['problem', 'idea']),
  title: v.string(),
  description: v.string(),
  steps: v.string(),
  includeVersion: v.boolean(),
  includeSystem: v.boolean()
})
export type FeedbackFields = v.InferOutput<typeof feedbackFields>

/** Nur ohne Bezug entsteht eine neue Rückmeldung. ID, Versandstand und Link vergibt die App. */
export const feedbackEdit = v.strictObject({ ref: v.optional(feedbackRef), fields: feedbackFields })
export type FeedbackEdit = v.InferOutput<typeof feedbackEdit>

const updatedAt = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8_640_000_000_000_000))
/** Der Date-Kopf von GitHub liefert ganze Sekunden. Die Rechneruhr belegt keinen Versand. */
export function validFeedbackTime(time: number): boolean {
  return Number.isSafeInteger(time) && time > 0 && time <= 8_640_000_000_000_000 && time % 1000 === 0
}

const attemptedAt = v.pipe(v.number(), v.check(validFeedbackTime))
const status = v.variant('kind', [
  v.strictObject({ kind: v.literal('draft') }),
  // Ältere offene Versuche besitzen keine belegte Zeit. Sie brauchen eine Entscheidung im Fenster.
  v.strictObject({ kind: v.literal('unclear'), post: feedbackPost, attemptedAt: v.exactOptional(attemptedAt) }),
  v.strictObject({
    kind: v.literal('published'),
    post: feedbackPost,
    issue: feedbackIssue,
    postedBy: v.optional(feedbackAccount)
  })
])
export const feedbackDraft = v.strictObject({ ...feedbackRef.entries, updatedAt, fields: feedbackFields, status })
export type FeedbackDraft = v.InferOutput<typeof feedbackDraft>

/** Nur bei bestätigter Konto-ID darf das Fenster diesen Link zur Zuordnung anbieten. */
export type FeedbackCandidate = FeedbackIssue & { own: boolean }
export type FeedbackReview = {
  token: string
  candidates: FeedbackCandidate[]
  canRelease: boolean
  timeUnknown: boolean
}
export type FeedbackDecision = { token: string } & ({ kind: 'mine'; number: number } | { kind: 'none' })

type Status = FeedbackDraft['status']
export type FeedbackTransition =
  | Exclude<Status, { kind: 'published' }>
  | { kind: 'published'; issue: FeedbackIssue; postedBy?: FeedbackAccount }

/** Nur eine offene Veröffentlichung hat einen Ausgang. Ihr Beleg bewahrt die bestätigte Vorschau. */
export function nextFeedbackStatus(current: Status, change: FeedbackTransition): Status | undefined {
  if (change.kind === 'unclear') return current.kind === 'draft' ? change : undefined
  if (current.kind !== 'unclear') return
  if (change.kind === 'draft') return change
  const { issue, postedBy } = change
  return { kind: 'published', post: current.post, issue, ...(postedBy && { postedBy }) }
}

/** Die Liste überträgt weder die Beschreibungen noch die Konten aller früheren Rückmeldungen. */
export type FeedbackSummary = Pick<FeedbackDraft, 'id' | 'revision' | 'updatedAt'> & {
  title: string
  state: Status['kind']
}

export type FeedbackDraftFailure =
  | 'feedback-storage'
  | 'feedback-corrupt'
  | 'feedback-newer'
  | 'feedback-changed'
  | 'feedback-missing'
  | 'feedback-locked'
  | 'feedback-busy'

export function refOf({ id, revision }: FeedbackRef): FeedbackRef {
  return { id, revision }
}
