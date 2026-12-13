import { Failed } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import type { Disposable } from '../ports/disposable'

/** Dieselbe Ordnerreservierung wie beim Start einer Shell (worktree-management/26). */
export interface SessionFolderUse {
  reserveWorktreeShell(folder: string): Promise<Disposable | undefined>
}

/** Die Reservierung gilt bis zum Ende von Start oder Fortsetzen, auch bei Fehlern. */
export async function reserveSessionFolder(use: SessionFolderUse, folder: string): Promise<Disposable> {
  const reservation = await use.reserveWorktreeShell(folder)
  if (!reservation) throw new Failed('busy', messages().failures.common.removingWorktree)
  return reservation
}
