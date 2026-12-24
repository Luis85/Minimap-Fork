/**
 * Findet die Boards eines Bereichs, für „Whiteboard öffnen“ und für die Bibliothek (gemeinsames-system.md,
 * Entscheidung 4): jede `*.canvas` unter der
 * Wurzel, an ihrem Ort, ohne sie zu verschieben oder zu lesen. Verweisen folgt
 * die Suche nicht (sie führen hinaus oder im Kreis). Ausgelassen werden
 * `node_modules` und verborgene Ordner außer `.minimap`. Die Suche hat Grenzen;
 * wer sie erreicht, bekommt `truncated`. Den Speicherort neuer Boards findet sie
 * immer.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { isCanvasName } from '../../shared/whiteboard/file-name'
import type { EnvironmentFiles } from '../ports/environment-files'

type Files = Pick<EnvironmentFiles, 'list'>

/** So viele Boards und Ordner nimmt die Suche höchstens. */
const MAX_BOARDS = 2_000
const MAX_FOLDERS = 10_000

const skipped = (name: string): boolean => name === 'node_modules' || (name.startsWith('.') && name !== '.minimap')

interface FoundBoards {
  paths: EntryPath[]
  truncated: boolean
}

/** Ein Ordner der Suche; durch einen `passage` führt nur der Weg zum Speicherort, seine Dateien zählen nicht. */
interface Folder {
  entry: EntryPath
  passage?: true
}

interface Found {
  paths: EntryPath[]
  folders: Folder[]
}

/** Ob der Speicherort `entry` ist (`there`) oder darunter liegt; Groß und klein zählt nicht, wie auf Windows. */
function towards(location: EntryPath | undefined, entry: EntryPath): 'there' | 'on-the-way' | undefined {
  const [to, at] = [location?.toLowerCase(), entry.toLowerCase()]
  if (to === at) return 'there'
  return to?.startsWith(`${at}/`) ? 'on-the-way' : undefined
}

type Entry = Exclude<Awaited<ReturnType<Files['list']>>, { reason: unknown }>[number]

/** Der Ordner auf dem Weg zum Speicherort oder er selbst; `passage`, wenn die Suche ihn sonst ausließe. */
function wayTo(location: EntryPath | undefined, entry: EntryPath, { name, kind }: Entry, inPassage: boolean) {
  const way = kind === 'file' ? undefined : towards(location, entry)
  if (!way) return undefined
  const passage = way === 'on-the-way' && (inPassage || kind === 'link' || skipped(name))
  return passage ? { entry, passage } : { entry }
}

/** Nimmt aus einem Ordner die Boards und die Unterordner für die weitere Suche. */
async function collect(
  files: Files,
  root: AbsolutePath,
  { folder, location }: { folder: Folder; location: EntryPath | undefined },
  found: Found
): Promise<void> {
  const entries = await files.list(root, folder.entry)
  if (!Array.isArray(entries)) return
  const inPassage = folder.passage === true
  for (const one of entries) {
    const entry = childEntry(folder.entry, one.name)
    if (entry === undefined) continue
    const way = wayTo(location, entry, one, inPassage)
    // Der Speicherort kommt zuerst dran: Auch eine Suche, die an ihre Grenze stößt, zeigt seine Boards.
    if (way) found.folders.unshift(way)
    else if (!inPassage) sortIn(found, entry, one)
  }
}

/** Ein Eintrag abseits des Wegs zum Speicherort: ein Ordner für die Suche, ein Board oder nichts davon. */
function sortIn(found: Found, entry: EntryPath, { name, kind }: Entry): void {
  if (kind === 'folder' && !skipped(name)) found.folders.push({ entry })
  else if (kind === 'file' && isCanvasName(name)) found.paths.push(entry)
}

/**
 * Die Canvas-Dateien unter `root`, sortiert; eine fehlende Wurzel hat keine. `location` ist der Speicherort neuer
 * Boards: Er wird immer durchsucht, auch verborgen oder hinter einem Verweis, sonst verschwände ein eben angelegtes.
 */
export async function findBoards(files: Files, root: AbsolutePath, location?: EntryPath): Promise<FoundBoards> {
  const found: Found = { paths: [], folders: [{ entry: ROOT_ENTRY }] }
  let visited = 0
  while (visited < MAX_FOLDERS && found.paths.length < MAX_BOARDS) {
    const folder = found.folders.shift()
    if (!folder) break
    visited++
    await collect(files, root, { folder, location }, found)
  }
  const truncated = found.folders.length > 0 || found.paths.length > MAX_BOARDS
  return { paths: found.paths.slice(0, MAX_BOARDS).sort(), truncated }
}
