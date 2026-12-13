import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { gitFolder } from '../../shared/git/worktrees'
import { readTicket } from '../../shared/workflow/markdown'
import type { Ticket } from '../../shared/workflow/model'
import type { EnvironmentFiles } from '../ports/environment-files'

/** Das Ticket unter `base`; `undefined`, wenn die Datei fehlt, nicht lesbar ist oder kein Ticket ist. */
async function ticketAt(files: EnvironmentFiles, base: AbsolutePath, entry: EntryPath): Promise<Ticket | undefined> {
  const read = await files.readText(base, entry)
  return 'reason' in read ? undefined : readTicket(entry, read.text, read.version)
}

/**
 * Das Ticket und der Ordner, aus dem es gilt: Hat das Ticket schon einen
 * Worktree, seine Fassung dort (worktree-management/12); fehlt sie dort, die
 * des Hauptordners. `undefined`, wenn keine lesbar ist.
 */
export async function startingTicket(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  existing: string | undefined,
  entry: EntryPath
): Promise<{ ticket: Ticket; base: AbsolutePath } | undefined> {
  if (existing !== undefined) {
    const there = await ticketAt(files, gitFolder(existing), entry)
    if (there) return { ticket: there, base: gitFolder(existing) }
  }
  const ticket = await ticketAt(files, environmentPath, entry)
  return ticket && { ticket, base: environmentPath }
}

/**
 * Legt die Dateien `needed`, die im Worktree fehlen, als Kopie aus dem
 * Hauptordner hinein; was dort schon liegt, bleibt. Schreibt nie in den
 * Hauptordner und nie über eine vorhandene Datei. Gibt die Dateien zurück,
 * die sich nicht hineinlegen ließen.
 */
export async function intoWorktree(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  folder: AbsolutePath,
  needed: readonly EntryPath[]
): Promise<EntryPath[]> {
  const failed: EntryPath[] = []
  for (const entry of needed) {
    if (!('reason' in (await files.readText(folder, entry)))) continue
    if (!(await copied(files, { from: environmentPath, to: folder }, entry))) failed.push(entry)
  }
  return failed
}

/** Kopiert eine Datei aus dem Hauptordner in den Worktree; nie über eine vorhandene. */
async function copied(
  files: EnvironmentFiles,
  { from, to }: { from: AbsolutePath; to: AbsolutePath },
  entry: EntryPath
): Promise<boolean> {
  const main = await files.readText(from, entry)
  if ('reason' in main) return false
  const parent = childEntry(ROOT_ENTRY, ...entry.split('/').slice(0, -1))
  // `makeFolder` gibt sonst einen Text (`created`, `exists`); `'reason' in` ginge auf einem Text nicht.
  if (parent !== undefined && typeof (await files.makeFolder(to, parent, { parents: true })) === 'object') return false
  return !('reason' in (await files.createExclusive(to, entry, main.text)))
}
