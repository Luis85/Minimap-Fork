/**
 * Die Sessions an einem Ticket oder Feature: ihre Liste `sessions:` im Kopf der Datei. Beide Schreiber gehen von der
 * ganzen bisherigen Liste aus und lehnen ab, wenn sie sich nicht ganz lesen lässt (workflow-board/92).
 */
import type { SessionId } from '../brands'
import { editList } from './head'
import type { HeadEdit } from './head-lines'

/** Trägt die Session ein; steht sie schon dort, bleibt die Liste bis auf Doppelte gleich. */
export const withSession = (markdown: string, sessionId: SessionId): HeadEdit =>
  editList(markdown, 'sessions', (ids) => [...new Set([...ids, sessionId])])

/** Trägt die Sessions aus; wird die Liste leer, fällt das Feld weg. Ohne eine von ihnen bleibt der Text, wie er ist. */
export function withoutSessions(markdown: string, sessionIds: readonly SessionId[]): HeadEdit {
  const gone: ReadonlySet<string> = new Set(sessionIds)
  return editList(markdown, 'sessions', (ids) => {
    const rest = ids.filter((id) => !gone.has(id))
    if (rest.length === ids.length) return ids
    return rest.length ? rest : undefined
  })
}
