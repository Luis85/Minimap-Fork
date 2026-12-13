import type { Refused } from '../file-problem'
import * as v from 'valibot'

export const setupGroups = ['protocol', 'schemas', 'examples', 'skill', 'profiles', 'ignore'] as const
const group = v.picklist(setupGroups)
const token = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
const file = v.object({
  group,
  path: v.string(),
  content: v.string(),
  status: v.picklist(['missing', 'append', 'managed', 'preserved'])
})
export const setupCommand = v.union([
  v.strictObject({ action: v.literal('preview') }),
  v.strictObject({
    action: v.picklist(['install', 'revoke']),
    groups: v.pipe(v.array(group), v.minLength(1), v.maxLength(setupGroups.length)),
    token
  })
])
const setupReason = v.picklist(['stale', 'unavailable', 'failed'])
export const setupResult = v.union([
  v.object({ state: v.literal('preview'), token, files: v.array(file) }),
  v.object({ state: v.literal('done'), count: v.pipe(v.number(), v.safeInteger(), v.minValue(0)) }),
  v.object({ reason: setupReason })
])
const configuration = v.object({
  value: v.object({
    configuration: v.string(),
    environment: v.string(),
    version: v.literal(2),
    installed: v.boolean(),
    verified: v.boolean()
  })
})
export const configurationResult = v.union([configuration, v.object({ reason: v.literal('unavailable') })])
export type InboxSetupGroup = (typeof setupGroups)[number]
export type InboxSetupCommand = v.InferOutput<typeof setupCommand>
export type InboxSetupResult =
  | Extract<v.InferOutput<typeof setupResult>, { state: string }>
  | Refused<v.InferOutput<typeof setupReason>>
export type InboxSetupFile = v.InferOutput<typeof file>
export type InboxConfigurationResult = v.InferOutput<typeof configuration> | Refused<'unavailable'>
