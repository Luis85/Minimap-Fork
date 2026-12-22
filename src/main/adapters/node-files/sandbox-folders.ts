/** Port `SandboxFolders` mit `node:fs` (ADR 0045). */
import { lstat, mkdir, realpath, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { absolutePath, type AbsolutePath } from '../../../shared/brands'
import type { SandboxFolders } from '../../ports/sandbox-folders'
import { codeOf } from './write'

const REASONS: Partial<Record<string, 'exists' | 'denied' | 'no-space'>> = {
  EEXIST: 'exists',
  ENOTEMPTY: 'exists',
  EACCES: 'denied',
  EPERM: 'denied',
  EROFS: 'denied',
  ENOSPC: 'no-space',
  EDQUOT: 'no-space'
}

const refused = (error: unknown) => ({ reason: REASONS[codeOf(error) ?? ''] ?? ('failed' as const) })

/** So meldet Windows einen Ordner, den etwa ein Virenscanner noch offen hält. */
const HELD = new Set(['EBUSY', 'EPERM', 'EACCES'])
const MOVE_TRIES = 10
const MOVE_PAUSE_MS = 100

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

/** `rename` und die Pause als Schritte, damit ein Test einen gehaltenen Ordner nachstellen kann. */
export function sandboxFolders(
  move: (from: string, to: string) => Promise<void> = rename,
  wait: (ms: number) => Promise<void> = pause
): SandboxFolders {
  const has = (path: string): Promise<boolean> =>
    lstat(path).then(
      () => true,
      (error: unknown) => codeOf(error) !== 'ENOENT'
    )
  async function made(path: string, recursive: boolean): Promise<{ path: AbsolutePath } | ReturnType<typeof refused>> {
    try {
      await mkdir(path, { recursive })
      return { path: absolutePath(recursive ? await realpath(path) : path) }
    } catch (error) {
      return refused(error)
    }
  }
  return {
    resolve: (folder) =>
      realpath(folder).then(
        (path) => absolutePath(path),
        () => undefined
      ),
    ensure: (folder) => made(folder, true),
    create: (parent, name) => made(join(parent, name), false),
    has: (parent, name) => has(join(parent, name)),
    async move(folder, parent, name) {
      const target = join(parent, name)
      for (let attempt = 1; ; attempt++) {
        // Unter macOS und Linux ersetzt `rename` einen leeren Ordner; darum vor jedem Versuch nachsehen.
        if (await has(target)) return { reason: 'exists' }
        try {
          await move(folder, target)
          return { path: absolutePath(target) }
        } catch (error) {
          if (attempt >= MOVE_TRIES || !HELD.has(codeOf(error) ?? '')) return refused(error)
          await wait(MOVE_PAUSE_MS)
        }
      }
    },
    async remove(folder) {
      try {
        await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: MOVE_PAUSE_MS })
        return 'removed'
      } catch (error) {
        return refused(error)
      }
    }
  }
}
