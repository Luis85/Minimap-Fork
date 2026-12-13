import type { AbsolutePath } from '../../shared/brands'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import { createNativeFolders, type createWorktrees } from '../git'
import type { Page } from '../ports/page'
import type { ClosePermission, WindowRegistry } from '../ports/window-registry'
import { createNativeSessions, type Sessions } from '../sessions'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { Disposable } from '../ports/disposable'
import type { AppFiles } from '../host'
import type { AppData } from '../ports/app-data'
import type { NativeFolders } from '../ports/native-folders'
import type { NativeIndex } from '../ports/native-index'
import type { createLifecycle } from './lifecycle'
import type { createTerminals } from '../terminal'
import type { AppParts } from './compose'

export interface NativeParts {
  index?: NativeIndex
  codex(appFiles: AppFiles): NativeAgentProvider & Disposable
  claude?(): NativeAgentProvider & Disposable
}

export function nativeRegistry(
  parts: NativeParts,
  own: ReturnType<typeof createLifecycle>['own'],
  appFiles: AppFiles,
  appData: AppData,
  folders: NativeFolders,
  files: AppParts['files']
) {
  const others = parts.claude ? [own(parts.claude())] : []
  return own(createNativeSessions(appData, own(parts.codex(appFiles)), folders, files, others, parts.index))
}

interface ActiveRuns {
  runningCount(root: AbsolutePath): number
  stop(root: AbsolutePath): Promise<void>
}

export async function allowClose(
  page: Page,
  windows: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>,
  native: ActiveRuns,
  shells: number,
  ask: (count: number) => Promise<boolean>
): Promise<ClosePermission | false> {
  const root = windows.environmentOf(page)?.path
  const another = () =>
    windows.environmentPages().some((item) => item.page.id !== page.id && item.environment.path === root)
  const count = root && !another() ? native.runningCount(root) : 0
  if (!shells && !count) return true
  if (!(await ask(count))) return false
  if (!root || !count) return true
  return {
    async stop() {
      if (!another()) await native.stop(root)
    }
  }
}

export function nativeFoldersFor(
  platform: PathPlatform,
  worktrees: ReturnType<typeof createWorktrees>,
  gitFiles: AppParts['gitFiles'],
  sessions: Sessions,
  terminals: ReturnType<typeof createTerminals>
) {
  return createNativeFolders({
    platform,
    linked: worktrees.linkedFolders,
    realPath: gitFiles.realPath,
    directoryId: gitFiles.directoryId,
    reserve: worktrees.reserveShellFolder,
    async occupied(root) {
      const active = await sessions.environmentSessions(root, { fresh: true })
      return (path) =>
        terminals.isStartingIn(path) ||
        active.some(
          (item) =>
            sameFolder(item.worktree ?? item.cwd, path, platform) &&
            (item.location !== 'nowhere' || terminals.isResuming(item.id))
        )
    }
  })
}
