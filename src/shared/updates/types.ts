import * as v from 'valibot'

const reason = v.picklist([
  'offline',
  'no-release',
  'unreachable',
  'rate-limited',
  'incomplete',
  'checksum',
  'invalid',
  'install',
  'busy',
  'unknown'
])
export type UpdateReason = v.InferOutput<typeof reason>

const release = v.object({
  version: v.string(),
  url: v.string(),
  date: v.string(),
  notes: v.string(),
  mode: v.picklist(['download', 'notice'])
})
export type UpdateRelease = v.InferOutput<typeof release>

export const updateState = v.variant('status', [
  v.object({ status: v.literal('off') }),
  v.object({ status: v.literal('idle'), checked: v.boolean() }),
  v.object({ status: v.literal('checking') }),
  v.object({ status: v.literal('cached'), reason: v.optional(reason) }),
  v.object({ status: v.literal('available'), release }),
  v.object({ status: v.literal('downloading'), release }),
  v.object({ status: v.literal('ready'), release, deferred: v.optional(v.picklist(['busy', 'unknown'])) }),
  v.object({ status: v.literal('notice'), release }),
  v.object({ status: v.literal('failed'), reason, manual: v.boolean() })
])
export type UpdateState = v.InferOutput<typeof updateState>

/** Die Annahme des Neustartwunsches entscheidet noch nicht über die spätere Rückfrage zum Beenden. */
export const updateRestart = v.picklist(['accepted', 'cancelled', 'asking', 'quitting', 'pending', 'unavailable'])
export type UpdateRestart = v.InferOutput<typeof updateRestart>
