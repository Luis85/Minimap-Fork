/**
 * Bis wohin jeder Chat gelesen ist (remote-control/294): `userData/chat-reads.json`, je Session die Nummer des letzten
 * gesehenen Ereignisses. Unter `since` steht, seit wann Minimap das führt; beim ersten Start ist es jetzt.
 */
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatReadStore } from '../../ports/chat-reads'
import { contentOf, writeFailure } from '../../ports/stored-content'

const SINCE = 'since'

export function jsonChatReads(data: Pick<AppData, 'read' | 'setKey'>, now: () => number = Date.now): ChatReadStore {
  const file = APP_FILES.chatReads
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: Map<string, number> | undefined
  function known(): Map<string, number> {
    if (kept) return kept
    const read = data.read(file)
    const isMark = (entry: [string, unknown]): entry is [string, number] => Number.isSafeInteger(entry[1])
    const found = new Map(Object.entries(contentOf(read) ?? {}).filter(isMark))
    // Ohne Anfang, auch bei einer unlesbaren Datei, gilt alles Vorhandene als gelesen.
    if (!found.has(SINCE)) {
      found.set(SINCE, now())
      if (read.ok) writeFailure(data.setKey(file, SINCE, found.get(SINCE)))
    }
    kept = found
    return found
  }
  return {
    since: () => known().get(SINCE)!,
    of: (session) => known().get(session),
    mark(session, sequence) {
      if (writeFailure(data.setKey(file, session, sequence))) return false
      known().set(session, sequence)
      return true
    },
    forget(session) {
      if (writeFailure(data.setKey(file, session, undefined))) return false
      known().delete(session)
      return true
    }
  }
}
