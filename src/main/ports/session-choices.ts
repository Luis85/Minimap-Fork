import type { AbsolutePath } from '../../shared/brands'
import * as v from 'valibot'
import { agentProviderIdSchema, geminiModeSchema } from '../../shared/agent-provider'
import { efforts, permissionModes, sessionModelSchema, type NewSessionChoices } from '../../shared/new-session'
import { isRecord } from '../../shared/util/as-object'
import { orUndefined } from '../../shared/util/lenient'

const choicesSchema = v.object({
  folder: v.optional(v.fallback(v.string(), ''), ''),
  providerId: orUndefined(agentProviderIdSchema),
  model: orUndefined(sessionModelSchema),
  effort: orUndefined(v.picklist(efforts)),
  permissionMode: orUndefined(v.picklist(permissionModes)),
  mode: orUndefined(geminiModeSchema)
})

/** Übernimmt nur, was der Dialog auch anbietet. */
export function toChoices(value: unknown): NewSessionChoices {
  return v.parse(choicesSchema, isRecord(value) ? value : {})
}

type Failure = { reason: 'io' | 'unsupported-version' }
export interface SessionChoices {
  load(root: AbsolutePath): { value: NewSessionChoices } | Failure
  save(root: AbsolutePath, value: NewSessionChoices | undefined): Failure | undefined
}
