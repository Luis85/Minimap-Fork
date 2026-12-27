import type { Refused } from '../file-problem'
import * as v from 'valibot'
import { inboxIdSchema } from './model'
import { relativePath } from '../workflow/paths'

export const artifactLimit = 10 * 1024 * 1024
export const previewLimit = 256 * 1024
const path = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4096))
const reason = v.strictObject({
  reason: v.picklist(['outside', 'credential-file', 'missing', 'too-large', 'archived', 'unavailable', 'failed'])
})
export const copyArtifactInput = v.strictObject({ threadId: inboxIdSchema, source: path })
export const previewArtifactInput = v.strictObject({ path })
const copySuccess = v.strictObject({ value: v.strictObject({ kind: v.literal('artifact'), path }) })
export const copyArtifactResult = v.union([reason, copySuccess])
const previewSuccess = v.strictObject({
  value: v.strictObject({
    size: v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(artifactLimit)),
    text: v.optional(v.pipe(v.string(), v.maxLength(previewLimit)))
  })
})
export const previewArtifactResult = v.union([reason, previewSuccess])
type ArtifactRefusal = Refused<v.InferOutput<typeof reason>['reason']>
export type CopyArtifactInput = v.InferOutput<typeof copyArtifactInput>
export type CopyArtifactResult = v.InferOutput<typeof copySuccess> | ArtifactRefusal
export type PreviewArtifactResult = v.InferOutput<typeof previewSuccess> | ArtifactRefusal

export function managedArtifact(path: string) {
  const entry = relativePath(path)
  if (!entry || entry !== path) return
  const [metadata, chats, threadId, folder, name, extra] = entry.split('/')
  if (
    metadata !== '.minimap' ||
    chats !== 'chats' ||
    !v.is(inboxIdSchema, threadId) ||
    folder !== 'artifacts' ||
    !name ||
    extra
  )
    return
  return { entry, threadId, name }
}
