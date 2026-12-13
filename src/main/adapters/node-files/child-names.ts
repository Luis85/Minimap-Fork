import { lstat, readdir, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { relativePath } from '../../../shared/workflow/paths'
import { resolve } from './resolve'

const outside = { reason: 'outside' } as const
const batchSize = 12

// Der Elternpfad wird nur einmal aufgelöst. Die Kinder müssen echte direkte
// Unterordner sein, auch wenn seit der Auflistung ein Verweis ergänzt wurde.
async function collect(parent: string, child: string, names: Set<string>) {
  const path = join(parent, child)
  const info = await lstat(path, { bigint: true })
  if (!info.isDirectory() || (await realpath(path)) !== path) return false
  const files = await readdir(path)
  const after = await lstat(path, { bigint: true })
  if (!after.isDirectory() || info.dev !== after.dev || info.ino !== after.ino) return false
  for (const name of files) names.add(name)
  return true
}

export async function childNames(environment: string, folder: string, children: readonly string[]) {
  if (children.some((name) => relativePath(name) !== name || !name || /[/\\]/.test(name))) return outside
  const parent = await resolve(environment, folder)
  if (parent.kind !== 'entry') return outside
  const names = new Set<string>()
  try {
    for (let i = 0; i < children.length; i += batchSize) {
      const batch = children.slice(i, i + batchSize)
      const valid = await Promise.all(batch.map((child) => collect(parent.target, child, names)))
      if (valid.includes(false)) return outside
    }
    return names
  } catch {
    return { reason: 'failed' } as const
  }
}
