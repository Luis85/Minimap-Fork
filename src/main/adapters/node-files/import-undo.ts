import { randomUUID } from 'node:crypto'
import { lstat, rename, rmdir, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { ImportItem, ImportReason } from '../../../shared/outside-import'
import { copyChecked, expired } from './import-backup'
import { inspectTarget, outsideStamp } from './outside-paths'
import { marked } from './write'

type Step = Promise<ImportReason | undefined>
export async function written(env: string, item: ImportItem) {
  const target = await inspectTarget(env, item.target)
  return Boolean(item.written && 'value' in target && target.value.stamp === item.written)
}

async function restore(env: string, item: ImportItem, root: string, path: string): Step {
  if (!item.backup || expired(item.backup, Date.now())) return 'expired'
  if (!(await lstat(root)).isDirectory()) return 'denied'
  const source = join(root, item.backup)
  const backup = await lstat(source).catch(() => undefined)
  if (!backup?.isFile()) return 'expired'
  const temp = join(dirname(path), '.minimap-' + randomUUID())
  try {
    const reason = await copyChecked(source, temp, outsideStamp(backup), new AbortController().signal)
    if (reason) return reason
    if (!(await written(env, item))) return 'changed'
    await rename(temp, path)
    return undefined
  } finally {
    await unlink(temp).catch(() => undefined)
  }
}

export async function undoItem(env: string, item: ImportItem, root: string): Step {
  try {
    if (!(await written(env, item))) return 'changed'
    const path = join(env, item.target)
    return await marked(path, async () => {
      if (item.targetStamp) return restore(env, item, root, path)
      if (item.directory) await rmdir(path)
      else await unlink(path)
      return undefined
    })
  } catch {
    return 'io'
  }
}
