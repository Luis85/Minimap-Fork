/**
 * Shell-Aktionen eines `Terminals`-Objekts, aus `terminals.ts` ausgelagert,
 * analog zu `typingAccess` in `terminal-ownership.ts`.
 */
import type { Lifecycle, LifecycleEvent } from '../../shared/terminal/terminal-lifecycle'
import type { TerminalSize } from '../../shared/terminal'
import type { Page } from '../ports/page'
import { openShellInfo, shellFoldersOf, shellProgramsOf, type ShellQuery } from './shell-queries'
import type { Runtime } from './terminal-runtime'

export function shellAccess(
  shells: () => Lifecycle['shells'],
  runtimes: ReadonlyMap<number, Runtime>,
  dispatchTerminal: (event: LifecycleEvent) => unknown
) {
  return {
    numberShell(owner: Page, shellId: string, number: number): void {
      const info = openShellInfo(shells(), runtimes, owner, shellId)
      if (info) info.number = number
    },
    renameShell(owner: Page, shellId: string, name: string): void {
      const info = openShellInfo(shells(), runtimes, owner, shellId)
      if (info) info.name = name
    },
    forgetShell(owner: Page, shellId: string): void {
      dispatchTerminal({ type: 'shell-forget', owner: owner.id, shellId })
    },
    closeShell(owner: Page, shellId: string): void {
      dispatchTerminal({ type: 'shell-close', owner: owner.id, shellId })
    },
    writeShell(owner: Page, shellId: string, data: string, connection?: string): void {
      dispatchTerminal({
        type: 'shell-write',
        owner: owner.id,
        shellId,
        data,
        ...(connection !== undefined && { connection })
      })
    },
    resizeShell(owner: Page, shellId: string, size: TerminalSize, connection?: string): void {
      dispatchTerminal({
        type: 'shell-resize',
        owner: owner.id,
        shellId,
        size,
        ...(connection !== undefined && { connection })
      })
    },
    ackShell(owner: Page, shellId: string, chars: number, connection?: string): void {
      dispatchTerminal({
        type: 'shell-ack',
        owner: owner.id,
        shellId,
        chars,
        ...(connection !== undefined && { connection })
      })
    },
    shellPrograms: (which: ShellQuery = {}) => shellProgramsOf(shells(), runtimes, which),
    shellFolders: (): readonly string[] => shellFoldersOf(shells(), runtimes)
  }
}
