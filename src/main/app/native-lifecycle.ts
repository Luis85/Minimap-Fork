import type { AbsolutePath } from '../../shared/brands'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import { createNativeFolders, type createWorktrees } from '../git'
import type { Page } from '../ports/page'
import type { DialogHost } from '../ports/host-dialog'
import { runningShells, type Quit } from '../quit'
import { messages } from '../../shared/i18n/current'
import type { ClosePermission, WindowRegistry } from '../ports/window-registry'
import { createNativeSessions, type Sessions } from '../sessions'
import type { SessionOwnership } from '../providers'
import type { registeredChat } from './provider-registry'
import type { AppData } from '../ports/app-data'
import type { NativeFolders } from '../ports/native-folders'
import type { createTerminals } from '../terminal'
import type { AppParts } from './app-parts'
import { createChatPreview } from '../browser'
import type { ScopeOf } from '../page/window-scope'
import type { Logger } from '../ports/logger'
import type { PtyPort } from '../ports/pty'

export function nativePreview(
  parts: AppParts,
  appData: AppData,
  scopeOf: ScopeOf,
  log: Logger,
  pty: PtyPort,
  folders: NativeFolders,
  guests: Parameters<typeof createChatPreview>[1]
) {
  const { files, platform, watcher } = parts
  return createChatPreview(
    {
      files,
      appData,
      scopeOf,
      log,
      platform,
      pty,
      watcher,
      folders,
      browserHost: (_, line) => parts.browserHost(log, line)
    },
    guests
  )
}

export function nativeRegistry(
  chat: ReturnType<typeof registeredChat>,
  appData: AppData,
  folders: NativeFolders,
  files: AppParts['files'],
  ownership: SessionOwnership,
  native: AppParts['native']
) {
  return createNativeSessions(
    appData,
    chat.provider,
    folders,
    files,
    chat.allows,
    ownership,
    chat.others,
    native.index,
    native.inventory
  )
}

export async function confirmHistory(page: Page | null, dialog: Pick<DialogHost, 'message'>, saved: boolean) {
  if (saved) return true
  const text = messages().nativeChat.historySave
  return (
    (await dialog.message(page, {
      kind: 'warning',
      message: text.warning,
      detail: text.detail,
      buttons: [text.stay, text.leave],
      defaultId: 0,
      cancelId: 0
    })) === 1
  )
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
  ask: (count: number) => Promise<boolean>,
  confirmSave?: (root: AbsolutePath) => Promise<boolean>
): Promise<ClosePermission | false> {
  const root = windows.environmentOf(page)?.path
  const another = () =>
    windows.environmentPages().some((item) => item.page.id !== page.id && item.environment.path === root)
  const count = root && !another() ? native.runningCount(root) : 0
  if ((shells || count) && !(await ask(count))) return false
  if (!root || another()) return true
  if (!count) return confirmSave ? confirmSave(root) : true
  return {
    async stop() {
      if (another()) return
      await native.stop(root)
      // Das Stoppen selbst kann die letzte Antwort oder den Abschluss liefern.
      return confirmSave?.(root)
    }
  }
}

export async function closeNativeWindow(
  page: Page,
  windows: WindowRegistry,
  native: ReturnType<typeof nativeRegistry>,
  terminals: ReturnType<typeof createTerminals>,
  quit: Quit,
  dialog: DialogHost,
  scopeOf: ScopeOf
) {
  const count = await runningShells(terminals, page)
  return allowClose(
    page,
    windows,
    native,
    count,
    (runs) => quit.askCloseWindow(page, count, { dialog, scopeOf, windows }, runs),
    (root) => confirmHistory(page, dialog, native.flushHistory(root))
  )
}

export async function finishNativeChats(
  native: Pick<ReturnType<typeof nativeRegistry>, 'stop' | 'flushHistory'>,
  page: Page | null,
  dialog: Pick<DialogHost, 'message'>
) {
  await native.stop()
  return confirmHistory(page, dialog, native.flushHistory())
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
