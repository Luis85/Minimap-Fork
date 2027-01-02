/** Prüft auch indirekte Ziele (Fassungen, Notizen und Papierkorb). Den Zugriff selbst schützt der Datei-Port. */
import { join } from 'node:path'
import type { CallerInEnvironment } from '../../shared/agent-api/caller'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { outsideGitFolder } from '../../shared/git/explore'
import { isRelativeInside } from '../../shared/path-containment'
import { closedAt } from '../ports/data-folder'
import type { EnvironmentFiles, Refused } from '../ports/environment-files'

type Refusal = Refused<'outside' | 'credential-file'>
export type CheckWrite = (path: string, tree?: boolean) => Promise<Refusal | undefined>
const outside = { reason: 'outside' } as const

/** Für den Papierkorb muss schon vor dem Verschieben der ganze Inhalt offen sein. */
async function checkTree(
  files: EnvironmentFiles,
  root: AbsolutePath,
  folder: EntryPath,
  caller: CallerInEnvironment,
  signal?: AbortSignal
): Promise<Refusal | undefined> {
  signal?.throwIfAborted()
  const children = await files.list(root, folder)
  signal?.throwIfAborted()
  if (!Array.isArray(children)) return outside
  const credentials = await files.dataFolder?.credentialsIn(join(root, folder), caller, { projects: [root] })
  for (const { name, kind } of children) {
    signal?.throwIfAborted()
    const path = childEntry(folder, name)
    if (!path || !outsideGitFolder(name)) return outside
    if (await credentials?.(name)) return { reason: 'credential-file' }
    if (kind === 'folder') {
      const denied = await checkTree(files, root, path, caller, signal)
      if (denied) return denied
    }
  }
  return undefined
}

// Einen Verweis in einem Zwischenordner muss auch der Schutz für noch fehlende Ziele erkennen.
async function directEntry(files: EnvironmentFiles, root: AbsolutePath, path: string) {
  let entry = ROOT_ENTRY
  for (const name of path.split('/')) {
    const next = childEntry(entry, name)
    if (!next) return undefined
    entry = next
    const kind = await files.kind(root, entry, { follow: false })
    if (kind === 'link') return undefined
    if (typeof kind !== 'string') return kind.reason === 'missing' ? ({ kind: 'missing' } as const) : undefined
    if (entry === path) return { entry, kind }
  }
  return undefined
}

export function checkWrite(
  files: EnvironmentFiles,
  root: AbsolutePath,
  caller: CallerInEnvironment,
  signal?: AbortSignal
): CheckWrite {
  const closed = files.dataFolder && closedAt(files.dataFolder, caller)
  return async (path, tree = false) => {
    signal?.throwIfAborted()
    if (!isRelativeInside(path) || !outsideGitFolder(path)) return outside
    const target = await directEntry(files, root, path)
    if (!target) return outside
    const denied = await closed?.(join(root, path), { content: true, tree, projects: [root] })
    if (denied) return denied === 'credential-file' ? { reason: denied } : outside
    if (tree && target.kind === 'folder') return checkTree(files, root, target.entry, caller, signal)
    return undefined
  }
}
