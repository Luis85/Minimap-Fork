import * as v from 'valibot'
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { isMarkdownName } from '../../shared/explorer'
import { markdownPath } from '../../shared/markdown-draft'
import { relativePath } from '../../shared/workflow/paths'
import type { EnvironmentFiles, WrittenFile } from '../ports/environment-files'

const noMatch = { movedTo: undefined }

/** Nur für die Vorschau. Die Kennung kann nach dem Löschen erneut vergeben werden. */
export function renameIdentity({ identity, generation }: WrittenFile): string {
  return JSON.stringify([identity, generation])
}

/** Eine Umbenennung hat dieselbe Dateikennung. Nur eindeutige Treffer im selben
 * Verzeichnis anbieten. Keine Verweise verfolgen und keine Unterordner durchsuchen.
 * `undefined` bedeutet, dass die Suche wegen eines Fehlers unvollständig ist. */
export async function renamedMarkdown(files: EnvironmentFiles, root: AbsolutePath, entry: EntryPath, identity: string) {
  const directory = entry.split('/').slice(0, -1).join('/')
  const parent = relativePath(directory, true)
  if (parent === undefined || parent !== directory) return noMatch
  const listing = await files.list(root, parent)
  if ('reason' in listing) return listing.reason === 'missing' || listing.reason === 'outside' ? noMatch : undefined
  const candidates = listing.filter((item) => item.kind === 'file' && isMarkdownName(item.name))
  let match: EntryPath | undefined
  for (const item of candidates) {
    const path = childEntry(parent, item.name)
    if (!path || path === entry || item.name.includes('\0')) return noMatch
    // Ein auf diesem System gelisteter Nachbar kann ein weiterer harter Verweis sein,
    // auch wenn sein Name als Ziel der Vorschau nicht zulässig wäre.
    const stat = await files.stat(root, path)
    if ('reason' in stat) return undefined
    if (renameIdentity(stat) !== identity) continue
    if (match || !v.is(markdownPath, path)) return noMatch
    match = path
  }
  return { movedTo: match }
}
