/**
 * Was der Reiter „Text“ unter den Treffern sagt (suche/06, Klickdummy): nichts
 * unter zwei Zeichen, „Suche läuft …“, ein Fehler ohne ripgrep, „Nichts passt“
 * oder wie viele Fundstellen in wie vielen Dateien.
 */
import { TEXT_SEARCH_LIMITS } from '../../../shared/text-search'
import type { SearchFailure, SearchGroup } from './app-search'

export type TextStatus =
  | { kind: 'short' }
  | { kind: 'busy' }
  | { kind: 'failed'; reason: SearchFailure }
  | { kind: 'none' }
  | { kind: 'found'; lines: number; files: number }

export function textStatus({
  query,
  busy,
  failed,
  groups
}: {
  query: string
  busy: boolean
  failed: SearchFailure | undefined
  groups: readonly SearchGroup[]
}): TextStatus {
  if (query.length < TEXT_SEARCH_LIMITS.queryMinimum) return { kind: 'short' }
  if (failed) return { kind: 'failed', reason: failed }
  if (busy) return { kind: 'busy' }
  const lines = groups.reduce((sum, { hits }) => sum + hits.length, 0)
  return lines ? { kind: 'found', lines, files: groups.length } : { kind: 'none' }
}
