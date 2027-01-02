import { describe, expect, it, vi } from 'vitest'
import { createAdmission } from '@src/main/agent-api/device-admission'
import { absolutePath } from '@src/shared/brands'

function setup() {
  let time = 0
  const devices = new Map(['A', 'B'].map((id) => [id, { id, control: true, start: true }]))
  const dispose = vi.fn()
  const onChange = vi.fn((_changed: () => void) => dispose)
  const admit = createAdmission(
    {
      recognize: (token) => devices.get(token),
      onChange
    },
    () => time
  )
  const targets = {
    session: vi.fn((id: string) => (id === 'S' ? absolutePath('/s') : undefined)),
    project: vi.fn((id: string) => (id === 'P' ? absolutePath('/p') : undefined)),
    hasWindow: vi.fn(() => true)
  }
  function call(operation: string, token = 'A', kind = operation === 'sessions.start' ? 'native' : 'prompt') {
    const admitted = admit(token, targets, operation, { session: 'S', project: 'P', kind })
    return 'reason' in admitted || admitted.reserve() ? admitted : { reason: 'rate-limited' }
  }
  return {
    admit,
    call,
    targets,
    devices,
    dispose,
    onChange,
    at: (now: number) => {
      time = now
    }
  }
}

describe('Zulassung am Gerätetor', () => {
  it.each([
    'settings.set',
    'sessions.end',
    'sessions.rename',
    'catalog.list',
    'core.status',
    'pull-requests.workflows',
    'native.discover',
    'providers.runtime',
    'native.folder-files',
    'native.folder-skills',
    'native.folders',
    'toString',
    '__proto__'
  ])('verweigert %s auch mit beiden Rechten', (operation) => {
    expect(setup().call(operation)).toEqual({ reason: 'no-access' })
  })

  it('verweigert den Start eines Terminals selbst mit beiden Rechten', () => {
    expect(setup().call('sessions.start', 'A', 'terminal')).toEqual({ reason: 'no-access' })
  })

  it('lässt kein erfundenes Ziel und keinen Pfad anstelle einer Kennung zu', () => {
    const { admit, targets } = setup()
    expect(admit('A', targets, 'sessions.get', { session: 'weg', environment: '/s' })).toEqual({
      reason: 'outside-scope'
    })
    expect(admit('A', targets, 'pull-requests.list', { environment: '/p' })).toEqual({ reason: 'invalid-input' })
    expect(targets.hasWindow).not.toHaveBeenCalled()
  })

  it('prüft bis zur Ausführung dieselbe Session und das offene Fenster', () => {
    const { call, targets } = setup()
    const result = call('sessions.send')
    if ('reason' in result) throw new Error(result.reason)
    expect(result.recheck()).toBeUndefined()
    targets.hasWindow.mockReturnValue(false)
    expect(result.recheck()).toBe('no-window')
    targets.session.mockReturnValue(absolutePath('/anders'))
    expect(result.recheck()).toBe('outside-scope')
  })

  it('beobachtet Entzug, Wechsel und geänderte Teilansicht und meldet den Zuhörer ab', () => {
    const { call, devices, onChange, dispose } = setup()
    const result = call('remote.projects')
    if ('reason' in result) throw new Error(result.reason)
    const changed = vi.fn()
    const watch = result.watch(changed)
    expect(onChange).toHaveBeenCalledWith(changed)
    for (const device of [
      { id: 'A', start: false, control: true },
      { id: 'A', start: true, control: false },
      { id: 'B', start: true, control: true }
    ]) {
      devices.set('A', device)
      expect(result.recheck()).toBe('access-revoked')
    }
    devices.delete('A')
    expect(result.recheck()).toBe('access-revoked')
    expect(call('remote.projects')).toEqual({ reason: 'no-caller' })
    watch.dispose()
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('zählt nur angenommene Aufträge gemeinsam, getrennt von Starts und Tasten', () => {
    const { call, targets } = setup()
    targets.hasWindow.mockReturnValue(false)
    expect(call('sessions.send')).toEqual({ reason: 'no-window' })
    targets.hasWindow.mockReturnValue(true)
    for (let i = 0; i < 10; i++) {
      for (const operation of ['sessions.send', 'sessions.steer', 'remote.input']) {
        const result = call(operation)
        if ('reason' in result) throw new Error(result.reason)
        expect(result.recheck()).toBeUndefined()
      }
    }
    expect(call('remote.input')).toEqual({ reason: 'rate-limited' })
    expect(call('remote.input', 'A', 'key')).toHaveProperty('caller')
    expect(call('sessions.start')).toHaveProperty('caller')
  })

  it.each([
    ['sessions.send', 30],
    ['sessions.start', 6]
  ] as const)('begrenzt %s je Gerät auf %i in der gleitenden Minute', (operation, limit) => {
    const { call, at } = setup()
    expect(call(operation)).toHaveProperty('caller')
    at(500)
    for (let i = 1; i < limit; i++) expect(call(operation)).toHaveProperty('caller')
    at(59_999)
    expect(call(operation)).toEqual({ reason: 'rate-limited' })
    expect(call(operation, 'B')).toHaveProperty('caller')
    at(60_000)
    expect(call(operation)).toHaveProperty('caller')
    expect(call(operation)).toEqual({ reason: 'rate-limited' })
    at(60_500)
    expect(call(operation)).toHaveProperty('caller')
  })
})

it.each([
  ['sessions.send', 'prompt', false, false, true],
  ['sessions.steer', 'prompt', false, false, true],
  ['remote.input', 'prompt', true, false, true],
  ['remote.input', 'prompt', false, true, false],
  ['remote.input', 'key', false, true, false],
  ['remote.input', 'text', true, false, true],
  ['sessions.answer', '', true, false, true],
  ['sessions.answer', '', false, true, false],
  ['sessions.start', 'native', false, true, true],
  ['sessions.start', 'native', true, false, false],
  ['sessions.interrupt', '', false, true, true],
  ['sessions.interrupt', '', true, false, true],
  ['sessions.interrupt', '', false, false, false]
] as const)(
  'prüft bei %s (%s) genau das nötige Recht nach (control %s, start %s)',
  (operation, kind, control, start, ok) => {
    const { call, devices } = setup()
    const result = call(operation, 'A', kind)
    if ('reason' in result) throw Error(result.reason)
    devices.set('A', { id: 'A', control, start })
    expect(result.recheck()).toBe(ok ? undefined : 'access-revoked')
  }
)
