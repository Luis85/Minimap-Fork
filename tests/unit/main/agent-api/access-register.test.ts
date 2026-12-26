import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import type { AccessRegister } from '@src/main/agent-api'
import type { HeldCaller } from '@src/shared/agent-api/caller'
import { absolutePath, sessionIdSchema } from '@src/shared/brands'
import {
  advance,
  agent,
  agentId,
  ask,
  client,
  clientId,
  codex,
  events,
  MINUTE,
  ownAgent,
  register,
  setOnWritten,
  setPreGranted,
  skip,
  timers,
  U,
  V
} from './access-register.testutil'

describe('Register der Zugriffe (agenten-zugriff/07)', () => {
  it('eigener Agent hat Ansicht ohne Erteilung und ohne Anfrage', () => {
    const access = register()
    expect(ask(access, ownAgent(), 'view')).toEqual({ ok: true, level: 'view' })
    expect(events.names()).toEqual([])
  })

  it('über der Stufe: sofort access-pending, eine offene Anfrage, die zweite zählt nicht doppelt', () => {
    const access = register()
    expect(ask(access, codex())).toEqual({ reason: 'access-pending', askable: false })
    expect(ask(access, codex())).toEqual({ reason: 'access-pending', askable: false })
    expect(ask(access, codex(), 'view')).toEqual({ reason: 'access-pending', askable: false })
    expect(access.current()).toEqual([{ state: 'pending', holder: client, environment: U, level: 'see' }])
    expect(events.events.map(({ name, payload }) => [name, payload])).toEqual([
      ['access.requested', { environment: U, holder: { kind: 'client', clientId }, level: 'see' }]
    ])
  })

  it('eine Anfrage für eine höhere Stufe hebt die offene an', () => {
    const access = register()
    ask(access, codex(), 'view')
    ask(access, codex(), 'control')
    expect(access.current()).toEqual([{ state: 'pending', holder: client, environment: U, level: 'control' }])
    expect(events.names()).toEqual(['access.requested', 'access.requested'])
  })

  it('kein Eintrag für ein Fenster einer anderen Umgebung und bei „Seite mitsenden“ aus', () => {
    const access = register()
    expect(access.check({ caller: codex(V), required: 'see', environment: U, pageIncluded: true })).toEqual({
      reason: 'outside-scope',
      askable: false
    })
    expect(access.check({ caller: ownAgent(), required: 'view', environment: U, pageIncluded: false })).toEqual({
      reason: 'no-access',
      askable: false
    })
    expect(access.current()).toEqual([])
  })

  it('erteilt für 15 Minuten (Vorgabe): erledigt die Anfrage, gilt bis zur Frist, dann access-expired und neue Anfrage', () => {
    const access = register()
    ask(access, codex())
    access.grant(client, U, 'see')
    expect(access.current()).toEqual([
      { state: 'granted', holder: client, environment: U, level: 'see', until: 1_000 + 15 * MINUTE }
    ])
    expect(ask(access, codex())).toEqual({ ok: true, level: 'see' })
    advance(15 * MINUTE - 1)
    expect(ask(access, codex())).toEqual({ ok: true, level: 'see' })
    // Der Zeitgeber steht eine Millisekunde nach der Frist: Ein früher setTimeout beendet so nichts zu früh.
    advance(2)
    expect(events.names()).toEqual(['access.requested', 'access.granted', 'access.ended'])
    expect(events.events[2]!.payload).toEqual({
      environment: U,
      holder: { kind: 'client', clientId },
      level: 'see',
      ending: 'expired'
    })
    expect(ask(access, codex())).toEqual({ reason: 'access-expired', askable: true })
    expect(ask(access, codex())).toEqual({ reason: 'access-pending', askable: false })
    expect(events.names().at(-1)).toBe('access.requested')
  })

  it('peek entscheidet wie check, legt aber nie eine Anfrage an und meldet nichts (agenten-zugriff/38)', () => {
    const access = register()
    const question = { required: 'see', environment: U, pageIncluded: true } as const
    const peek = (caller = codex()) => access.peek({ caller, ...question })
    expect(peek()).toEqual({ reason: 'no-access', askable: true })
    access.grant(client, U, 'see', '1h')
    const names = events.names()
    const heard: string[] = []
    access.onChange(() => void heard.push('changed'))
    expect(peek()).toEqual({ ok: true, level: 'see' })
    // Die Frist ist um, der Zeitgeber kam noch nicht: Auch das sieht `peek` selbst und beendet nichts.
    skip(60 * MINUTE)
    expect(peek()).toEqual({ reason: 'access-expired', askable: true })
    expect(events.names()).toEqual(names)
    expect(heard).toEqual([])
    advance(1)
    expect(peek()).toEqual({ reason: 'access-expired', askable: true })
    expect(access.current()).toEqual([])
  })

  it('peek nennt das Ende auch dann, wenn schon wieder eine Anfrage offen ist', () => {
    const access = register()
    access.grant(client, U, 'view', '15m')
    ask(access, codex())
    advance(15 * MINUTE + 1)
    expect(access.check({ caller: codex(), required: 'view', environment: U, pageIncluded: true })).toMatchObject({
      reason: 'access-pending'
    })
    expect(access.peek({ caller: codex(), required: 'view', environment: U, pageIncluded: true })).toMatchObject({
      reason: 'access-expired'
    })
  })

  /** Der erste Grund, den ein laufender Strom mit der Stufe `required` hört, wenn die Einstellung gleich weitersagt. */
  function streamEnd(access: AccessRegister, required: 'see' | 'control') {
    const heard: string[] = []
    setOnWritten(() => {
      setPreGranted({})
      access.preGrantsChanged()
    })
    access.onChange(() => {
      const verdict = access.peek({ caller: codex(), required, environment: U, pageIncluded: true })
      if ('reason' in verdict) heard.push(verdict.reason)
    })
    return () => heard[0]
  }

  it.each([
    ['Beenden', (access: AccessRegister) => access.revoke(client, U)],
    ['Alle beenden', (access: AccessRegister) => access.revokeAllIn(U)],
    ['Token widerrufen', (access: AccessRegister) => access.endAllOf(client)]
  ])('%s: ein Strom mit vorab erteiltem Zugriff hört access-revoked, nie no-access (STROM-3)', (_name, stop) => {
    setPreGranted({ '/u': { 'client:codex-1': 'control' } })
    const alone = register()
    const aloneEnd = streamEnd(alone, 'control')
    stop(alone)
    expect(aloneEnd()).toBe('access-revoked')
    // Dazu ein erteilter Zugriff mit niedrigerer Stufe: Das Ende der höheren zählt.
    setPreGranted({ '/u': { 'client:codex-1': 'control' } })
    const both = register()
    both.grant(client, U, 'see')
    const bothEnd = streamEnd(both, 'control')
    stop(both)
    expect(bothEnd()).toBe('access-revoked')
    expect(events.names().filter((name) => name === 'access.ended')).toHaveLength(3)
  })

  it('eine Herabstufung beendet einen Strom über der neuen Stufe mit no-access, einen darunter nicht (STROM-3)', () => {
    const access = register()
    access.grant(client, U, 'control')
    const above = streamEnd(access, 'control')
    const below = streamEnd(access, 'see')
    access.grant(client, U, 'see')
    expect(above()).toBe('no-access')
    expect(below()).toBeUndefined()
  })

  it('kommt der Zeitgeber zu spät, beendet der nächste Aufruf den Zugriff selbst, und nur einmal', () => {
    const access = register()
    access.grant(client, U, 'see', '1h')
    skip(60 * MINUTE)
    expect(ask(access, codex())).toEqual({ reason: 'access-expired', askable: true })
    advance(0)
    expect(events.names().filter((name) => name === 'access.ended')).toHaveLength(1)
  })

  it('bis zum Ende der App: kein Zeitgeber, gilt auch nach Tagen', () => {
    const access = register()
    access.grant(client, U, 'control', 'app')
    expect(timers).toEqual([])
    advance(72 * 60 * MINUTE)
    expect(ask(access, codex())).toEqual({ ok: true, level: 'control' })
    expect(events.events[0]!.payload).toMatchObject({ duration: 'app', level: 'control' })
  })

  it('Widerruf sofort: access-revoked, keine Anfrage von selbst, bis der Nutzer neu erteilt', () => {
    const access = register()
    access.grant(client, U, 'see', '1h')
    access.revoke(client, U)
    expect(timers[0]!.disposed).toBe(true)
    expect(ask(access, codex())).toEqual({ reason: 'access-revoked', askable: false })
    expect(access.current()).toEqual([])
    expect(events.names()).toEqual(['access.granted', 'access.ended'])
    expect(events.events[1]!.payload).toMatchObject({ ending: 'revoked' })
    access.grant(client, U, 'see')
    expect(ask(access, codex())).toEqual({ ok: true, level: 'see' })
  })

  it('ein Zugriff des Agenten gilt in jeder seiner Sessions und endet mit dem Widerruf in allen', () => {
    const access = register()
    access.grant(agent, U, 'see')
    const sessions = ['s-1', 's-2'].map((id): HeldCaller => ({
      kind: 'minimap-agent',
      agentId,
      environment: U,
      sessionId: v.parse(sessionIdSchema, id)
    }))
    for (const caller of sessions) expect(ask(access, caller)).toEqual({ ok: true, level: 'see' })
    access.revoke(agent, U)
    for (const caller of sessions) expect(ask(access, caller)).toEqual({ reason: 'access-revoked', askable: false })
    expect(ask(access, sessions[0]!, 'view')).toEqual({ ok: true, level: 'view' })
  })

  it('derselbe Ordner in anderer Schreibweise ist derselbe Eintrag: Widerruf trifft ihn', () => {
    setPreGranted({ '/v/': { 'client:codex-1': 'see' } })
    const access = register()
    access.grant(client, absolutePath('/u/'), 'see')
    access.revoke(client, U)
    access.revoke(client, V)
    expect(ask(access, codex())).toEqual({ reason: 'access-revoked', askable: false })
    expect(access.check({ caller: codex(V), required: 'see', environment: V, pageIncluded: true })).toEqual({
      reason: 'access-revoked',
      askable: false
    })
    expect(access.current()).toEqual([])
  })

  it('ein Ordner der Einstellung, der keiner ist, zählt nicht', () => {
    setPreGranted({ '': { 'client:codex-1': 'see' } })
    const access = register()
    expect(access.current()).toEqual([])
  })

  it('Zugriffe hängen an der Umgebung', () => {
    const access = register()
    access.grant(client, V, 'see')
    expect(ask(access, codex())).toEqual({ reason: 'access-pending', askable: false })
  })

  it('endAllOf beendet alles des Halters in jeder Umgebung, auch offene Anfragen, und nichts der anderen', () => {
    const access = register()
    access.grant(client, U, 'see')
    access.grant(client, V, 'view', 'app')
    access.grant(agent, U, 'see')
    access.check({ caller: codex(V), required: 'control', environment: V, pageIncluded: true })
    access.endAllOf(client)
    expect(access.current()).toEqual([
      { state: 'granted', holder: agent, environment: U, level: 'see', until: 1_000 + 15 * MINUTE }
    ])
    expect(events.names().filter((name) => name === 'access.ended')).toHaveLength(2)
  })

  describe('vorab erteilt (Einstellung agentApiAccess)', () => {
    it('gilt ohne Anfrage und ohne Frist; „Aus“ und fremde Halter zählen nicht', () => {
      setPreGranted({ '/u': { 'client:codex-1': 'see', 'agent:minimap': 'off', 'kein-halter': 'control' } })
      const access = register()
      expect(ask(access, codex())).toEqual({ ok: true, level: 'see' })
      expect(ask(access, ownAgent())).toEqual({ reason: 'access-pending', askable: false })
      advance(24 * 60 * MINUTE)
      expect(ask(access, codex())).toEqual({ ok: true, level: 'see' })
    })

    it('wird bei jedem Aufruf neu gelesen', () => {
      const access = register()
      setPreGranted({ '/u': { 'client:codex-1': 'control' } })
      expect(ask(access, codex(), 'control')).toEqual({ ok: true, level: 'control' })
      setPreGranted({})
      expect(ask(access, codex(), 'control')).toEqual({ reason: 'access-pending', askable: false })
    })

    it('ein Widerruf beendet sie bis zum Ende der App', () => {
      setPreGranted({ '/u': { 'client:codex-1': 'see' } })
      const access = register()
      access.revoke(client, U)
      expect(ask(access, codex())).toEqual({ reason: 'access-revoked', askable: false })
      expect(events.events.map(({ payload }) => payload)).toEqual([
        { environment: U, holder: { kind: 'client', clientId }, level: 'see', ending: 'revoked' }
      ])
      access.revoke(client, U)
      expect(events.names()).toHaveLength(1)
    })

    it('Widerruf von vorab „Ansicht“ und erteiltem „Sehen“: das Ende hält „Sehen“, Sehen fragt nicht neu an', () => {
      setPreGranted({ '/u': { 'client:codex-1': 'view' } })
      const access = register()
      access.grant(client, U, 'see')
      access.revoke(client, U)
      const before = events.names().length
      expect(ask(access, codex(), 'see')).toEqual({ reason: 'access-revoked', askable: false })
      expect(events.names()).toHaveLength(before)
      expect(access.overview(U).requests).toEqual([])
    })

    it('endAllOf beendet auch vorab erteilte', () => {
      setPreGranted({ '/v': { 'client:codex-1': 'view' } })
      const access = register()
      access.endAllOf(client)
      expect(access.check({ caller: codex(V), required: 'view', environment: V, pageIncluded: true })).toEqual({
        reason: 'access-revoked',
        askable: false
      })
    })
  })

  it('dispose hält die Zeitgeber an, ohne Ereignisse', () => {
    const access = register()
    access.grant(client, U, 'see')
    access.dispose()
    expect(timers[0]!.disposed).toBe(true)
    expect(events.names()).toEqual(['access.granted'])
  })

  it('antwortet sofort, ohne auf den Nutzer zu warten', () => {
    const access = register()
    const verdict = ask(access, codex())
    expect(verdict).not.toBeInstanceOf(Promise)
  })
})
