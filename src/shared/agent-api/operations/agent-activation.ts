/** Die Freigabe einer konkreten Projektdefinition durch den Menschen in seinem Fenster (agents-actors-and-personas/77). */
import * as v from 'valibot'
import { profileIdSchema } from '../../agent-profiles/model'
import { GRANT_LEVELS } from '../access'
import { defineOperation } from '../define-operation'

const human = {
  useCase: 'decide-who-has-access',
  access: 'control',
  needsApp: true,
  callers: 'human'
} as const
const agent = profileIdSchema
const revision = v.pipe(v.string(), v.nonEmpty(), v.maxLength(256))
const level = v.picklist(GRANT_LEVELS)
const refused = { 'not-recorded': 'other', 'not-saved': 'other' } as const

export const previewActivation = defineOperation({
  ...human,
  id: 'access.preview-activation',
  effect: 'read',
  input: v.strictObject({ agent }),
  output: v.strictObject({
    revision,
    profile: v.string(),
    tree: v.string(),
    tools: v.array(v.string()),
    requested: level,
    granted: v.optional(level),
    effective: level
  }),
  reasons: { 'no-profile': 'absent' },
  description: 'For the human only, in the Minimap window: review the current agent definition before granting access.'
})

export type ActivationPreview = v.InferOutput<typeof previewActivation.output>

export const activateAgent = defineOperation({
  ...human,
  id: 'access.activate-agent',
  effect: 'write',
  input: v.strictObject({ agent, revision, level }),
  output: v.strictObject({}),
  reasons: { ...refused, 'profile-changed': 'other' },
  description: 'For the human only, in the Minimap window: activate the reviewed revision at most at the chosen level.'
})

export const revokeActivation = defineOperation({
  ...human,
  id: 'access.revoke-activation',
  effect: 'write',
  input: v.strictObject({ agent }),
  output: v.strictObject({}),
  reasons: refused,
  description: 'For the human only, in the Minimap window: withdraw the activation even if the definition is invalid.'
})
