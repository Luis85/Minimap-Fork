/**
 * Die zwei Speicherbereiche der Whiteboards (whiteboards/06, Entscheidungen 7,
 * 9, 15). Jeder Bereich hat eine Wurzel, und jeder Zugriff geht über den
 * Datei-Port gegen genau diese Wurzel: Ein Ziel außerhalb weist der Port ab
 * (`outside`), ein Schreiben trägt den gelesenen Stand (`baseHash`) und gilt
 * nur im genannten Bereich. Scheitert es, weicht die App nie auf den anderen aus.
 *
 * - Projekt: die Umgebung. Boards überall im Projekt, neue unter
 *   `.minimap/whiteboards/`, Metadaten in `.minimap/whiteboards/index.json`.
 * - Persönlich: der Ordner `whiteboards/` im Profil für die Boards, der Index
 *   in `whiteboards-personal.json` (App-Daten). Kein Teil davon gelangt ins Projekt.
 *
 * Lesen schreibt nie: Ein Board ohne Indexeintrag bekommt seinen Pfad als ID,
 * ein Eintrag entsteht erst mit der ersten Änderung seiner Metadaten.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { CanvasSaveResult, CanvasState } from '../../shared/canvas/model'
import type {
  WhiteboardCreateResult,
  WhiteboardLibrary,
  WhiteboardMetaResult,
  WhiteboardScope
} from '../../shared/contract/whiteboards'
import { fileProblem, type FileReason, type Refused } from '../../shared/file-problem'
import { asObject } from '../../shared/util/as-object'
import { newBoardPath } from '../../shared/whiteboards/board-name'
import { readCanvas, saveCanvas } from '../explorer'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { EnvironmentFiles } from '../ports/environment-files'
import {
  indexText,
  isIndexText,
  isNewerIndex,
  parseIndexText,
  PROJECT_FOLDER,
  PROJECT_INDEX,
  readIndex,
  withBoard
} from './index-file'
import { boardName, findBoards, isCanvasEntry } from './scan'
import { viewsOf } from './views'

/** Der Ordner der persönlichen Boards im Profil. */
export const PERSONAL_FOLDER = childEntry(ROOT_ENTRY, 'whiteboards')

/** Ein Bereich mit seiner Wurzel; im Projekt die Umgebung des Fensters. */
export type WhiteboardPlace =
  | { scope: 'project'; environment: AbsolutePath }
  | { scope: Extract<WhiteboardScope, 'personal'> }

interface LibraryParts {
  files: EnvironmentFiles
  appData: AppData
  /** Das Profil (Nutzerdatenordner) und darin `whiteboards/`, die Wurzel der persönlichen Boards. */
  profile: { folder: AbsolutePath; boards: AbsolutePath }
}

/** Was ein neues Board enthält: eine leere JSON Canvas. */
const EMPTY_BOARD = `${JSON.stringify({ nodes: [], edges: [] }, null, 2)}\n`

export function createWhiteboardLibrary({ files, appData, profile }: LibraryParts) {
  const rootOf = (place: WhiteboardPlace): AbsolutePath =>
    place.scope === 'project' ? place.environment : profile.boards

  async function rawIndex(place: WhiteboardPlace): Promise<unknown> {
    if (place.scope === 'project') {
      const read = await files.readText(place.environment, PROJECT_INDEX)
      return parseIndexText('text' in read ? read.text : undefined)
    }
    try {
      return appData.read(APP_FILES.whiteboardsPersonal)
    } catch {
      return {}
    }
  }

  async function library(place: WhiteboardPlace): Promise<WhiteboardLibrary> {
    const [found, index] = await Promise.all([findBoards(files, rootOf(place)), rawIndex(place).then(readIndex)])
    const byPath = new Map([...index.boards].map(([id, board]) => [board.path, { id, board }]))
    const groups = new Set(index.groups.map((group) => group.id))
    return {
      scope: place.scope,
      boards: found.paths.map((path) => {
        const indexed = byPath.get(path)
        const group = indexed?.board.group
        return {
          id: indexed?.id ?? path,
          path,
          name: boardName(path),
          archived: indexed?.board.archived ?? false,
          ...(group !== undefined && groups.has(group) ? { group } : {})
        }
      }),
      groups: index.groups,
      templates: index.templates,
      views: viewsOf(appData, place.scope, place.scope === 'project' ? place.environment : undefined),
      truncated: found.truncated
    }
  }

  async function read(place: WhiteboardPlace, path: EntryPath): Promise<CanvasState> {
    if (!isCanvasEntry(path)) return { kind: 'unavailable', reason: 'outside' }
    return readCanvas(files, rootOf(place), path)
  }

  async function save(
    place: WhiteboardPlace,
    input: { path: EntryPath; baseHash: string; text: string; create: boolean }
  ): Promise<CanvasSaveResult> {
    const { path, baseHash, text, create } = input
    if (!isCanvasEntry(path)) return { kind: 'failed', ...fileProblem('outside', path) }
    return saveCanvas(files, rootOf(place), path, baseHash, text, create)
  }

  /** Legt den Ordner neuer Boards an; im Profil `whiteboards/`, im Projekt `.minimap/whiteboards/`. */
  async function boardFolder(place: WhiteboardPlace): Promise<AbsolutePath | Refused<FileReason>> {
    const made =
      place.scope === 'project'
        ? await files.makeFolder(place.environment, PROJECT_FOLDER, { parents: true })
        : await files.makeFolder(profile.folder, PERSONAL_FOLDER, { parents: true })
    if (typeof made === 'object') return made
    return rootOf(place)
  }

  async function create(place: WhiteboardPlace, name: string): Promise<WhiteboardCreateResult> {
    // Derselbe Name wie im Dialog (whiteboard-canvas/02); ein unbrauchbarer legt nichts an.
    const entry = newBoardPath(place.scope, name)
    if (entry === undefined) return fileProblem('outside', name)
    const root = await boardFolder(place)
    if (typeof root === 'object') return fileProblem(root.reason, entry)
    const written = await files.update(root, entry, () => EMPTY_BOARD, { expect: 'absent' })
    if ('reason' in written) return fileProblem(written.reason, entry)
    return { board: { id: entry, path: entry, name: boardName(entry), archived: false } }
  }

  async function setArchived(
    place: WhiteboardPlace,
    board: { id: string; path: EntryPath },
    archived: boolean
  ): Promise<WhiteboardMetaResult> {
    if (!isCanvasEntry(board.path)) return fileProblem('outside', board.path)
    // Der Index bleibt, wie er ist: neuere Fassung oder unlesbar.
    let kept = false
    const change = (raw: Record<string, unknown>): Record<string, unknown> | undefined => {
      kept = isNewerIndex(raw)
      return kept ? undefined : withBoard(raw, board, { archived })
    }
    if (place.scope === 'personal') {
      // Eine Datei einer neueren App lässt der Adapter stehen, ohne `change` zu rufen.
      const checked = appData.readChecked(APP_FILES.whiteboardsPersonal)
      if (!checked.ok) return fileProblem(checked.reason === 'io' ? 'failed' : 'read-only', board.path)
      try {
        appData.update(APP_FILES.whiteboardsPersonal, (current) => change(asObject(current)))
      } catch {
        return fileProblem('failed', board.path)
      }
      return kept ? fileProblem('read-only', board.path) : { ok: true }
    }
    const folder = await files.makeFolder(place.environment, PROJECT_FOLDER, { parents: true })
    if (typeof folder === 'object') return fileProblem(folder.reason, PROJECT_INDEX)
    const written = await files.update(
      place.environment,
      PROJECT_INDEX,
      (text) => {
        // Ein unlesbarer Index (etwa mit Konfliktmarken aus Git) bleibt, wie er ist.
        if (text !== undefined && !isIndexText(text)) {
          kept = true
          return undefined
        }
        const next = change(parseIndexText(text))
        return next === undefined ? undefined : indexText(next)
      },
      { create: true }
    )
    if (kept) return fileProblem('read-only', PROJECT_INDEX)
    return 'reason' in written ? fileProblem(written.reason, PROJECT_INDEX) : { ok: true }
  }

  return { library, read, save, create, setArchived }
}
