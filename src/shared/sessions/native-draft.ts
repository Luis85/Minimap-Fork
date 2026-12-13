import * as v from 'valibot'
import { prompt } from '../contract/values'
import { nativePlan } from './native-plan'
import { nativeMessage } from './native-provider'
import { identifier, options, nativeSessionId } from './native-values'

// Nur Namen von Anhängen. Lauf-IDs, Freigaben und automatisches Weitersenden sind flüchtig.
const message = {
  quote: v.pipe(v.string(), v.maxLength(4096)),
  references: nativeMessage.references
}
const savedOptions = v.pipe(
  options,
  v.check((item) => item.profile !== 'workspace' && (!item.shell || item.profile === 'approval'))
)
const queued = v.strictObject({ ...message, id: identifier, text: nativeMessage.prompt, options: savedOptions })
export const savedDraft = v.strictObject({
  revision: identifier,
  plan: v.optional(nativePlan),
  planning: v.optional(v.literal(true)),
  ...message,
  text: prompt,
  options: v.optional(savedOptions),
  items: v.pipe(
    v.array(queued),
    v.maxLength(50),
    v.check((rows) => new Set(rows.map((item) => item.id)).size === rows.length)
  )
})
export type SavedDraft = v.InferOutput<typeof savedDraft>
export const draftWrite = v.strictObject({
  sessionId: nativeSessionId,
  previous: v.nullable(identifier),
  draft: savedDraft
})
export type DraftWrite = v.InferOutput<typeof draftWrite>
