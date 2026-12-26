/**
 * Was das Register dem Journal der Erteilungen sagt, wenn der Zeitgeber zu spät kommt (agenten-zugriff/45): Eine Stufe, deren
 * Frist um ist, endete mit ihr, nicht durch das, was danach geschah.
 */
import { beforeEach, expect, it, vi } from 'vitest'
import { createAccessRegister } from '@src/main/agent-api'
import type { GrantFact } from '@src/shared/agent-api/grant-journal'
import type { AccessHolder } from '@src/shared/agent-api/caller'
import { recordingEvents } from '@tests/fakes/event-sink'
import { clientId, codex, U } from '@tests/support/agent-api-example'

const holder: AccessHolder = { kind: 'client', clientId }
const QUARTER = 15 * 60_000
let now = 0
let facts: GrantFact[] = []
beforeEach(() => {
  now = 1_000
  facts = []
})

/** Ein Register, dessen Zeitgeber nie feuert. */
const register = (more: Partial<Parameters<typeof createAccessRegister>[0]> = {}) =>
  createAccessRegister({
    now: () => now,
    timer: () => ({ dispose: vi.fn() }),
    events: recordingEvents('test', () => now),
    platform: 'posix',
    preGranted: () => ({}),
    journal: {
      give: (fact) => {
        facts.push(fact)
        return { ok: true }
      },
      take: (...ended) => void facts.push(...ended)
    },
    ...more
  })

it('neu erteilt nach der Frist: erst das Ende durch die Frist, dann eine neue Erteilung, keine Hebung', () => {
  const access = register()
  access.grant(holder, U, 'see', '15m', 'window-card')
  now += QUARTER + 1
  access.grant(holder, U, 'control', '1h', 'cli-grant')
  expect(facts.slice(1)).toMatchObject([
    { kind: 'ended', level: 'see', term: '15m', way: 'expired' },
    { kind: 'granted', level: 'control', term: '1h', way: 'cli-grant' }
  ])
})

it('endet der Kern nach der Frist, endete die Stufe durch sie; eine, die noch läuft, mit dem Kern', () => {
  for (const [later, way] of [
    [QUARTER + 1, 'expired'],
    [1, 'core-ended']
  ] as const) {
    const access = register()
    access.grant(holder, U, 'see', '15m', 'window-card')
    now += later
    access.dispose()
    expect(facts.at(-1)).toMatchObject({ kind: 'ended', way })
  }
})

it('gilt die vorab erteilte Stufe doch nicht, hört das Fenster zuletzt, dass die Karte wieder da ist', () => {
  const access: ReturnType<typeof createAccessRegister> = register({
    // Wie die Einstellung: Sie meldet die Änderung schon beim Schreiben, und dann scheitert das Speichern.
    writePreGrant: (): { reason: 'not-saved' } => {
      access.preGrantsChanged()
      return { reason: 'not-saved' }
    }
  })
  access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })
  const seen: number[] = []
  access.onChange(() => seen.push(access.overview(U).requests.length))
  expect(access.preGrant(holder, U, 'see', 'settings')).toEqual({ reason: 'not-saved' })
  expect(seen).toEqual([0, 1])
})
