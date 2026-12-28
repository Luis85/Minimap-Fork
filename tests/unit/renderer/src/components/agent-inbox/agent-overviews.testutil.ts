/** Stand und Änderungen der Agenten am selben Katalog wie im Fenster. */
import type { AgentOverview } from '@src/shared/contract/minimap-agents'
import { operationCalls } from '@src/shared/contract/operation-calls'
import { fakeApi } from '@tests/unit/api-module'

export function listAgents(read: () => AgentOverview[] | Promise<AgentOverview[]>) {
  fakeApi().answer(operationCalls.read, async () => ({ ok: true as const, value: await read() }))
}

export function showAgents(read: () => AgentOverview[]) {
  fakeApi().streams.stream('minimap-agents.changed', read)
  listAgents(read)
}
