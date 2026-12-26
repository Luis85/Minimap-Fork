/**
 * Löscht einen Ordner mit allem darin durch die Tür (`door.ts`, agenten-zugriff/65): Jeder Ordner wird für sich
 * festgehalten und gefragt, bevor darin etwas verschwindet. `rm` mit `recursive` geht über Pfade; ein Ordner, den
 * jemand währenddessen gegen einen Verweis tauscht, führte es hinaus. Verweise darin löscht es, ohne ihnen zu folgen.
 */
import { chmod, lstat, readdir, rmdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { Refused } from '../../ports/environment-files'
import { platform } from '../platform'
import type { Door } from './door'
import { codeOf, removeLink } from './write'

/** Unter Windows scheitert `unlink` an einer schreibgeschützten Datei; `rm` nimmt den Schutz ebenso weg. */
async function removeFile(path: string): Promise<void> {
  try {
    await unlink(path)
  } catch (error) {
    if (platform.id !== 'win32' || codeOf(error) !== 'EPERM') throw error
    await chmod(path, 0o666)
    await unlink(path)
  }
}

const removeOther = async (path: string): Promise<void> =>
  (await lstat(path)).isSymbolicLink() ? removeLink(path) : removeFile(path)

/** Der Grund, wenn ein Ordner darin gesperrt oder getauscht ist; was vorher weg war, bleibt weg. Fehler gehen weiter. */
export async function removeTree(door: Door, target: string): Promise<Refused | undefined> {
  if (!(await lstat(target)).isDirectory()) return (await door.near(target, removeOther)) ?? undefined
  const folders = await door.look(target, async (path) => {
    const entries = await readdir(path, { withFileTypes: true })
    for (const entry of entries) if (!entry.isDirectory()) await removeOther(join(path, entry.name))
    return entries.filter((entry) => entry.isDirectory()).map(({ name }) => name)
  })
  if (!Array.isArray(folders)) return folders
  for (const name of folders) {
    const refused = await removeTree(door, join(target, name))
    if (refused) return refused
  }
  return (await door.near(target, (path) => rmdir(path))) ?? undefined
}
