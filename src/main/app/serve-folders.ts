/**
 * `minimap serve --folder <Ordner>`, mehrfach möglich (agenten-zugriff/47, E80): die CLI liest und prüft die Ordner, und
 * der Kern bekommt sie als `--folder=<kanonischer Pfad>`. Ein Argument je Ordner und immer ein voller Pfad: So hält
 * Electron keinen Ordner für einen eigenen Schalter.
 */
import { resolve } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { openableFolder } from '../environment/openable-folder'

const FLAG = '--folder'
const GIVEN = `${FLAG}=`

/** Die Ordner hinter `serve`, wie der Nutzer sie nennt; `undefined`, wenn dort etwas anderes oder kein Wert steht. */
export function readFolders(argv: readonly string[]): readonly string[] | undefined {
  const folders: string[] = []
  for (let at = 0; at < argv.length; at += 1) {
    const argument = argv[at] ?? ''
    if (argument !== FLAG && !argument.startsWith(GIVEN)) return undefined
    const folder = argument === FLAG ? argv[++at] : argument.slice(GIVEN.length)
    // Wie bei jedem Flag der CLI: `--folder --json` nennt keinen Ordner.
    if (!folder || (argument === FLAG && folder.startsWith('--'))) return undefined
    folders.push(folder)
  }
  return folders
}

/** Jeder Ordner in kanonischer Form; `undefined`, wenn sich einer nicht öffnen lässt. */
export async function openableFolders(
  folders: readonly string[],
  cwd: string
): Promise<readonly AbsolutePath[] | undefined> {
  const found = await Promise.all(folders.map((folder) => openableFolder(resolve(cwd, folder)).catch(() => undefined)))
  const openable = found.filter((folder) => folder !== undefined)
  return openable.length === found.length ? [...new Set(openable)] : undefined
}

/** Die Argumente für das Programm der App. */
export const folderArguments = (folders: readonly string[]): string[] => folders.map((folder) => `${GIVEN}${folder}`)

/** Die Ordner aus den Argumenten, mit denen die CLI den Kern startete. */
export const foldersFrom = (args: readonly string[]): string[] =>
  args.filter((argument) => argument.startsWith(GIVEN)).map((argument) => argument.slice(GIVEN.length))
