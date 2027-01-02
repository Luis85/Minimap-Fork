import * as v from 'valibot'
import { PREVIEW_TEXT_BYTES } from './explorer'
import { reviewReference } from './review-notes'
import { markdownPath } from './markdown-draft'
import { integer } from './markdown-history-policy'

const notes = v.exactOptional(v.array(reviewReference))
const path = markdownPath
const id = v.pipe(v.string(), v.uuid())
const name = v.pipe(
  v.string(),
  v.minLength(1),
  v.maxLength(100),
  v.check((value) => value.trim().length > 0)
)
export const versionText = v.pipe(v.string(), v.maxLength(2 * PREVIEW_TEXT_BYTES))
export const localVersion = v.strictObject({
  id,
  path,
  at: integer(0, Number.MAX_SAFE_INTEGER),
  bytes: integer(0, 8 * PREVIEW_TEXT_BYTES),
  kind: v.picklist(['automatic', 'named', 'before', 'review', 'handoff']),
  notes,
  name: v.nullable(name)
})
export type LocalVersion = v.InferOutput<typeof localVersion>

export const historyFields = {
  list: { path },
  checkpoint: {
    path,
    notes,
    expected: v.exactOptional(v.nullable(id)),
    kind: v.picklist(['review', 'handoff']),
    text: versionText
  },
  open: { path, id },
  name: { path, name, text: versionText },
  restore: { path, id, current: versionText },
  remove: { path, id }
}
export const historyAction = v.variant('action', [
  v.strictObject({ action: v.literal('list'), ...historyFields.list }),
  v.strictObject({ action: v.literal('checkpoint'), ...historyFields.checkpoint }),
  v.strictObject({ action: v.literal('open'), ...historyFields.open }),
  v.strictObject({ action: v.literal('name'), ...historyFields.name }),
  v.strictObject({ action: v.literal('restore'), ...historyFields.restore }),
  v.strictObject({ action: v.literal('remove'), ...historyFields.remove })
])
export const historyReply = v.union([
  v.object({ entries: v.array(localVersion), text: v.exactOptional(versionText) }),
  v.object({ reason: v.picklist(['unavailable', 'missing', 'full']) })
])
export type HistoryAction = v.InferOutput<typeof historyAction>
export type HistoryReply = v.InferOutput<typeof historyReply>
