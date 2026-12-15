import * as v from 'valibot'
import { request } from './define'
import { filledPath } from './values'

// Pflichtfelder prüfen, den ursprünglichen Wortlaut einschließlich Zeilenumbrüchen behalten.
const nonBlank = v.pipe(v.string(), v.regex(/\S/))
const fields = {
  kind: v.picklist(['interview', 'observation']),
  source: nonBlank,
  text: nonBlank
}
export const researchNote = v.strictObject({
  id: v.pipe(v.string(), v.uuid()),
  createdAt: v.pipe(v.string(), v.isoTimestamp()),
  ...fields
})
const refused = v.object({ reason: v.picklist(['unavailable', 'corrupt', 'newer', 'failed']) })
const result = v.union([v.object({ notes: v.array(researchNote) }), refused])
export type ResearchNote = v.InferOutput<typeof researchNote>
export type ResearchDraft = Pick<ResearchNote, 'kind' | 'source' | 'text'>
export type ResearchResult = v.InferOutput<typeof result>

// Nur zum Abgleich beim Ordnerwechsel. Maßgeblich ist die Umgebung des Absenders.
const scope = { environment: filledPath }
export const researchPool = {
  list: request('research-pool.list', { in: v.strictObject(scope), out: result, reads: true }),
  create: request('research-pool.create', { in: v.strictObject({ ...scope, ...fields }), out: result })
}
