/**
 * Was der Reiter „Text“ unter den Treffern sagt (suche/06, Klickdummy): nichts
 * unter zwei Zeichen, „Suche läuft …“, ein Fehler ohne ripgrep, „Nichts passt“
 * oder wie viele Fundstellen in wie vielen Dateien und Chats (suche/08), mit
 * `more`, wenn ripgrep oder der Index der Inbox (suche/10) an der Grenze aufhörte
 * („500+“). Fiel ripgrep aus, steht der Fehler unten; die Chats darüber bleiben.
 */
import { TEXT_SEARCH_LIMITS } from '../../../shared/text-search'
import type { SearchFailure, SearchGroup } from './app-search'

type TextStatus =
  | { kind: 'short' }
  | { kind: 'busy' }
  | { kind: 'failed'; reason: SearchFailure }
  | { kind: 'none' }
  | { kind: 'found'; lines: number; files: number; chats: number; more: boolean }

export function textStatus({
  query,
  busy,
  failed,
  truncated = false,
  groups
}: {
  query: string
  busy: boolean
  failed: SearchFailure | undefined
  truncated?: boolean
  groups: readonly SearchGroup[]
}): TextStatus {
  if (query.length < TEXT_SEARCH_LIMITS.queryMinimum) return { kind: 'short' }
  if (failed) return { kind: 'failed', reason: failed }
  if (busy) return { kind: 'busy' }
  const lines = groups.reduce((sum, { hits }) => sum + hits.length, 0)
  const chats = groups.filter(({ hits }) => hits[0]?.source === 'chat-text').length
  return lines ? { kind: 'found', lines, files: groups.length - chats, chats, more: truncated } : { kind: 'none' }
}
