/**
 * `minimap serve --folder <Ordner>`, mehrfach möglich (agenten-zugriff/47, E80): die CLI liest und prüft die Ordner, und
 * der Kern bekommt sie als `--folder=<kanonischer Pfad>`. Ein Argument je Ordner und immer ein voller Pfad: So hält
 * Electron keinen Ordner für einen eigenen Schalter.
 */
import { constants } from 'node:fs'
import { access, realpath, stat } from 'node:fs/promises'
import { resolve } from 'node:path'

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

/**
 * Der Ordner in kanonischer Form, wenn ihn der Kern öffnen kann: dieselbe Prüfung wie beim Öffnen
 * (`open-environment.ts`). Ein Import von dort brächte Fenster und Wächter in das Programm der CLI, und es startete nicht.
 */
async function openable(folder: string): Promise<string | undefined> {
  try {
    const path = await realpath(folder)
    await access(path, constants.R_OK | constants.X_OK)
    return (await stat(path)).isDirectory() ? path : undefined
  } catch {
    return undefined
  }
}

/** Jeder Ordner in kanonischer Form; `undefined`, wenn sich einer nicht öffnen lässt. */
export async function openableFolders(folders: readonly string[], cwd: string): Promise<readonly string[] | undefined> {
  const found = await Promise.all(folders.map((folder) => openable(resolve(cwd, folder))))
  const folderPaths = found.filter((folder) => folder !== undefined)
  return folderPaths.length === found.length ? [...new Set(folderPaths)] : undefined
}

/** Die Argumente für das Programm der App. */
export const folderArguments = (folders: readonly string[]): string[] => folders.map((folder) => `${GIVEN}${folder}`)

/** Die Ordner aus den Argumenten, mit denen die CLI den Kern startete. */
export const foldersFrom = (args: readonly string[]): string[] =>
  args.filter((argument) => argument.startsWith(GIVEN)).map((argument) => argument.slice(GIVEN.length))
