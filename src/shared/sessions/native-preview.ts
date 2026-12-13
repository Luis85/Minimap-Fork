import * as v from 'valibot'
import { bytes } from '../contract/values'
import { identifier, nativeSessionId } from './native-values'
import { tabIdSchema } from '../browser'

const scriptId = v.pipe(v.string(), v.regex(/^(?:dev|start|serve|preview|storybook)(?::[a-zA-Z0-9_-]+)*$/))
const script = v.strictObject({
  id: scriptId,
  command: v.pipe(v.string(), v.nonEmpty(), v.maxLength(2048)),
  version: identifier
})
export const previewRequest = v.strictObject({
  sessionId: nativeSessionId,
  action: v.variant('kind', [
    v.strictObject({ kind: v.literal('status') }),
    v.strictObject({ kind: v.literal('poll') }),
    v.strictObject({ kind: v.literal('start'), script, confirmed: v.literal(true) }),
    v.strictObject({ kind: v.literal('stop') }),
    v.strictObject({ kind: v.literal('allow'), origin: v.pipe(v.string(), v.maxLength(2048)) }),
    v.strictObject({ kind: v.literal('release') }),
    v.strictObject({
      kind: v.literal('capture'),
      tabId: tabIdSchema,
      captureId: identifier,
      epoch: v.pipe(v.number(), v.safeInteger())
    })
  ])
})
export const previewState = v.strictObject({
  scripts: v.array(script),
  cwd: v.string(),
  server: v.picklist(['starting', 'running', 'stopped', 'failed']),
  output: v.string(),
  console: v.string(),
  origin: v.optional(v.string()),
  image: v.optional(bytes)
})
export type PreviewRequest = v.InferOutput<typeof previewRequest>
export type PreviewState = v.InferOutput<typeof previewState>
export type DevScript = v.InferOutput<typeof script>
export const validScript = (value: unknown): value is DevScript => v.is(script, value)
