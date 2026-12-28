/** Ein Pull Request als Datensatz im Ordner, für Tests (git/14), ohne eine Erweiterung: Kern-Tests bleiben ohne sie grün. */
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import type { PullRequest } from '@src/shared/pull-requests'

export const HEAD = 'a'.repeat(40)
export const BASE = 'b'.repeat(40)

/** Ein Datensatz im Ordner und seine Datei. */
export function recorded(id: string, more: Partial<PullRequest> = {}) {
  const draft = { contextId: 'c', title: id, description: '', tickets: [], branch: `feature/${id}`, base: 'main' }
  const pr: PullRequest = { ...newRecord(id, draft), ...more }
  return { pr, file: { [`.minimap/pull-requests/${id}.md`]: writeRecord(pr) } }
}
