import { createContributedOperations } from '@src/main/agent-api/contributed-operations'
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { projectHandlers } from '@src/main/agent-api/devices/project-handlers'
import { remoteProjectsOperation as remoteProjects } from '@src/shared/agent-api/operations/remote-projects'
import { codex, owner, ownAgent, U } from '@tests/support/agent-api-example'

function setup() {
  const rows = [
    { id: 'a', name: 'Repo', path: '/private/a', canStart: true },
    { id: 'b', name: 'Repo', path: '/private/b', canStart: false }
  ]
  const projects = vi.fn(() => rows)
  const gate = createAgentApiGate({
    devices: {
      recognize: (token) => (token === 'phone' ? { id: 'A', control: false, start: false } : undefined),
      onChange: () => () => {}
    },
    operations: [remoteProjects] as const,
    handlers: projectHandlers(),
    access: { check: () => ({ ok: true, level: 'control' }) },
    contributed: {
      operations: [],
      callsOf: () => [remoteProjects.id],
      handlerFor: () => undefined,
      instructionsFor: () => [],
      onChange: () => ({ dispose() {} })
    },
    isOpen: () => true
  })
  const targets = {
    session: vi.fn(),
    project: vi.fn(),
    hasWindow: vi.fn(() => false),
    projects
  }
  const phone = gate.forDevice('phone', targets)
  return { gate, phone, rows, targets }
}

it('nennt mit bloßer Kopplung die offenen Projekte ohne Pfade und ohne Umgebung', async () => {
  const { phone, rows, targets } = setup()
  expect(await phone.call('remote.projects', {})).toEqual({
    ok: true,
    value: [
      { id: 'a', name: 'Repo' },
      { id: 'b', name: 'Repo' }
    ]
  })
  rows.length = 0
  expect(await phone.call('remote.projects', {})).toEqual({ ok: true, value: [] })
  expect(targets.project).not.toHaveBeenCalled()
  expect(targets.session).not.toHaveBeenCalled()
  expect(targets.hasWindow).not.toHaveBeenCalled()
})

it('zeigt dem Besitzer die Operation, lässt aber allein gekoppelte Geräte die Quelle abfragen', async () => {
  const { gate, targets, phone } = setup()
  expect(gate.available(owner)).toEqual([remoteProjects])
  expect(gate.available(ownAgent)).toEqual([])
  expect(await gate.forWindow.answer({ caller: owner, operation: remoteProjects.id, input: {} })).toEqual({
    reason: 'no-access'
  })
  expect(await gate.forDevice('weg', targets).call(remoteProjects.id, {})).toEqual({ reason: 'no-caller' })
  expect(await phone.call(remoteProjects.id, { path: '/private/a' })).toMatchObject({ reason: 'invalid-input' })
  expect(targets.projects).not.toHaveBeenCalled()
})

it('verweigert auch externen Clients, eigenen Agenten, Läufen und Erweiterungen den Aufruf', async () => {
  const { gate, targets } = setup()
  const operation = remoteProjects.id
  const run = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'lauf' } } as const
  for (const caller of [codex, ownAgent, run]) {
    expect(gate.available(caller)).toEqual([])
    expect(await gate.answer({ caller, operation, input: {} })).toEqual({ reason: 'no-access' })
  }
  expect(await gate.forExtension('plugin').call(operation, {}, { environment: U })).toEqual({ reason: 'no-access' })
  expect(targets.projects).not.toHaveBeenCalled()
})

it('hält bekannte CI-, Anspruchs- und Beobachtungsoperationen auch mit beiden Rechten geschlossen', async () => {
  const handlerFor = vi.fn(() => {
    throw Error('Das Gerät erreicht keinen Fachdienst')
  })
  const gate = createAgentApiGate({
    devices: { recognize: (id) => ({ id, control: true, start: true }), onChange: () => () => {} },
    operations: [] as const,
    handlers: {},
    access: { check: vi.fn() },
    contributed: {
      operations: createContributedOperations().operations.filter(({ id }) => id.startsWith('pull-requests.')),
      extensionOf: () => 'pull-requests',
      handlerFor,
      instructionsFor: () => [],
      onChange: () => ({ dispose() {} })
    }
  })
  const phone = gate.forDevice('A', { session: () => U, project: () => U, hasWindow: () => true })
  for (const name of ['workflow-runs', 'workflow-logs', 'claim', 'watch-state', 'watch-claims']) {
    const id = 'pull-requests.' + name
    const operation = gate.operations.find((op) => op.id === id)
    if (!operation) throw Error(id)
    const method = operation.kind === 'stream' ? phone.subscribe : phone.call
    expect(await method(id, { project: crypto.randomUUID() })).toEqual({ reason: 'no-access' })
  }
  expect(handlerFor).not.toHaveBeenCalled()
})
