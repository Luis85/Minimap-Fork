import { deviceInputs } from '@src/shared/agent-api/device-inputs'
import { describe, expect, it } from 'vitest'
import { createAdmission, deviceOperations } from '@src/main/agent-api/device-admission'
import { absolutePath } from '@src/shared/brands'

// E200 unabhängig von der Umsetzung. Jede Zeile läuft auch ohne Kopplung und ohne jedes einzelne Recht.
const matrix = [
  ['sessions.list', 'profile', 'paired', undefined],
  ['sessions.watch', 'profile', 'paired', undefined],
  ['sessions.get', 'read', 'paired', undefined],
  ['sessions.read', 'read', 'paired', undefined],
  ['sessions.timeline', 'read', 'paired', undefined],
  ['sessions.send', 'session', 'paired', undefined],
  ['sessions.steer', 'session', 'paired', undefined],
  ['pull-requests.list', 'project', 'paired', undefined],
  ['pull-requests.inspect', 'project', 'paired', undefined],
  ['remote.projects', 'profile', 'paired', undefined],
  ['remote.grants', 'project', 'control', undefined],
  ['remote.decide-grant', 'project', 'control', undefined],
  ['remote.checks', 'project', 'paired', undefined],
  ['remote.check-content', 'project', 'control', undefined],
  ['remote.check-document', 'project', 'paired', undefined],
  ['remote.order-check', 'project', 'control', undefined],
  ['remote.save-check-group', 'project', 'control', undefined],
  ['remote.access-requests', 'project', 'control', undefined],
  ['remote.decide-access', 'project', 'control', undefined],
  ['remote.arrange-pull', 'project', 'control', undefined],
  ['remote.change-pull-check', 'project', 'control', undefined],
  ['remote.link-pull-tickets', 'project', 'control', undefined],
  ['remote.rank-backlog', 'project', 'control', undefined],
  ['remote.report-view', 'profile', 'paired', undefined],
  ['remote.mark-read', 'read', 'paired', undefined],
  ['remote.answer-question', 'session', 'control', undefined],
  ['remote.routines', 'project', 'both', undefined],
  ['roadmap.read', 'project', 'paired', undefined],
  ['remote.assign-agent', 'session', 'control', undefined],
  ['remote.screen', 'session', 'paired', undefined],
  ['remote.input', 'session', 'control', 'prompt'],
  ['remote.input', 'session', 'control', 'key'],
  ['remote.input', 'session', 'control', 'text'],
  ['sessions.answer', 'session', 'control', undefined],
  ['sessions.interrupt', 'session', 'either', undefined],
  ['sessions.start', 'project', 'start', 'native'],
  ['providers.connection', 'project', 'start', undefined],
  ['providers.capabilities', 'project', 'start', undefined]
] as const

const rights = [
  { control: false, start: false },
  { control: true, start: false },
  { control: false, start: true },
  { control: true, start: true }
]
const session = absolutePath('/session')
const project = absolutePath('/project')

const targets = {
  session: (id: string) => (id === 'S' ? session : undefined),
  project: (id: string) => (id === 'P' ? project : undefined),
  hasWindow: () => true
}
const environments = { profile: undefined, project, session, read: session }

function permits(right: (typeof matrix)[number][2], control: boolean, start: boolean) {
  return { paired: true, both: control && start, control, start, either: control || start }[right]
}

describe('Geräte am Tor (agenten-zugriff/49)', () => {
  it('prüft genau die feste Liste, jede Operation mit und ohne ihre Rechte', () => {
    expect(new Set(deviceOperations)).toEqual(new Set(matrix.map(([name]) => name)))
    expect(new Set(Object.keys(deviceInputs))).toEqual(new Set(deviceOperations))
  })

  it.each(matrix)('%s auf %s mit Recht %s (Fall %#)', (operation, target, right, kind) => {
    const input = { session: 'S', project: 'P', kind }
    const environment = environments[target]
    for (const { control, start } of rights) {
      const device = { id: 'A', control, start }
      const admit = createAdmission(
        {
          recognize: (token) => (token === 'A' ? device : undefined),
          onChange: () => () => {}
        },
        Date.now
      )
      expect(admit('weg', targets, operation, input)).toEqual({ reason: 'no-caller' })
      const allows = permits(right, control, start)
      const result = admit('A', targets, operation, input)
      if (!allows) {
        expect(result).toEqual({ reason: 'no-access' })
        continue
      }
      expect(result).toMatchObject({ caller: { kind: 'device', ...device, environment } })
      const closed = admit('A', { ...targets, hasWindow: () => false }, operation, input)
      if (target === 'profile' || target === 'read') expect(closed).toHaveProperty('caller')
      else expect(closed).toEqual({ reason: 'no-window' })
      const missing = admit('A', targets, operation, { kind })
      if (target === 'profile') expect(missing).toHaveProperty('caller')
      else expect(missing).toEqual({ reason: 'invalid-input' })
    }
  })
})
