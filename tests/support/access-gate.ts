/**
 * Das Tor für ein Fenster mit den echten Handlern für den Zugriff (agenten-zugriff/44): was die Routen der Karte und der
 * Client-Tokens fragen. Das Register fragt es für ein Fenster nie; täte es das, antwortete es `operation-failed`.
 */
import { vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { accessHandlers, type AccessHandlerParts } from '@src/main/agent-api/access/handlers'
import type { AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import * as deciding from '@src/shared/agent-api/operations/decide-who-has-access'
import { accessJournal } from '@src/shared/agent-api/operations/see-who-has-access'

const { accessGrant, accessPreGrant, clientTokensCreate, clientTokensRevoke } = deciding
const OPERATIONS = [accessJournal, accessGrant, accessPreGrant, clientTokensCreate, clientTokensRevoke] as const

export function accessGate(
  parts: AccessHandlerParts,
  registry: AgentOperationParts['registry']
): AgentOperationParts & { check: ReturnType<typeof vi.fn<() => never>> } {
  const check = vi.fn<() => never>(() => {
    throw new Error('Ein Fenster fragt das Register nie.')
  })
  const gate = createAgentApiGate({ operations: OPERATIONS, handlers: accessHandlers(parts), access: { check } })
  return { gate: gate.forWindow, registry, scopeOf: createConnectionScopes(vi.fn()).scopeOf, check }
}
