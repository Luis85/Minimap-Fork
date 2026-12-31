/** Eine bereits gesicherte Warteschlangenzeile auch ohne Antwort ans Fenster anhalten. */
import * as v from 'valibot'
import type { SavedDraft } from './native-draft'
import { editedId, manualStart } from './native-queue-ids'
import { identifier } from './native-values'

export const queuePause = v.object({
  previous: identifier,
  revision: identifier,
  id: v.pipe(identifier, v.check(manualStart))
})
export type QueuePause = v.InferOutput<typeof queuePause>

type Row = SavedDraft['items'][number]
type Request = Pick<Row, 'references' | 'options'> & {
  commandId: string
  prompt: string
  planAction?: unknown
  attachments?: readonly unknown[] | undefined
}

function matches(row: Row, request: Request) {
  const { model, effort, profile, shell } = row.options
  const options = request.options
  if (model !== options.model || effort !== options.effort || profile !== options.profile || shell !== options.shell)
    return false
  // Das Antwortzitat wird beim Start hinter die Verweise der Zeile gestellt.
  const sent = row.quote ? [...row.references, { kind: 'quote', text: row.quote }] : row.references
  return row.text === request.prompt && JSON.stringify(sent) === JSON.stringify(request.references)
}

/** Nur die tatsächlich abgewiesene Fassung darf ihre Kennung wechseln.
 * Auch wenn ein anderes Fenster inzwischen umsortiert hat, bleibt dessen übriger Entwurf erhalten. */
export function pauseSavedRow(saved: SavedDraft | undefined, request: Request) {
  if (!saved || request.planAction || request.attachments?.length) return
  const row = saved.items.find(({ id }) => id === request.commandId)
  if (!row || manualStart(row.id) || !matches(row, request)) return
  const id = editedId(row.id, true)
  const revision = crypto.randomUUID()
  const items = saved.items.map((item) => (item === row ? { ...item, id } : item))
  return { draft: { ...saved, revision, items }, pause: { previous: saved.revision, revision, id } }
}
