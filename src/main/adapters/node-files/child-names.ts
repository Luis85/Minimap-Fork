import { lstat, readdir, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { relativePath } from '../../../shared/workflow/paths'
import { isClosed, outside, type Door } from './door'
import { resolve } from './resolve'

const batchSize = 12

// Der Elternpfad wird nur einmal aufgelöst. Die Kinder müssen echte direkte
// Unterordner sein, auch wenn seit der Auflistung ein Verweis ergänzt wurde.
async function collect(door: Door, parent: string, child: string, names: Set<string>) {
  const path = join(parent, child)
  const info = await lstat(path, { bigint: true })
  if (!info.isDirectory() || (await realpath(path)) !== path) return false
  const files = await door.look(path, (found) => readdir(found))
  if (!Array.isArray(files)) return false
  const after = await lstat(path, { bigint: true })
  if (!after.isDirectory() || info.dev !== after.dev || info.ino !== after.ino) return false
  for (const name of files) names.add(name)
  return true
}

export async function childNames(door: Door, environment: string, folder: string, children: readonly string[]) {
  if (children.some((name) => relativePath(name) !== name || !name || /[/\\]/.test(name))) return outside
  const parent = await resolve(environment, folder)
  if (parent.kind !== 'entry' || (await isClosed(door, parent.target))) return outside
  const names = new Set<string>()
  try {
    for (let i = 0; i < children.length; i += batchSize) {
      const batch: string[] = []
      // Ein gesperrter Ordner fehlt, als gäbe es ihn nicht.
      for (const child of children.slice(i, i + batchSize))
        if (!(await isClosed(door, join(parent.target, child), { follow: false }))) batch.push(child)
      const valid = await Promise.all(batch.map((child) => collect(door, parent.target, child, names)))
      if (valid.includes(false)) return outside
    }
    return names
  } catch {
    return { reason: 'failed' } as const
  }
}
