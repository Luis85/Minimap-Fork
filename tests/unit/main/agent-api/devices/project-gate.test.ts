import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { projectHandlers } from '@src/main/agent-api/devices/project-handlers'
import { remoteProjects } from '@src/shared/agent-api/operations/remote-projects'
import { owner, ownAgent } from '@tests/support/agent-api-example'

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
    access: { check: vi.fn() }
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
