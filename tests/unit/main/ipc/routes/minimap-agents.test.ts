/** Das Fenster ruft list und stop über den Katalog und abonniert changed am Tor (agents-actors-and-personas/78). */
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { createAgentApiGate } from '@src/main/agent-api'
import { minimapAgentHandlers } from '@src/main/agent-api/minimap-agents'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { routeOperationCalls } from '@src/main/ipc/routes/operation-calls'
import { routeOperationStreams } from '@src/main/ipc/routes/agent-operations'
import { agentsList, agentsChanged, agentsStop } from '@src/shared/agent-api/operations/manage-agents'
import { absolutePath } from '@src/shared/brands'
import { contractEntries } from '@src/shared/contract'
import { operationCalls } from '@src/shared/contract/operation-calls'
import { operationStreams } from '@src/shared/contract/operation-streams'
import type { AgentOverview } from '@src/shared/contract/minimap-agents'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

const root = absolutePath('/projects/demo')
const agent: AgentOverview = { id: 'assistant', name: 'Minimap', brain: true, status: 'thinking' }
const thought = { agent: agent.id, chat: 'c1', message: 'm1' }

function setup() {
  const shown = fakePage(1)
  const start = fakePage(2)
  const overview = vi.fn(async () => [agent])
  const stop = vi.fn(() => true)
  const listeners = new Set<() => void>()
  const agents = {
    overview,
    stop,
    onChange(listener: () => void) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
  const { forWindow: gate } = createAgentApiGate({
    operations: [agentsList, agentsChanged, agentsStop] as const,
    handlers: minimapAgentHandlers(() => agents),
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
  })
  const { scopeOf } = createConnectionScopes(vi.fn())
  const harness = routeHarness((router) => {
    const parts = {
      gate,
      scopeOf,
      registry: {
        environmentOf: ({ id }: { id: typeof shown.id }) => (id === shown.id ? { path: root, name: 'demo' } : null)
      }
    }
    routeOperationCalls(router, parts)
    routeOperationStreams(router, parts)
  })
  return { ...harness, overview, stop, listeners, shown, start, scopeOf }
}

it('hat keinen eigenen Agentenkanal und trennt Aufrufe mit und ohne Schreibwirkung', () => {
  expect(contractEntries.filter(({ channel }) => channel.startsWith('minimap-agents.'))).toEqual([])
  expect(operationCalls.read.reads).toBe(true)
  expect(operationCalls.write.reads).toBe(false)
  expect(v.is(operationCalls.read.input, { operation: agentsStop.id, input: thought })).toBe(false)
  expect(v.is(operationCalls.write.input, { operation: agentsStop.id, input: {} })).toBe(false)
  expect(v.is(operationCalls.write.input, { operation: 'sessions.send', input: thought })).toBe(false)
})

it('liest und stoppt nur für den Ordner des Fensters', async () => {
  const { call, shown, start, overview, stop } = setup()
  const read = { operation: agentsList.id, input: {} }
  const write = { operation: agentsStop.id, input: thought }
  expect(await call(operationCalls.read, read, shown)).toEqual({ ok: true, value: [agent] })
  expect(await call(operationCalls.read, read, start)).toEqual({ reason: 'no-environment' })
  expect(overview).toHaveBeenCalledExactlyOnceWith(root)
  expect(await call(operationCalls.write, write, shown)).toEqual({ ok: true, value: { ok: true } })
  expect(await call(operationCalls.write, write, start)).toEqual({ reason: 'no-environment' })
  expect(stop).toHaveBeenCalledExactlyOnceWith(root, thought)
})

it('schickt Änderungen nur an das angemeldete Fenster und beendet den Strom mit seinem Bereich', async () => {
  const { call, send, shown, start, listeners, scopeOf } = setup()
  const subscription = crypto.randomUUID()
  const input = { subscription, operation: agentsChanged.id, input: {} }
  expect(await call(operationStreams.subscribe, input, shown)).toEqual({ ok: true })
  const expectElement = async (element: object) =>
    vi.waitFor(() =>
      expect(shown.send).toHaveBeenCalledWith(operationStreams.element.channel, { subscription, element })
    )
  await expectElement({ seq: 0, snapshot: [agent] })
  send(operationStreams.taken, { subscription }, shown)
  for (const notify of listeners) notify()
  await expectElement({ seq: 1, change: [agent] })
  expect(start.send).not.toHaveBeenCalled()
  scopeOf(shown).dispose()
  expect(listeners.size).toBe(0)
})
