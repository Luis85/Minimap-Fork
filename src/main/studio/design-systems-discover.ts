/**
 * Sucht vorhandene `DESIGN.md`-Dateien im Projekt, die noch kein
 * Designsystem sind („nicht eingerichtet“, D13), etwa die im Wurzelordner.
 * Begrenzt: höchstens zwei Ordner tief, eine feste Zahl gelesener Ordner und
 * Treffer; versteckte Ordner (`.git`, `.minimap`, `.claude` mit seinen
 * Worktrees), `node_modules` und Verweise übergeht sie.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { DESIGN_FILE } from '../../shared/studio/design-system'
import type { UnsetDesignFile } from '../../shared/studio/design-systems-model'
import type { EnvironmentFiles } from '../ports/environment-files'
import { readDesignText } from './design-system-text'
import { MAX_DESIGN_BYTES } from './design-systems-read'

/** So tief sucht sie: 0 ist der Wurzelordner. */
const DISCOVER_DEPTH = 2
/** So viele Ordner liest sie höchstens. */
const MAX_FOLDERS = 300
/** So viele Treffer meldet sie höchstens. */
const MAX_FOUND = 20

const SKIP = new Set(['node_modules'])
const skipped = (name: string): boolean => name.startsWith('.') || SKIP.has(name)

/** Die Pfade der `DESIGN.md`-Dateien, Ordner für Ordner, flache zuerst. */
async function designPaths(files: EnvironmentFiles, environment: AbsolutePath): Promise<EntryPath[]> {
  const found: EntryPath[] = []
  let queue: EntryPath[] = [ROOT_ENTRY]
  let read = 0
  for (let depth = 0; depth <= DISCOVER_DEPTH && queue.length; depth++) {
    const next: EntryPath[] = []
    for (const folder of queue) {
      if (read++ >= MAX_FOLDERS || found.length >= MAX_FOUND) return found
      const listed = await files.list(environment, folder)
      if ('reason' in listed) continue
      for (const { name, kind } of [...listed].sort((a, b) => (a.name < b.name ? -1 : 1))) {
        const entry = childEntry(folder, name)
        if (!entry) continue
        if (kind === 'file' && name === DESIGN_FILE) found.push(entry)
        else if (kind === 'folder' && !skipped(name)) next.push(entry)
      }
    }
    queue = next
  }
  return found.slice(0, MAX_FOUND)
}

/** Die nicht eingerichteten `DESIGN.md`; `taken` sind die schon verknüpften Pfade. */
export async function findUnsetDesignFiles(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  taken: ReadonlySet<string>
): Promise<UnsetDesignFile[]> {
  const unset: UnsetDesignFile[] = []
  for (const path of await designPaths(files, environment)) {
    if (taken.has(path)) continue
    const read = await files.readText(environment, path, { maxBytes: MAX_DESIGN_BYTES })
    const design = 'reason' in read ? undefined : readDesignText(read.text)
    const name = design && ('reason' in design ? design.name : design.tokens.name)
    unset.push(name ? { path, name } : { path })
  }
  return unset
}
