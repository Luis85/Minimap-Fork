/**
 * Welche MCP-Server von Ollama gerade gespeichert sind, je Ort (app-rahmen/133): aus der Schicht, oder solange ihr Schritt
 * des Umzugs aussteht, von der alten Stelle und darüber, was seither neu gewählt ist. Immer frisch und nur mit Verweisen.
 * Schreiben und Umzug liegen in `./server-lists.ts`.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { mapEnv, mcpServerList, type StoredMcpServer } from '../../shared/local-agent/mcp-servers'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { SettingReading } from '../../shared/setting-definitions/read'
import { asObject, isRecord } from '../../shared/util/as-object'
import type { WorktreeLinks } from '../ports/project-places'
import type { SettingsSource } from '../ports/settings-store'
import type { CoreSettingsLayer } from './moves'
import { KEY, type createOldServerLists, type Target } from './old-server-lists'
import type { createOldValues } from './old-server-values'
import { FOLDERS, placeOf } from './plaintext-servers'
import { withWorktrees } from './worktree-values'

type Content = Readonly<Record<string, unknown>>
export type Stored = readonly StoredMcpServer[]

/** Die Listen eines Ziels; `null` steht für alle Ordner. Unlesbares fehlt in `lists` und steht in `unreadable`. */
export interface ServerLists {
  readonly lists: ReadonlyMap<AbsolutePath | null, Stored>
  /** `all`: Kein Ordner lässt sich lesen. */
  readonly unreadable: readonly (AbsolutePath | null)[] | 'all'
  /** Auch ein Ordner, der hier nirgends steht, zählt als unlesbar (`hasGaps`). */
  readonly gaps: boolean
}

export const targetOf = (folder: AbsolutePath | null): Target => (folder === null ? 'app' : 'folders')

/** Der Ort einer Variable als Text, für jede Schreibweise des Ordners gleich. */
export const placesOf = (paths: PathPlatform) => (folder: string | null, server: string, variable: string) =>
  placeOf(folder === null ? null : folderKey(folder, paths), server, variable)

/** Was die Schicht für eine Liste hält. Eine Verbindung, zu der die Felder nicht passen, macht sie ungültig. */
function storedList({ value, invalid }: SettingReading): Stored | undefined {
  const read = v.safeParse(mcpServerList, value)
  return !invalid && read.success ? read.output : undefined
}

interface Parts {
  layer: Pick<CoreSettingsLayer, 'reading' | 'ownReadings' | 'hasGaps' | 'hasOwn'>
  source: SettingsSource
  old: ReturnType<typeof createOldValues>
  oldPlace: ReturnType<typeof createOldServerLists>
  worktrees: WorktreeLinks
  paths: PathPlatform
}

export function createStoredServerLists({ layer, source, old, oldPlace, worktrees, paths }: Parts) {
  const idOf = (folder: string) => folderKey(folder, paths)
  const at = placesOf(paths)

  function oldLists(content: Content, target: Target): ServerLists {
    const lists = new Map<AbsolutePath | null, Stored>()
    const unreadable: (AbsolutePath | null)[] = []
    for (const [folder, list] of oldPlace.lists(content, target)) {
      if (!list) unreadable.push(folder)
      else
        lists.set(
          folder,
          list.map((one) => mapEnv(one, (value, name) => old.refTo(at(folder, one.name, name), value)))
        )
    }
    const isBroken = target === 'folders' && !isRecord(content[FOLDERS])
    return { lists, unreadable: isBroken ? 'all' : unreadable, gaps: false }
  }

  /** Ordner, zu denen es einmal eine Liste gab und die in der neuen Ablage fehlen. Die alte Datei nennt sie noch. */
  function lostFolders(known: readonly (AbsolutePath | null)[]): AbsolutePath[] {
    const ids = new Set(known.map((folder) => folder && idOf(folder)))
    const stored = source.stored()
    if ('reason' in stored) return []
    return (Object.keys(asObject(stored.values?.[FOLDERS])) as AbsolutePath[]).filter(
      (folder) => !ids.has(idOf(folder))
    )
  }

  function layerLists(target: Target): ServerLists {
    const readings = target === 'app' ? undefined : layer.ownReadings(KEY.folders)
    if (readings && 'reason' in readings) return { lists: new Map(), unreadable: 'all', gaps: true }
    const all = readings ?? new Map([[null, layer.reading(KEY.app) as SettingReading]])
    const read = [...all].map(([folder, reading]) => [folder as AbsolutePath | null, storedList(reading)] as const)
    const lists = new Map(read.flatMap(([folder, list]) => (list ? [[folder, list] as const] : [])))
    const unreadable = read.flatMap(([folder, list]) => (list ? [] : [folder]))
    const gaps = target === 'folders' && layer.hasGaps(KEY.folders)
    return { lists, unreadable: gaps ? [...unreadable, ...lostFolders([...all.keys()])] : unreadable, gaps }
  }

  /** Was in der Schicht steht, obwohl der Schritt noch aussteht: eine neue Wahl, und sie gilt vor der alten Liste. */
  function chosenLists(): ServerLists {
    const { lists, unreadable } = layerLists('folders')
    const isOwn = (folder: AbsolutePath | null) => folder !== null && layer.hasOwn(KEY.folders, folder)
    return {
      lists: new Map([...lists].filter(([folder]) => isOwn(folder))),
      unreadable: unreadable === 'all' ? [] : unreadable.filter(isOwn),
      gaps: false
    }
  }

  function pendingLists(content: Content, target: Target): ServerLists {
    const before = oldLists(content, target)
    if (target === 'app' || before.unreadable === 'all') return before
    const { lists, unreadable } = chosenLists()
    return {
      lists: new Map([...before.lists, ...lists]),
      unreadable: [...before.unreadable, ...(unreadable as readonly AbsolutePath[])],
      gaps: false
    }
  }

  /** Was gerade gilt, je Ort, immer frisch: Eine strengere Wahl gilt ab dem nächsten Lauf. */
  function listsOf(target: Target): ServerLists {
    if (oldPlace.isUnread(target))
      return { lists: new Map(), unreadable: target === 'app' ? [null] : 'all', gaps: true }
    const content = oldPlace.at(target)
    return content ? pendingLists(content, target) : layerLists(target)
  }

  /** Die Liste eines Orts, gleich in welcher Schreibweise; `undefined` ohne eine lesbare. */
  const listAt = (folder: AbsolutePath | null): Stored | undefined =>
    [...listsOf(targetOf(folder)).lists].find(([at]) => (at && idOf(at)) === (folder && idOf(folder)))?.[1]

  /** Womit eine Änderung beginnt: die eigene Liste, in einem Worktree ohne eine die geerbte, wie das Fenster sie zeigt. */
  function startAt(folder: AbsolutePath | null): Stored {
    const own = listAt(folder)
    if (own || folder === null) return own ?? []
    const { lists, unreadable } = listsOf('folders')
    if (unreadable === 'all') return []
    const broken = unreadable.filter((one) => one !== null)
    const all = withWorktrees(
      KEY.folders,
      Object.fromEntries(lists) as Record<string, Stored>,
      broken,
      worktrees,
      paths
    )
    return Object.entries(all).find(([one]) => idOf(one) === idOf(folder))?.[1] ?? []
  }

  return { layerLists, listsOf, listAt, startAt }
}
