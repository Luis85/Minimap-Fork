/**
 * Die Favoriten unter den Sessions (remote-control/96): `userData/session-favorites.json`, je Session ein Schlüssel mit
 * `true`. Eine beendete Session behält ihren Eintrag: Setzt sie jemand fort, ist sie wieder ein Favorit.
 */
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { SessionFavorites } from '../../ports/session-favorites'
import { contentOf, writeFailure } from '../../ports/stored-content'

export function jsonSessionFavorites(data: Pick<AppData, 'read' | 'setKey'>): SessionFavorites {
  const file = APP_FILES.sessionFavorites
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let marked: Set<string> | undefined
  function known(): Set<string> {
    if (marked) return marked
    const read = data.read(file)
    const found = new Set(Object.entries(contentOf(read) ?? {}).flatMap(([id, on]) => (on === true ? [id] : [])))
    if (read.ok) marked = found
    return found
  }
  return {
    has: (session) => known().has(session),
    mark(session, on) {
      if (writeFailure(data.setKey(file, session, on || undefined))) return false
      if (on) known().add(session)
      else known().delete(session)
      return true
    }
  }
}
