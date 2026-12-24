/** Liest den Entwurf einer Idee aus ihrem Worktree (remote-control/21); was sich nicht lesen lässt, fehlt darin. */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { readDraft, type RemoteDraft } from '../../shared/remote/draft'
import type { NativeIdea } from '../../shared/sessions/native-idea'
import { ISSUE_FILE } from '../../shared/workflow/markdown'
import type { RemoteSources } from './sources'

const MAX_TICKETS = 100
const options = { maxBytes: 200_000 }

export async function ideaDraft(
  files: RemoteSources['files'],
  cwd: AbsolutePath,
  { area }: NativeIdea
): Promise<RemoteDraft> {
  const folder = childEntry(ROOT_ENTRY, '.scratch', area)
  if (!folder) return readDraft(undefined, [])
  const issues = childEntry(folder, 'issues')
  const text = async (path: EntryPath | undefined): Promise<string | undefined> => {
    const read = path && (await files.readText(cwd, path, options))
    return read && 'text' in read ? read.text : undefined
  }
  const listed = await files.list(cwd, issues)
  const names = ('reason' in listed ? [] : listed)
    .filter(({ name, kind }) => kind === 'file' && ISSUE_FILE.test(name))
    .map(({ name }) => name)
    .sort((one, other) => one.localeCompare(other, 'en', { numeric: true }))
    .slice(0, MAX_TICKETS)
  const [spec, ...tickets] = await Promise.all([
    text(childEntry(folder, 'spec.md')),
    ...names.map((name) => text(childEntry(issues, name)))
  ])
  return readDraft(
    spec,
    names.map((file, index) => ({ file, text: tickets[index] ?? '' }))
  )
}
