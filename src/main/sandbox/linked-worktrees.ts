/**
 * Die Worktrees eines Repositorys, wie Git sie selbst verzeichnet (`.git/worktrees/<Name>/gitdir`), auch an anderen
 * Orten. Von der Platte statt aus der Anzeige: Die kennt sie nur, solange ein Fenster offen ist, und vor dem Löschen
 * einer Sandbox ist keines mehr offen.
 */
import { dirname, resolve } from 'node:path'
import { absolutePath, entryPath, type AbsolutePath } from '../../shared/brands'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { SandboxFolders } from '../ports/sandbox-folders'

const LIST = '.git/worktrees'

/** `undefined`: Das Verzeichnis lässt sich nicht lesen, es kann also einen unbekannten Worktree geben. */
export async function linkedWorktrees(
  files: Pick<EnvironmentFiles, 'readText'>,
  folders: Pick<SandboxFolders, 'names'>,
  repository: AbsolutePath
): Promise<AbsolutePath[] | undefined> {
  const names = await folders.names(absolutePath(resolve(repository, LIST)))
  if ('reason' in names) return undefined
  const found: AbsolutePath[] = []
  for (const name of names) {
    const read = await files.readText(repository, entryPath(`${LIST}/${name}/gitdir`))
    // Ohne diese Datei ist der Eintrag für Git keiner mehr.
    if ('reason' in read && read.reason === 'missing') continue
    if ('reason' in read || read.text.trim() === '') return undefined
    // Der Pfad kann relativ zum Eintrag stehen (`worktree.useRelativePaths`).
    found.push(absolutePath(dirname(resolve(repository, LIST, name, read.text.trim()))))
  }
  return found
}
