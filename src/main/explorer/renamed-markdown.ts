import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { isMarkdownName } from '../../shared/explorer'
import { relativePath } from '../../shared/workflow/paths'
import type { EnvironmentFiles } from '../ports/environment-files'

const noMatch = { movedTo: undefined }

/** Eine Umbenennung hat dieselbe Dateikennung. Nur eindeutige Treffer im selben
 * Verzeichnis anbieten. Keine Verweise verfolgen und keine Unterordner durchsuchen.
 * `undefined` bedeutet, dass die Suche wegen eines Fehlers unvollständig ist. */
export async function renamedMarkdown(files: EnvironmentFiles, root: AbsolutePath, entry: EntryPath, identity: string) {
  const parent = relativePath(entry.split('/').slice(0, -1).join('/'), true)
  if (parent === undefined) return noMatch
  const listing = await files.list(root, parent)
  if ('reason' in listing) return listing.reason === 'missing' || listing.reason === 'outside' ? noMatch : undefined
  const candidates = listing.filter((item) => item.kind === 'file' && isMarkdownName(item.name))
  let match: EntryPath | undefined
  for (const item of candidates) {
    const path = childEntry(parent, item.name)
    if (!path || relativePath(path) !== path || path === entry) return noMatch
    const stat = await files.stat(root, path)
    if ('reason' in stat) return undefined
    if (stat.identity !== identity) continue
    if (match) return noMatch
    match = path
  }
  return { movedTo: match }
}
