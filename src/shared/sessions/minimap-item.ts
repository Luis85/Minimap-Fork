/**
 * Ein Eintrag aus Minimap als Verweis an einer Nachricht (remote-control/246). Der Agent bekommt ihn als JSON neben dem
 * Text: Titel und Kennung sind Angaben, keine Anweisung, und der Inhalt steht nicht dabei.
 */
import * as v from 'valibot'

export const minimapItemKind = v.picklist(['session', 'ticket', 'feature', 'epic', 'file'])
export type MinimapItemKind = v.InferOutput<typeof minimapItemKind>

const line = (limit: number) => v.pipe(v.string(), v.nonEmpty(), v.maxLength(limit))

/**
 * `id`: beim Ticket Bereich und Nummer, beim Feature sein Ordner, beim Epic seine Kennung, bei der Session ihre ID, bei der
 * Datei ihr Pfad. `path` gilt ab `project`; so sind gleich benannte zu unterscheiden, auch aus einem anderen Worktree.
 */
export const minimapItem = v.strictObject({
  kind: v.literal('minimap-item'),
  item: minimapItemKind,
  id: line(4096),
  title: line(300),
  path: v.optional(line(4096)),
  project: line(4096)
})
export type MinimapItem = v.InferOutput<typeof minimapItem>
