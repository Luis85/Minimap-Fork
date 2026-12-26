/** Das Register der Zugriffe für die Oberfläche (agenten-zugriff/17): Ablehnen, Übersicht, vorab erteilen, alle beenden. */
import * as fc from 'fast-check'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  advance,
  agent,
  ask,
  client,
  clientId,
  codex,
  events,
  MINUTE,
  register,
  setPreGranted,
  U,
  V,
  written
} from './access-register.testutil'

let changes = 0
beforeEach(() => void (changes = 0))

describe('Register der Zugriffe: Oberfläche (agenten-zugriff/17)', () => {
  it('Ablehnen beendet die Anfrage mit declined und fragt nicht von selbst neu an', () => {
    const access = register()
    ask(access, codex(), 'control')
    access.decline(client, U)
    expect(events.events.at(-1)?.payload).toEqual({
      environment: U,
      holder: { kind: 'client', clientId },
      level: 'control',
      ending: 'declined'
    })
    expect(ask(access, codex(), 'see')).toEqual({ reason: 'no-access', askable: false })
    expect(access.overview(U).requests).toEqual([])
    access.decline(client, U)
    expect(events.names().filter((name) => name === 'access.ended')).toHaveLength(1)
  })

  it('Ablehnen einer höheren Anfrage lässt den laufenden Zugriff stehen', () => {
    const access = register()
    access.grant(client, U, 'see')
    ask(access, codex(), 'control')
    access.decline(client, U)
    expect(ask(access, codex(), 'see')).toEqual({ ok: true, level: 'see' })
    expect(ask(access, codex(), 'control')).toEqual({ reason: 'no-access', askable: false })
  })

  it('weniger als erbeten erteilt: die Anfrage ist weg, der Rest gilt als abgelehnt', () => {
    const access = register()
    ask(access, codex(), 'control')
    access.grant(client, U, 'see')
    expect(access.overview(U).requests).toEqual([])
    expect(ask(access, codex(), 'see')).toEqual({ ok: true, level: 'see' })
    expect(ask(access, codex(), 'control')).toEqual({ reason: 'no-access', askable: false })
    expect(events.names()).toEqual(['access.requested', 'access.granted'])
  })

  it('overview nennt Zugriffe und Anfragen der Umgebung mit der Zeit der Anfrage', () => {
    setPreGranted({ '/u': { 'agent:minimap': 'control' } })
    const access = register()
    advance(500)
    ask(access, codex())
    access.grant(client, V, 'see')
    expect(access.overview(U)).toEqual({
      grants: [{ holder: agent, level: 'control', until: 'app', preGranted: true }],
      requests: [{ holder: client, level: 'see', since: 1_500 }]
    })
    expect(access.overview(V).grants).toEqual([
      { holder: client, level: 'see', until: 1_500 + 15 * MINUTE, preGranted: false }
    ])
  })

  it('overview nimmt je Halter die höhere Stufe aus Anfrage und Einstellung', () => {
    setPreGranted({ '/u': { 'client:codex-1': 'view' } })
    const access = register()
    access.grant(client, U, 'see')
    expect(access.overview(U).grants).toEqual([
      { holder: client, level: 'see', until: 1_000 + 15 * MINUTE, preGranted: false }
    ])
    setPreGranted({ '/u': { 'client:codex-1': 'control' } })
    expect(access.overview(U).grants).toEqual([{ holder: client, level: 'control', until: 'app', preGranted: true }])
  })

  it('ein Widerruf eines vorab erteilten Zugriffs nimmt ihn aus der Einstellung; neu vorab erteilt gilt er wieder', () => {
    setPreGranted({ '/u': { 'client:codex-1': 'see' } })
    const access = register()
    access.revoke(client, U)
    expect(written).toEqual([['/u', 'codex-1', undefined]])
    expect(ask(access, codex())).toEqual({ reason: 'access-revoked', askable: false })
    access.preGrant(client, U, 'see')
    expect(written.at(-1)).toEqual(['/u', 'codex-1', 'see'])
    expect(ask(access, codex())).toEqual({ ok: true, level: 'see' })
  })

  it('vorab auf „Aus“ gesetzt beendet den laufenden Zugriff des Halters in der Umgebung, nicht in anderen', () => {
    const access = register()
    access.grant(client, U, 'see')
    access.grant(client, V, 'see')
    access.preGrant(client, U, 'off')
    expect(ask(access, codex())).toEqual({ reason: 'access-revoked', askable: false })
    expect(access.overview(V).grants).toHaveLength(1)
    expect(written).toEqual([['/u', 'codex-1', 'off']])
  })

  it('vorab erteilt, was offen angefragt ist: die Anfrage geht', () => {
    const access = register()
    ask(access, codex(), 'see')
    access.preGrant(client, U, 'control')
    expect(access.overview(U).requests).toEqual([])
    // Die Einstellung hält jetzt, was `writePreGrant` schrieb.
    setPreGranted({ '/u': { 'client:codex-1': 'control' } })
    access.check({ caller: codex(), required: 'control', environment: U, pageIncluded: true })
    expect(access.overview(U).requests).toEqual([])
  })

  it('kennt Halter der Umgebung auch nach Ablehnen', () => {
    const access = register()
    ask(access, codex())
    access.decline(client, U)
    expect(access.holdersIn(U)).toEqual([client])
    expect(access.holdersIn(V)).toEqual([])
  })

  it('Alle beenden beendet jeden Zugriff der Umgebung und keinen der anderen', () => {
    setPreGranted({ '/u': { 'agent:minimap': 'see' } })
    const access = register()
    access.grant(client, U, 'control')
    access.grant(client, V, 'see')
    access.revokeAllIn(U)
    expect(access.overview(U).grants).toEqual([])
    expect(access.overview(V).grants).toHaveLength(1)
    expect(written).toEqual([['/u', 'minimap', undefined]])
  })

  it('Beenden und Alle beenden melden auch, wenn nur eine offene Anfrage wegfällt; Alle beenden nimmt die Anfragen', () => {
    const access = register()
    ask(access, codex())
    access.onChange(() => changes++)
    access.revoke(client, U)
    expect(changes).toBe(1)
    expect(access.overview(U).requests).toEqual([])
    const all = register()
    ask(all, codex())
    all.onChange(() => changes++)
    all.revokeAllIn(U)
    expect(changes).toBe(2)
    expect(all.overview(U).requests).toEqual([])
  })

  it('onChange hört Anfrage, Erteilen, Ablehnen, Ende nach Frist und vorab erteiltem Zugriff; abgemeldet nichts mehr', () => {
    const access = register()
    const stop = access.onChange(() => changes++)
    ask(access, codex())
    access.grant(client, U, 'see')
    advance(15 * MINUTE + 1)
    ask(access, codex(), 'control')
    access.decline(client, U)
    access.preGrant(agent, U, 'see')
    access.preGrantsChanged()
    expect(changes).toBe(7)
    stop.dispose()
    access.revoke(agent, U)
    expect(changes).toBe(7)
  })
})

describe('widerrufene Clients (REL-148)', () => {
  it('ein Aufruf, der beim Widerruf noch lief, legt keine Anfrage an', () => {
    let known = true
    const access = register(() => known)
    known = false
    expect(ask(access, codex(), 'control')).toEqual({ reason: 'access-revoked', askable: false })
    expect(access.overview(U)).toEqual({ grants: [], requests: [] })
    expect(events.names()).toEqual([])
  })

  it('nach jeder Folge von Schritten nennt die Übersicht nur, wer die Stufe wirklich hat', () => {
    const step = fc.constantFrom('ask', 'grant', 'preGrant', 'stored', 'revoke', 'token-revoked', 'token-created')
    const level = fc.constantFrom('view' as const, 'see' as const, 'control' as const)
    fc.assert(
      fc.property(fc.array(fc.tuple(step, level), { maxLength: 12 }), (steps) => {
        setPreGranted({})
        let known = true
        const access = register(() => known)
        for (const [what, wanted] of steps) {
          if (what === 'ask') ask(access, codex(), wanted)
          if (what === 'grant') access.grant(client, U, wanted)
          if (what === 'preGrant' && !('reason' in access.preGrant(client, U, wanted)))
            setPreGranted({ '/u': { 'client:codex-1': wanted } })
          if (what === 'stored') setPreGranted({ '/u': { 'client:codex-1': wanted } })
          if (what === 'revoke') access.revoke(client, U)
          if (what === 'token-created') known = true
          if (what === 'token-revoked') {
            known = false
            access.endAllOf(client)
          }
          const { grants, requests } = access.overview(U)
          if (!known) expect([grants, requests, access.holdersIn(U), access.current()]).toEqual([[], [], [], []])
          for (const grant of grants)
            expect(
              access.peek({ caller: codex(), required: grant.level, environment: U, pageIncluded: true })
            ).toMatchObject({ ok: true })
        }
      })
    )
  })
})
