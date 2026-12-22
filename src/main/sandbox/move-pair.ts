/** Eine Sandbox und den Ordner ihrer Worktrees zusammen umbenennen (ADR 0045). */
import { basename, dirname } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { deletedFolderName, worktreesFolderName } from '../../shared/sandbox/folder-name'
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

/** Windows meldet einen Ordner, den ein Programm hält, als gesperrt oder verweigert. */
export const isHeld = ({ reason }: MoveRefusal): boolean => reason === 'locked' || reason === 'denied'
