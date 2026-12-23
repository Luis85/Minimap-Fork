/** Reste im Sandbox-Ordner (ADR 0045): ein abgebrochenes Löschen zu Ende bringen, ein abgebrochenes Anlegen wegräumen. */
import { basename, dirname } from 'node:path'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import {
  deletedFolderName,
  deletedIdOf,
  sandboxFolderName,
  stagingIdOf,
  worktreesFolderName
} from '../../shared/sandbox/folder-name'
import { parseSandboxMarker, SANDBOX_MARKER_PATH } from '../../shared/sandbox/marker'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { SandboxFolders } from '../ports/sandbox-folders'
import { folderIn } from './folder-in'
import type { SandboxGuard } from './guard'
import type { SandboxPlace } from './place'
import { folderSchema, type SandboxWorkers } from './workers'

export interface RemainderOptions {
  signal: AbortSignal
  /** Ob der Rest des Anlegens mit dieser Kennung weg darf. Ohne Angabe bleiben alle. */
  staging?: (id: string) => boolean | Promise<boolean>
}

/** Die Namen im Sandbox-Ordner: was jetzt weg ist und was noch liegt. */
export interface RemainderReport {
  finished: string[]
  remaining: string[]
}

/**
 * Minimaps eigene Daten zu diesen Ordnern. Berechnet jetzt, solange es die Ordner gibt, was zu ihnen gehört; entfernt es
 * erst mit dem Aufruf des Ergebnisses: `true`, wenn alles weg ist. Beides wirft nicht. Mit `to` sind die Ordner dorthin
 * umgezogen: Was der Nutzer schrieb, zieht mit, nur der Rest geht.
 */
export type PlanData = (folders: readonly AbsolutePath[]) => Promise<(to?: readonly AbsolutePath[]) => Promise<boolean>>

interface RemainderParts {
  files: Pick<EnvironmentFiles, 'readText'>
  folders: SandboxFolders
  place: SandboxPlace
  /** Woran gerade gelöscht oder verschoben wird, das ist kein Rest. */
  guard: Pick<SandboxGuard, 'isClaimed'>
  workers: Pick<SandboxWorkers, 'look'>
  planData: PlanData
  report(what: string): void
}

/** Löscht erst die Worktrees, dann die Sandbox, zuletzt ihre Markierung: An ihr erkennt das Aufräumen den Rest. */
export async function discardBoth(
  { folders, report }: Pick<RemainderParts, 'folders' | 'report'>,
  sandbox: AbsolutePath,
  worktrees: AbsolutePath | undefined,
  signal: AbortSignal
): Promise<boolean> {
  for (const folder of worktrees ? [worktrees, sandbox] : [sandbox]) {
    const outcome = await folders.discard(folder, { signal, keepLast: SANDBOX_MARKER_PATH })
    if (outcome === 'removed') continue
    report(`${folder}: ${outcome === 'stopped' ? 'Frist' : outcome.reason}`)
    return false
  }
  return true
}

export function createRemainders({ files, folders, place, guard, workers, planData, report }: RemainderParts) {
  /**
   * Ob unter dem Namen zum Löschen wirklich eine Sandbox dieses Profils liegt oder nur noch ihre leere Hülle; mit dem
   * neuen Ort, wenn es die alte Kopie einer behaltenen ist.
   */
  async function remainderAt(folder: AbsolutePath, id: string): Promise<{ movedTo?: AbsolutePath } | undefined> {
    if ((await folders.kind(folderIn(dirname(folder)), basename(folder))) !== 'folder') return undefined
    const read = await files.readText(folder, SANDBOX_MARKER_PATH)
    if (!('reason' in read)) {
      const marker = parseSandboxMarker(read.text)
      if (marker?.id !== id || marker.profile !== place.profile) return undefined
      const movedTo = v.safeParse(folderSchema, marker.movedTo)
      return movedTo.success ? { movedTo: movedTo.output } : {}
    }
    const isEmpty = async (path: AbsolutePath, except?: string) => {
      const names = await folders.names(path)
      return !('reason' in names) && names.every((name) => name === except)
    }
    const markerFolder = dirname(SANDBOX_MARKER_PATH)
    return (await isEmpty(folder, markerFolder)) && (await isEmpty(folderIn(folder, markerFolder))) ? {} : undefined
  }

  /** Den Ordner der Worktrees, der beim Umbenennen stehen blieb, wenn dort niemand mehr arbeitet. */
  async function worktreesLeft(
    root: AbsolutePath,
    id: string,
    signal: AbortSignal
  ): Promise<AbsolutePath | 'busy' | undefined> {
    const aside = worktreesFolderName(deletedFolderName(id))
    if ((await folders.kind(root, aside)) !== 'missing') return folderIn(root, aside)
    const name = worktreesFolderName(sandboxFolderName(id))
    if ((await folders.kind(root, name)) === 'missing' || (await folders.has(root, sandboxFolderName(id)))) return
    const path = folderIn(root, name)
    if ((await workers.look([path], signal)) !== 'free') return 'busy'
    const moved = await folders.move(path, root, aside, signal)
    return 'reason' in moved ? 'busy' : moved.path
  }

  /** Bringt ein abgebrochenes Löschen zu Ende, auch für die Daten: Der frühere Lauf kam vielleicht nicht mehr dazu. */
  async function finish(root: AbsolutePath, id: string, signal: AbortSignal): Promise<boolean> {
    const folder = folderIn(root, deletedFolderName(id))
    const remainder = await remainderAt(folder, id)
    if (!remainder) return false
    const worktrees = await worktreesLeft(root, id, signal)
    if (worktrees === 'busy') return false
    const former = sandboxFolderName(id)
    if (!(await folders.has(root, former))) {
      const forget = await planData([former, worktreesFolderName(former)].map((name) => folderIn(root, name)))
      const { movedTo } = remainder
      await forget(movedTo && [movedTo, folderIn(worktreesFolderName(movedTo))])
    }
    return discardBoth({ folders, report }, folder, worktrees, signal)
  }

  /** Ob der Rest weg ist; `undefined`: Der Name gehört zu keinem Rest. */
  async function clear(
    root: AbsolutePath,
    name: string,
    { signal, staging }: RemainderOptions
  ): Promise<boolean | undefined> {
    const deleted = deletedIdOf(name)
    const staged = stagingIdOf(name)
    if (deleted === undefined && staged === undefined) return undefined
    if (signal.aborted) return false
    if (deleted !== undefined) return !guard.isClaimed(deleted) && finish(root, deleted, signal)
    if (staged === undefined || (await staging?.(staged)) !== true) return false
    return (await folders.discard(folderIn(root, name), { signal })) === 'removed'
  }

  return async function finishRemainders(options: RemainderOptions): Promise<RemainderReport> {
    const done: RemainderReport = { finished: [], remaining: [] }
    const root = await folders.resolve(place.root)
    const names = root === undefined ? [] : await folders.names(root)
    if (root === undefined || 'reason' in names) return done
    for (const name of names) {
      const gone = await clear(root, name, options)
      if (gone !== undefined) done[gone ? 'finished' : 'remaining'].push(name)
    }
    return done
  }
}
