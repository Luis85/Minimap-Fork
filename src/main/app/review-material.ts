import { createHash } from 'node:crypto'
import { isFullHash } from '../../shared/git/history'
import { MAX_PROMPT } from '../../shared/contract/values'
import type { Ticket } from '../../shared/workflow/model'
import type { Assignment } from '../../shared/workflow/assignment'
import type { Worktrees } from '../git'
import type { AbsolutePath } from '../../shared/brands'
import type { WorktreeDetails, CommittedFile, UncommittedFile } from '../../shared/git/worktree-details'

/** Die Selbsteinschätzung steckt auch im Patch der Ticketdatei.
 * Keine Tickettexte, Sitzungsverläufe oder Commit-Kommentare an die Review. */
function excluded(path: string) {
  return /(?:^|\/)issues\/[^/]+\.md$/i.test(path) || path.startsWith('.minimap/')
}

export async function reviewMaterial(
  root: AbsolutePath,
  item: Ticket,
  original: Assignment | null,
  trees: Pick<Worktrees, 'details' | 'reviewDiff'>
) {
  const path = item.worktree
  if (!path || !original || !original.criteria.length || original.sources.some((s) => s.text === null)) return
  const details = await trees.details(root, path)
  if (!details.ok || !details.head || !isFullHash(details.head)) return
  const changes = await changesOf(root, path, details, trees)
  if (!changes?.length) return
  const head = details.head
  const brief = JSON.stringify({ original, head, changes })
  const revision = createHash('sha256').update(brief).digest('hex')
  return { brief, head, revision }
}

/** Die Reihenfolge geht ins Kennzeichen ein. Bei Umbenennungen beide Namen prüfen. */
function* reviewFiles(files: CommittedFile[], uncommitted: UncommittedFile[]) {
  for (const [source, entries] of [
    ['committed', files],
    ['open', uncommitted]
  ] as const) {
    for (const entry of entries) {
      if (excluded(entry.path) || (entry.from && excluded(entry.from))) continue
      yield { source, entry }
    }
  }
}

async function changesOf(
  root: AbsolutePath,
  path: string,
  details: WorktreeDetails,
  trees: Pick<Worktrees, 'reviewDiff'>
) {
  const { files, uncommitted } = details
  if (!files || !uncommitted || files.length !== details.fileCount) return
  const changes = []
  let remaining = MAX_PROMPT
  for (const { source, entry } of reviewFiles(files, uncommitted)) {
    const patch = await trees.reviewDiff(root, { path, source, file: entry.path })
    if ('reason' in patch || patch.binary) return
    const change = { source, path: entry.path, from: entry.from, change: entry.change, hunks: patch.hunks }
    remaining -= JSON.stringify(change).length
    if (remaining <= 0) return
    changes.push(change)
  }
  return changes
}
