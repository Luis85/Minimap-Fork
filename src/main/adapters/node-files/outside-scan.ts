import { opendir } from 'node:fs/promises'
import { basename, join, posix } from 'node:path'
import type { ImportItem, ImportOptions, ImportReason } from '../../../shared/outside-import'
import type { OutsideFiles } from '../../ports/outside-files'
import { pathPlatform } from '../platform'
import { inspectSource, inspectTarget } from './outside-paths'

type Scan = {
  env: string
  options: ImportOptions
  signal: AbortSignal
  seen: Map<string, boolean>
  complete: boolean
  push: (item: ImportItem) => void
}

const below = (parent: string, name: string) => (parent ? parent + '/' + name : name)
const sensitive =
  /(^|[/\\])(\.env(?:\..*)?|\.ssh|\.aws|\.netrc|\.npmrc|\.pypirc|credentials(?:\.json)?|id_(rsa|dsa|ecdsa|ed25519)|.*\.(key|pem|pfx|p12|ppk))($|[/\\])/i

function matches(path: string, patterns: string[]) {
  return patterns.some((pattern) => posix.matchesGlob(pattern.includes('/') ? path : posix.basename(path), pattern))
}

export const targetKey = (entry: string) => (pathPlatform === 'posix' ? entry : entry.normalize('NFC').toLowerCase())

function blocked(s: Scan, source: string, target: string, reason: ImportReason, skip = false) {
  if (!skip) s.complete = false
  s.push({
    source,
    target,
    reason,
    status: skip ? 'skipped' : 'failed',
    conflict: 'blocked',
    size: 0,
    sensitive: false,
    directory: false,
    sourceStamp: '',
    targetStamp: '',
    git: 'unknown'
  })
}

function reserve(s: Scan, target: string, directory: boolean): ImportItem['conflict'] {
  const key = targetKey(target)
  const previous = s.seen.get(key)
  if (previous === undefined) {
    s.seen.set(key, directory)
    return 'none'
  }
  if (previous !== directory) return 'blocked'
  return directory ? 'none' : 'duplicate'
}

async function preview(
  s: Scan,
  source: string,
  target: string,
  entry: { directory: boolean; size: number; stamp: string }
) {
  const dest = await inspectTarget(s.env, target)
  if ('reason' in dest) return blocked(s, source, target, dest.reason)
  const { directory, size, stamp } = entry
  let conflict = reserve(s, target, directory)
  if (dest.value.stamp) {
    if (directory !== dest.value.directory) conflict = 'blocked'
    else if (!directory && conflict === 'none') conflict = 'exists'
  }
  const skip = conflict === 'blocked' || (directory && !!dest.value.stamp)
  s.push({
    source,
    target,
    directory,
    size,
    sourceStamp: stamp,
    targetStamp: dest.value.stamp,
    sensitive: sensitive.test(target) || sensitive.test(source),
    git: 'unknown',
    conflict,
    status: skip ? 'skipped' : 'pending'
  })
}

async function children(s: Scan, source: string, target: string, relative: string) {
  try {
    const dir = await opendir(source)
    for await (const child of dir) {
      if (s.signal.aborted) return
      const next = below(relative, child.name)
      if (matches(next, s.options.exclude)) continue
      const path = join(source, child.name)
      const dest = below(target, child.name)
      if (child.isSymbolicLink()) blocked(s, path, dest, 'denied', true)
      else await visit(s, path, dest, next)
    }
  } catch {
    blocked(s, source, target, 'io')
  }
}

async function visit(s: Scan, source: string, target: string, relative: string) {
  const read = await inspectSource(s.env, source)
  if ('reason' in read) return blocked(s, source, target, read.reason)
  const directory = read.value.directory
  const contents = directory && !relative && s.options.contents
  const path = relative || basename(source)
  if (!contents && matches(path, s.options.exclude)) return
  if (!contents && (!s.options.include.length || matches(path, s.options.include)))
    await preview(s, source, target, read.value)
  if (directory) await children(s, source, contents ? s.options.target : target, relative)
}

export const scan: OutsideFiles['scan'] = async (env, sources, options, signal, emit) => {
  if (options.target) {
    const check = await inspectTarget(env, options.target)
    if ('reason' in check) return check
    if (check.value.stamp && !check.value.directory) return { reason: 'conflict' }
  }
  const page: ImportItem[] = []
  const push = (item: ImportItem) => {
    page.push(item)
    if (page.length === 64) emit(page.splice(0))
  }
  const s: Scan = { env, options, signal, seen: new Map(), complete: true, push }
  for (const source of sources) {
    if (signal.aborted) return { reason: 'cancelled' }
    await visit(s, source, below(options.target, basename(source)), '')
  }
  if (signal.aborted) return { reason: 'cancelled' }
  if (page.length) emit(page)
  return { value: s.complete }
}
