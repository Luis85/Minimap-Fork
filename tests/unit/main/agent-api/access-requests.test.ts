/** Die offenen Anfragen für das Terminal (agenten-zugriff/46): je Anfrage eine Kennung, und eine Antwort gilt nur ihr. */
import { expect, it } from 'vitest'
import { createAccessRequests, type AccessRegister } from '@src/main/agent-api'
import {
  ask,
  client,
  codex,
  events,
  MINUTE,
  now,
  ownAgent,
  register,
  setPreGranted,
  U
} from './access-register.testutil'

function setup(before: (access: AccessRegister) => void = () => {}) {
  const access = register()
  before(access)
  const requests = createAccessRequests({ register: access, nameOf: ({ kind }) => `Name ${kind}` })
  const seen: string[] = []
  requests.watch({
    asked: ({ request, holder, folder, level }) =>
      void seen.push(`+${request} ${holder.kind} ${holder.name} ${folder} ${level}`),
    closed: (request) => void seen.push(`-${request}`)
  })
  return { access, requests, seen }
}

it('nennt, was schon offen ist, und jede neue Anfrage einmal', () => {
  const { access, seen } = setup((early) => void ask(early, codex()))
  ask(access, codex())
  ask(access, ownAgent())
  expect(seen).toEqual(['+1 client Name client /u see', '+2 agent Name agent /u see'])
})

it('erteilt genau die erbetene Stufe für die Frist, und meldet sie nicht noch als erledigt', () => {
  const { access, requests, seen } = setup()
  ask(access, codex(), 'control')
  expect(requests.answer({ request: 1, answer: '1h' })).toBe('granted')
  expect(access.current()).toEqual([
    { state: 'granted', holder: client, environment: U, level: 'control', until: now + 60 * MINUTE }
  ])
  expect(seen).toHaveLength(1)
  expect(requests.answer({ request: 1, answer: 'app' })).toBe('gone')
})

it('„Ansicht“ gilt wie auf der Karte ohne Frist', () => {
  const { access, requests } = setup()
  ask(access, codex(), 'view')
  requests.answer({ request: 1, answer: '15m' })
  expect(access.current()).toMatchObject([{ level: 'view', until: 'app' }])
})

it('verlangt der Aufrufer inzwischen mehr, erteilt die alte Antwort nichts', () => {
  const { access, requests, seen } = setup()
  ask(access, codex(), 'see')
  ask(access, codex(), 'control')
  expect(seen.slice(1)).toEqual(['-1', '+2 client Name client /u control'])
  expect(requests.answer({ request: 1, answer: 'app' })).toBe('gone')
  expect(access.current()).toMatchObject([{ state: 'pending', level: 'control' }])
})

it.each([
  ['widerrufen', (access: AccessRegister) => access.endAllOf(client)],
  ['abgelehnt', (access: AccessRegister) => access.decline(client, U)],
  ['im Fenster erteilt', (access: AccessRegister) => access.grant(client, U, 'see')]
])('%s: Die Antwort läuft ins Leere und löst kein Ereignis aus', (_word, change) => {
  const { access, requests, seen } = setup()
  ask(access, codex())
  change(access)
  expect(seen.at(-1)).toBe('-1')
  const before = events.events.length
  expect(requests.answer({ request: 1, answer: 'app' })).toBe('gone')
  expect(requests.answer({ request: 1, answer: 'decline' })).toBe('gone')
  expect(events.events).toHaveLength(before)
})

it('gibt es den Client nicht mehr, heißt die Antwort nie „erteilt“ (REL-148)', () => {
  let known = true
  const access = register(() => known)
  const requests = createAccessRequests({ register: access, nameOf: () => 'Codex' })
  ask(access, codex())
  known = false
  expect(requests.answer({ request: 1, answer: 'app' })).toBe('gone')
  known = true
  expect(access.current().some(({ state }) => state === 'granted')).toBe(false)
})

it('dieselbe Anfrage noch einmal bekommt eine neue Kennung', () => {
  const { access, requests, seen } = setup()
  ask(access, codex())
  access.grant(client, U, 'view')
  access.preGrant(client, U, 'view')
  ask(access, codex())
  expect(seen.at(-1)).toBe('+2 client Name client /u see')
  expect(requests.answer({ request: 1, answer: 'app' })).toBe('gone')
  expect(requests.answer({ request: 2, answer: 'decline' })).toBe('declined')
})

it('ist inzwischen schon mehr erlaubt, ändert Erteilen nichts, und die Anfrage bleibt unter ihrer Kennung offen', () => {
  const { access, requests, seen } = setup()
  ask(access, codex())
  setPreGranted({ [U]: { 'client:codex-1': 'control' } })
  const before = events.events.length
  expect(requests.answer({ request: 1, answer: 'app' })).toBe('access-higher')
  expect(access.current()).toMatchObject([
    { state: 'granted', level: 'control', until: 'app' },
    { state: 'pending', level: 'see' }
  ])
  expect(events.events).toHaveLength(before)
  expect(requests.answer({ request: 1, answer: 'decline' })).toBe('declined')
  expect(seen).toHaveLength(1)
})

it('nach dem Abbau meldet es nichts mehr', () => {
  const { access, requests, seen } = setup()
  requests.dispose()
  ask(access, codex())
  expect(seen).toEqual([])
})
