/** Eine Sandbox und den Ordner ihrer Worktrees zusammen umbenennen (ADR 0048). */
import { basename, dirname } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { deletedFolderName, worktreesFolderName } from '../../shared/sandbox/folder-name'
import { SANDBOX_MARKER_PATH } from '../../shared/sandbox/marker'
import type { SandboxFolders } from '../ports/sandbox-folders'
import { folderIn } from './folder-in'
import type { CheckedSandbox } from './guard'

export interface FolderPair {
  path: AbsolutePath
  /** Es muss ihn nicht geben. */
  worktrees: AbsolutePath
}

/** Wo beide jetzt liegen. `left`: Die Worktrees blieben am alten Ort, und auch zurück ging es nicht. */
export interface MovedPair {
  path: AbsolutePath
  worktrees: AbsolutePath | 'left' | undefined
}

type MoveRefusal = Extract<Awaited<ReturnType<SandboxFolders['move']>>, { reason: string }>

/** Beide Ordner bekommen ihren Platz unter `parent`, oder keiner. */
export async function movePair(
  { folders, report }: { folders: Pick<SandboxFolders, 'move' | 'kind'>; report: (what: string) => void },
  { path, worktrees }: FolderPair,
  parent: AbsolutePath,
  name: string,
  signal?: AbortSignal
): Promise<MovedPair | MoveRefusal> {
  const moved = await folders.move(path, parent, name, signal)
  if ('reason' in moved) return moved
  const beside = basename(worktrees)
  if ((await folders.kind(folderIn(dirname(worktrees)), beside)) === 'missing')
    return { path: moved.path, worktrees: undefined }
  const second = await folders.move(worktrees, parent, worktreesFolderName(name), signal)
  if (!('reason' in second)) return { path: moved.path, worktrees: second.path }
  const back = await folders.move(moved.path, folderIn(dirname(path)), basename(path))
  if (!('reason' in back)) return second
  report(`${worktrees}: ${second.reason}, back: ${back.reason}`)
  return { path: moved.path, worktrees: 'left' }
}

/** Beide Ordner bekommen ihren Namen zum Löschen. Mit `left` räumt `finishRemainders` die Worktrees nach. */
export const setAside = (
  parts: Parameters<typeof movePair>[0],
  checked: CheckedSandbox,
  signal: AbortSignal
): Promise<MovedPair | MoveRefusal> => movePair(parts, checked, checked.root, deletedFolderName(checked.id), signal)

/** Legt eine beiseitegelegte Sandbox wieder an ihren Platz; ob sie dort vollständig liegt. */
export async function restore(
  parts: { folders: Pick<SandboxFolders, 'move' | 'kind' | 'discard'>; report: (what: string) => void },
  { id, root, path }: CheckedSandbox,
  aside: MovedPair
): Promise<boolean> {
  const worktrees = folderIn(root, worktreesFolderName(deletedFolderName(id)))
  // Ohne das Signal des Aufrufers: Zurück geht es auch nach einem Abbruch.
  const back = await movePair(parts, { path: aside.path, worktrees }, root, basename(path))
  if (!('reason' in back) && back.worktrees !== 'left') return true
  // Ohne Markierung hält das Aufräumen sie nicht für einen Rest: Was dort noch dazukam, geht so nie verloren.
  const marker = folderIn(aside.path, SANDBOX_MARKER_PATH)
  const unmarked = await parts.folders.discard(marker, { signal: new AbortController().signal })
  const left = unmarked === 'removed' ? 'removed' : 'left'
  parts.report(`${aside.path}: changed and could not be moved back, marker ${left}`)
  return false
}

/** Windows meldet einen Ordner, den ein Programm hält, als gesperrt oder verweigert. */
export const isHeld = ({ reason }: MoveRefusal): boolean => reason === 'locked' || reason === 'denied'
