import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { deviceInput, deviceInputs } from '@src/shared/agent-api/device-inputs'

const session = '9184a7c7-d9cb-46ff-9dad-0e825ae89725'
const project = '72735b70-acda-4680-820c-de02ba3f46b4'
const id = 'bb187384-6d3e-4e8d-90ea-5655b9672885'
const message = { session, sequence: 0, prompt: 'Hallo' }
const run = { id: session, sequence: 1, runId: 'Lauf' }
const start = {
  project,
  kind: 'native',
  request: id,
  provider: 'claude',
  model: 'test',
  effort: null,
  profile: 'approval',
  folder: 'main',
  prompt: 'Start'
}

// E200 unabhängig von der Zuweisung im Produkt: Profil, Session oder Projekt.
const cases: readonly [string, 'session' | 'project' | undefined, object][] = [
  ['sessions.list', undefined, {}],
  ['sessions.watch', undefined, {}],
  ['remote.projects', undefined, {}],
  ['sessions.get', 'session', { session }],
  ['sessions.read', 'session', { session, before: 3 }],
  ['sessions.timeline', 'session', { session }],
  ['sessions.send', 'session', message],
  ['sessions.steer', 'session', message],
  ['pull-requests.list', 'project', { project }],
  ['remote.grants', 'project', { project }],
  ['remote.decide-grant', 'project', { project, request: id, seen: 'a', decision: 'grant', confirmed: true }],
  ['remote.checks', 'project', { project }],
  ['remote.check-content', 'project', { project, name: 'lint' }],
  ['remote.check-document', 'project', { project, name: 'dod', commit: 'a'.repeat(40) }],
  ['remote.save-check-group', 'project', { project, title: 'Kriterien', required: true }],
  ['remote.order-check', 'project', { project, name: 'lint', version: '1', order: 'run', confirmed: true }],
  ['remote.access-requests', 'project', { project }],
  [
    'remote.decide-access',
    'project',
    {
      project,
      holder: { kind: 'client', clientId: 'codex-1' },
      since: 1,
      decision: 'decline',
      confirmed: true
    }
  ],
  ['pull-requests.inspect', 'project', { project, id, part: 'sessions' }],
  [
    'remote.change-pull-check',
    'project',
    { project, order: { pull: id, change: { kind: 'remove', name: 'lint', revision: 'r1' }, confirmed: true } }
  ],
  [
    'remote.link-pull-tickets',
    'project',
    { project, order: { pull: id, link: ['.scratch/a/issues/01-a.md'], unlink: [] } }
  ],
  ['remote.arrange-pull', 'project', { project, pull: id, spot: { how: 'top' }, seen: [id] }],
  ['remote.rank-backlog', 'project', { project, kind: 'epic', id: 'bau', spot: { how: 'top' }, revision: 'r1' }],
  ['remote.report-view', undefined, { shown: true, session, step: 3 }],
  ['remote.mark-read', 'session', { session, sequence: 3 }],
  [
    'remote.answer-question',
    'session',
    { session, question: 'q1', answer: { version: 1, eventId: 'e1', action: 'own', text: 'Später' } }
  ],
  ['remote.routines', 'project', { project, action: { kind: 'list' } }],
  ['roadmap.read', 'project', { project }],
  ['remote.assign-agent', 'session', { session, more: [id], agent: 'agent:design' }],
  ['remote.screen', 'session', { session }],
  ['remote.input', 'session', { ...message, kind: 'prompt' }],
  ['sessions.answer', 'session', { session, action: { ...run, decision: 'approve', requestId: 'A', actionId: 'B' } }],
  ['sessions.interrupt', 'session', { session, action: { ...run, decision: 'interrupt' } }],
  ['sessions.start', 'project', start],
  ['providers.connection', 'project', { project }],
  ['providers.capabilities', 'project', { project }]
]

describe('Eingaben der Geräte am Tor (E200)', () => {
  it('kennt genau die 36 Operationen', () => {
    expect(Object.keys(deviceInputs)).toHaveLength(36)
    expect(new Set(Object.keys(deviceInputs))).toEqual(new Set(cases.map(([name]) => name)))
  })
  it.each(cases)('%s übernimmt genau das vorgesehene Ziel', (name, target, input) => {
    const schema = deviceInput(name)
    if (!schema) throw new Error(name)
    expect(v.parse(schema, input)).toEqual(input)
    if (target) expect(v.safeParse(schema, { ...input, [target]: undefined }).success).toBe(false)
    const foreign = target === 'session' || 'session' in input ? { project } : { session }
    expect(v.safeParse(schema, { ...input, ...foreign }).success).toBe(false)
    expect(v.safeParse(schema, { ...input, path: '/privat' }).success).toBe(false)
  })
  it.each(['', 'pullRequests.inspect', 'pullRequests.list', 'sessions.end', 'constructor', '__proto__', 'toString'])(
    'weist die unbekannte Kennung „%s“ ab',
    (name) => {
      expect(deviceInput(name)).toBeUndefined()
    }
  )
  it('verbietet abweichende Sessionkennungen und Starts für ein Terminal', () => {
    expect(v.is(deviceInputs['sessions.interrupt'], { session, action: { ...run, id, decision: 'interrupt' } })).toBe(
      false
    )
    expect(v.is(deviceInputs['sessions.start'], { ...start, kind: 'terminal' })).toBe(false)
  })
  it('unterscheidet genau eine Terminaleingabe und erhält wörtlichen Text', () => {
    const schema = deviceInputs['remote.input']
    const key = { session, sequence: 0, kind: 'key', key: 'enter' }
    expect(v.parse(schema, key)).toEqual(key)
    expect(v.is(schema, { ...key, prompt: 'Start' })).toBe(false)
    expect(v.is(schema, { ...key, key: 'unbekannt' })).toBe(false)
    const text = { session, sequence: 0, kind: 'text', text: '  x ' }
    expect(v.parse(schema, text)).toEqual(text)
    expect(v.is(schema, { ...text, text: 'x\n' })).toBe(false)
    expect(v.parse(schema, { ...message, kind: 'prompt', prompt: ' Hallo ' })).toEqual({ ...message, kind: 'prompt' })
  })
})

const request = { ...run, requestId: 'A', actionId: 'B' }
it.each([
  { ...run, decision: 'interrupt' },
  { ...request, decision: 'approve' },
  { ...request, decision: 'deny' },
  { ...request, decision: 'reply', text: 'Antwort' },
  { id: session, sequence: 1, decision: 'key', key: 'escape' },
  { id: session, sequence: 1, decision: 'type', text: 'Eingabe' }
])('trennt Unterbrechen, Antworten und Terminaleingaben für $decision', (action) => {
  const input = { session, action }
  expect(v.is(deviceInputs['sessions.interrupt'], input)).toBe(action.decision === 'interrupt')
  expect(v.is(deviceInputs['sessions.answer'], input)).toBe(['approve', 'deny', 'reply'].includes(action.decision))
})
