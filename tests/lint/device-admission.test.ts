import { describe, expect, it } from 'vitest'
import { createAdmission, deviceOperations } from '@src/main/agent-api/devices/admission'
import { absolutePath } from '@src/shared/brands'

// E200 unabhängig von der Umsetzung. Jede Zeile läuft auch ohne Kopplung und ohne jedes einzelne Recht.
const matrix = [
  ['sessions.list', 'profile', 'paired'],
  ['sessions.watch', 'profile', 'paired'],
  ['sessions.get', 'read', 'paired'],
  ['sessions.read', 'read', 'paired'],
  ['sessions.timeline', 'read', 'paired'],
  ['sessions.send', 'session', 'paired'],
  ['sessions.steer', 'session', 'paired'],
  ['pullRequests.list', 'project', 'paired'],
  ['pullRequests.inspect', 'project', 'paired'],
  ['remote.projects', 'profile', 'paired'],
  ['remote.screen', 'session', 'paired'],
  ['remote.input', 'session', 'paired', 'prompt'],
  ['remote.input', 'session', 'control', 'key'],
  ['remote.input', 'session', 'control', 'text'],
  ['sessions.answer', 'session', 'control'],
  ['sessions.interrupt', 'session', 'either'],
  ['sessions.start', 'project', 'start', 'native'],
  ['providers.connection', 'project', 'start'],
  ['providers.capabilities', 'project', 'start']
] as const

const session = absolutePath('/session')
const project = absolutePath('/project')

describe('Geräte am Tor (agenten-zugriff/49)', () => {
  it('prüft genau die feste Liste, jede Operation mit und ohne ihre Rechte', () => {
    expect(new Set(deviceOperations)).toEqual(new Set(matrix.map(([name]) => name)))
  })

  it.each(matrix)('%s auf %s mit Recht %s (Fall %#)', (operation, target, right, kind) => {
    const input = { session: 'S', project: 'P', kind }
    const environment = target === 'profile' ? undefined : target === 'project' ? project : session
    const targets = {
      session: (id: string) => (id === 'S' ? session : undefined),
      project: (id: string) => (id === 'P' ? project : undefined),
      hasWindow: () => true
    }
    for (const control of [false, true]) {
      for (const start of [false, true]) {
        const device = { id: 'A', control, start }
        const admit = createAdmission(
          {
            recognize: (token) => (token === 'A' ? device : undefined),
            onChange: () => () => {}
          },
          Date.now
        )
        expect(admit('weg', targets, operation, input)).toEqual({ reason: 'no-caller' })
        const allows = { paired: true, control, start, either: control || start }[right]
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
    }
  })
})
