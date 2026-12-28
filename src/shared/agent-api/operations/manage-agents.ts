/** Agenten der eigenen Umgebung lesen, beobachten und anhalten (agents-actors-and-personas/78). */
import * as v from 'valibot'
import { agentOverviewsSchema, thoughtRefSchema } from '../../contract/minimap-agents'
import { defineOperation } from '../define-operation'

const read = {
  useCase: 'manage-agents',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.object({}),
  reasons: {}
} as const

export const agentsList = defineOperation({
  ...read,
  id: 'minimap-agents.list',
  output: agentOverviewsSchema,
  description: 'List the Minimap agents in your environment with status, decisions and pending messages.'
})

export const agentsChanged = defineOperation({
  ...read,
  id: 'minimap-agents.changed',
  kind: 'stream',
  snapshot: agentOverviewsSchema,
  change: agentOverviewsSchema,
  description: 'Follow the agents in your environment. The snapshot and each change contain the full list.'
})

export const agentsStop = defineOperation({
  useCase: 'manage-agents',
  id: 'minimap-agents.stop',
  access: 'control',
  effect: 'write',
  needsApp: true,
  input: thoughtRefSchema,
  output: v.object({ ok: v.literal(true) }),
  reasons: { 'not-running': 'absent' },
  description:
    'Stop one thought identified by agent, chat and message. The message stays in the chat. not-running: no matching thought can be stopped.'
})
