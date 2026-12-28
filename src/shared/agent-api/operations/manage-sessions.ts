/** Eingaben enthalten weder Terminaltasten noch eine beliebige Befehlszeile. */
import * as v from 'valibot'
import { sessionIdSchema } from '../../brands'
import { name, path, prompt } from '../../contract/values'
import { identifier } from '../../sessions/native-values'
import { instanceId } from '../../sessions/provider-target'
import { COMMON_REASONS, defineOperation } from '../define-operation'

const write = {
  useCase: 'manage-sessions',
  access: 'control',
  effect: 'write',
  needsApp: true,
  reasons: {
    'not-found': COMMON_REASONS['not-found'],
    'not-owner': 'other',
    'session-busy': 'conflict',
    unavailable: 'other'
  }
} as const
const reasons = {
  ...write.reasons,
  conflict: 'conflict',
  'account-missing': 'other',
  'account-duplicate': 'other',
  'account-unreachable': 'other',
  'account-off': 'other',
  'project-unknown': 'other',
  'permission-required': 'other',
  'no-folder': 'absent',
  'no-window': 'absent',
  'no-history': 'absent',
  'history-too-large': 'other',
  'setup-approval': 'other',
  'no-worktree': 'absent'
} as const
export type SessionStartReason = keyof typeof reasons
// Basis des Worktrees wie im Dialog (contract/new-session): Branch oder Commit, keine Anbieterkennung.
const refName = v.pipe(v.string(), v.nonEmpty(), v.maxLength(255))
export const sessionsStart = defineOperation({
  ...write,
  id: 'sessions.start',
  input: v.strictObject({
    kind: v.picklist(['terminal', 'native']),
    provider: instanceId,
    request: v.optional(identifier),
    prompt: v.optional(prompt, ''),
    directory: v.optional(path, ''),
    model: v.optional(identifier),
    source: v.optional(sessionIdSchema),
    worktree: v.optional(v.strictObject({ base: refName, short: v.pipe(v.string(), v.regex(/^[0-9a-z]{1,12}$/)) })),
    pullRequest: v.optional(identifier)
  }),
  output: v.strictObject({ session: sessionIdSchema, unlinked: v.optional(v.literal(true)) }),
  reasons,
  description:
    'Start a native chat or terminal in your environment. Reuse request only for a retry of the same start. Different input with the same request returns conflict. Use a relative directory, a new worktree (base and short), or pullRequest for its existing worktree. source includes history from this environment. no-history or history-too-large: choose another source. unlinked: the session started but linking failed.'
})
export type SessionStartInput = v.InferOutput<typeof sessionsStart.input>
const one = { session: sessionIdSchema }
const done = v.strictObject({ session: sessionIdSchema })
export const sessionsEnd = defineOperation({
  ...write,
  id: 'sessions.end',
  input: v.strictObject(one),
  output: done,
  description:
    'End a session held by Minimap. not-owner: an external service holds it or the caller cannot control the terminal.'
})
export const sessionsRename = defineOperation({
  ...write,
  id: 'sessions.rename',
  input: v.strictObject({ ...one, name: v.pipe(name, v.trim(), v.nonEmpty()) }),
  output: done,
  description: 'Rename a session. not-owner: a running terminal only accepts input from its window.'
})
