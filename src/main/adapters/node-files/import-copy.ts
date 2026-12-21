import { randomUUID } from 'node:crypto'
import { link, lstat, mkdir, rename, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { ImportItem, ImportReason, ImportRun } from '../../../shared/outside-import'
import { containsPath } from '../../../shared/path-containment'
import { pathPlatform } from '../platform'
import { backupFile, copyChecked } from './import-backup'
import { inspectSource, inspectTarget, outsideStamp } from './outside-paths'
import { marked, codeOf } from './write'

type Step = Promise<ImportReason | undefined>
type Copy = {
  root: string
  env: string
  run: ImportRun
  item: ImportItem
  signal: AbortSignal
  record: () => void
}

async function current({ env, item, run, signal }: Copy): Step {
  if (signal.aborted) return 'cancelled'
  if (!run.sources.some((path) => containsPath(path, item.source, pathPlatform))) return 'denied'
  const source = await inspectSource(env, item.source)
  if ('reason' in source) return source.reason
  if (source.value.stamp !== item.sourceStamp || source.value.directory !== item.directory) return 'changed'
  const target = await inspectTarget(env, item.target)
  if ('reason' in target) return target.reason
  return target.value.stamp !== item.targetStamp ? 'changed' : undefined
}

async function publish(copy: Copy, path: string, temp: string): Step {
  const { item, signal, root, record } = copy
  const stale = await current(copy)
  if (stale) return stale
  if (item.targetStamp) {
    const backup = await backupFile(root, path, item.targetStamp, signal)
    if ('reason' in backup) return backup.reason
    item.backup = backup.value
  }
  // Den Stand vor der Veröffentlichung festhalten. Nach einem Absturz erkennt
  // der nächste Lauf an der Dateikennung, ob der Austausch schon stattfand.
  item.written = outsideStamp(await lstat(temp))
  record()
  const reason = await current(copy)
  if (reason) return reason
  if (item.targetStamp) await rename(temp, path)
  else await link(temp, path)
  return undefined
}

async function write(copy: Copy, path: string): Step {
  const { item, signal } = copy
  if (item.directory) {
    if (item.targetStamp) return 'conflict'
    await mkdir(path, { recursive: true })
    item.written = outsideStamp(await lstat(path))
    return undefined
  }
  await mkdir(dirname(path), { recursive: true })
  const stale = await current(copy)
  if (stale) return stale
  const temp = join(dirname(path), '.minimap-' + randomUUID())
  try {
    const reason = await copyChecked(item.source, temp, item.sourceStamp, signal)
    return reason ?? (await publish(copy, path, temp))
  } finally {
    await unlink(temp).catch(() => undefined)
  }
}

export async function copyItem(copy: Copy): Step {
  try {
    const stale = await current(copy)
    if (stale) return stale
    const path = join(copy.env, copy.item.target)
    return await marked(path, () => write(copy, path))
  } catch (error) {
    if (copy.signal.aborted) return 'cancelled'
    return codeOf(error) === 'ENOSPC' ? 'space' : 'io'
  }
}
