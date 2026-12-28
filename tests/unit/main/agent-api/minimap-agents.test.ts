/** Agenten des eigenen Ordners über das Tor (agents-actors-and-personas/78). */
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { minimapAgentHandlers } from '@src/main/agent-api/minimap-agents'
import { agentsList, agentsChanged, agentsStop } from '@src/shared/agent-api/operations/manage-agents'
import type { AgentOverview } from '@src/shared/contract/minimap-agents'
import { codex, owner, U } from '@tests/support/agent-api-example'

const agent: AgentOverview = { id: 'assistant', name: 'Minimap', status: 'thinking', brain: true }
const thought = { agent: agent.id, chat: 'c1', message: 'm1' }

function setup(enabled = true) {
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
  const gate = createAgentApiGate({
    operations: [agentsList, agentsChanged, agentsStop] as const,
    handlers: minimapAgentHandlers(() => (enabled ? agents : undefined)),
    access: {
      check: ({ required }) => (required === 'control' ? { reason: 'no-access' } : { ok: true, level: 'see' }),
      peek: () => ({ ok: true, level: 'see' }),
      onChange: () => ({ dispose() {} })
    }
  })
  return { gate, overview, stop, listeners }
}

it('liest nur in der eigenen Umgebung und reserviert Stoppen für Steuern', async () => {
  const { gate, overview, stop } = setup()
  expect(await gate.answer({ operation: agentsList.id, input: {}, caller: codex, folder: U })).toMatchObject({
    value: [agent]
  })
  expect(overview).toHaveBeenCalledExactlyOnceWith(U)
  expect(await gate.answer({ operation: agentsStop.id, input: thought, caller: codex, folder: U })).toMatchObject({
    reason: 'no-access'
  })
  expect(stop).not.toHaveBeenCalled()
  const cancel = () => gate.forWindow.answer({ operation: agentsStop.id, input: thought, caller: owner })
  expect(await cancel()).toMatchObject({ ok: true })
  expect(stop).toHaveBeenCalledExactlyOnceWith(U, thought)
  stop.mockReturnValue(false)
  expect(await cancel()).toMatchObject({ reason: 'not-running' })
})

it('liest ohne Laufzeit keine Agenten und meldet keinen laufenden Gedanken', async () => {
  const { gate } = setup(false)
  expect(await gate.forWindow.answer({ operation: agentsList.id, input: {}, caller: owner })).toMatchObject({
    value: []
  })
  expect(await gate.forWindow.answer({ operation: agentsStop.id, input: thought, caller: owner })).toMatchObject({
    reason: 'not-running'
  })
})

it('liefert Stand und Änderung der eigenen Umgebung und meldet den Strom beim Abbruch ab', async () => {
  const { gate, overview, listeners } = setup()
  const signal = new AbortController()
  const stream = await gate.forWindow.subscribe({
    operation: agentsChanged.id,
    input: {},
    caller: owner,
    signal: signal.signal
  })
  if ('reason' in stream) throw new Error(stream.reason)
  const lines = stream[Symbol.asyncIterator]()
  expect((await lines.next()).value).toMatchObject({ seq: 0, snapshot: [agent] })
  const next: AgentOverview = { ...agent, status: 'waiting' }
  overview.mockResolvedValue([next])
  for (const listener of listeners) listener()
  expect((await lines.next()).value).toMatchObject({ seq: 1, change: [next] })
  expect(overview).toHaveBeenLastCalledWith(U, { recent: true })
  signal.abort()
  expect(listeners.size).toBe(0)
})
