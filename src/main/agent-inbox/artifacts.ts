import { randomUUID } from 'node:crypto'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { relativePath } from '../../shared/workflow/paths'
import { decodeText } from '../../shared/text-shape'
import {
  artifactLimit,
  previewLimit,
  managedArtifact,
  type CopyArtifactInput,
  type CopyArtifactResult,
  type PreviewArtifactResult
} from '../../shared/agent-inbox/artifacts'
import type { InboxCoordinator } from './coordinator'
import type { EnvironmentFiles } from '../ports/environment-files'
import { readThread } from './markdown'

interface Context {
  context: AbsolutePath
  coordinator: InboxCoordinator
  files: EnvironmentFiles
  live: () => boolean
}
const outside = { reason: 'outside' } as const
const missing = { reason: 'missing' } as const
const unavailable = { reason: 'unavailable' } as const

// Jedes Glied prüfen. Auch ein innerhalb der Umgebung auflösbarer Verweis ist kein Kopierziel.
async function inspect(files: EnvironmentFiles, root: AbsolutePath, path: EntryPath, kind: 'file' | 'folder') {
  let current = ROOT_ENTRY
  for (const part of path.split('/')) {
    const entry = childEntry(current, part)
    if (!entry) return outside
    const actual = await files.kind(root, entry, { follow: false })
    if (typeof actual !== 'string') return actual.reason === 'missing' ? missing : outside
    if (actual !== (entry === path ? kind : 'folder')) return outside
    current = entry
  }
}

async function active(files: EnvironmentFiles, root: AbsolutePath, folder: EntryPath, threadId: string) {
  const path = childEntry(folder, 'thread.md')
  if (await inspect(files, root, path, 'file')) return false
  const read = await files.readText(root, path, { maxBytes: 65536 })
  if ('reason' in read) return false
  const thread = readThread(read.text)
  return !('reason' in thread) && thread.id === threadId && thread.lifecycle === 'open'
}

function destination(folder: EntryPath, source: EntryPath) {
  const name = source.split('/').at(-1) ?? 'file'
  const safe = name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-80)
  const suffix = /\.(?:txt|md|log|json|csv|pdf|png|jpe?g|gif|webp)$/i.test(safe) ? '' : '.bin'
  return childEntry(folder, randomUUID() + '-' + safe + suffix)
}

async function readFile(files: EnvironmentFiles, root: AbsolutePath, path: EntryPath) {
  const invalid = await inspect(files, root, path, 'file')
  if (invalid) return invalid
  const read = await files.readBytes(root, path, artifactLimit)
  if ('reason' in read) {
    if (read.reason === 'not-a-file') return outside
    return { reason: read.reason }
  }
  if (read.size !== read.data.byteLength || read.size > artifactLimit) return { reason: 'too-large' } as const
  return read
}

async function copy(parts: Context, root: AbsolutePath, input: CopyArtifactInput): Promise<CopyArtifactResult> {
  const { files, context, live } = parts
  const source = relativePath(input.source)
  const folder = childEntry(childEntry(childEntry(ROOT_ENTRY, '.minimap'), 'chats'), input.threadId)
  if (!source || !folder) return outside
  if (!live()) return unavailable
  if (!(await active(files, root, folder, input.threadId))) return { reason: 'archived' }
  const read = await readFile(files, context, source)
  if ('reason' in read) return read
  const copies = childEntry(folder, 'artifacts')
  if (!live()) return unavailable
  const made = await files.makeFolder(root, copies)
  if (typeof made !== 'string') return outside
  const invalid = await inspect(files, root, copies, 'folder')
  if (invalid) return invalid
  const path = destination(copies, source)
  if (!path) return outside
  const current = async () =>
    !(await inspect(files, root, copies, 'folder')) && (await active(files, root, folder, input.threadId)) && live()
  const result = await files.createExclusive(root, path, read.data, current, 'atomic')
  if ('reason' in result) return { reason: 'failed' }
  return { value: { kind: 'artifact', path } }
}
export async function copyArtifact(parts: Context, input: CopyArtifactInput): Promise<CopyArtifactResult> {
  const result = await parts.coordinator.run(parts.context, (root) => copy(parts, root.root, input))
  if ('value' in result) return result
  switch (result.reason) {
    case 'busy':
    case 'conflict':
    case 'unauthorized':
      return unavailable
    default:
      return { reason: result.reason }
  }
}

export async function previewArtifact(parts: Context, path: string): Promise<PreviewArtifactResult> {
  const artifact = managedArtifact(path)
  if (!artifact) return outside
  const found = await parts.coordinator.resolve(parts.context)
  if ('reason' in found || !parts.live()) return unavailable
  const read = await readFile(parts.files, found.value.root, artifact.entry)
  if ('reason' in read) return read
  if (!parts.live()) return unavailable
  const text = read.size <= previewLimit ? decodeText(read.data) : undefined
  return { value: { size: read.size, text } }
}
