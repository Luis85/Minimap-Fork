import { beforeAll, describe, expect, it } from 'vitest'
import { contractEntries } from '@src/shared/contract'
import { app } from '@src/shared/contract/app'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { routeHarness } from '@tests/support/route-harness'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { routeAll, type RouteDependencies } from '@src/main/ipc/routes/all'

const handled = contractEntries
  .filter((entry) => entry.kind === 'request' || entry.kind === 'message')
  .map((entry) => entry.channel)

describe('Jeder Eintrag des Vertrags hat genau einen Handler (A9)', () => {
  let registered: ReadonlyMap<string, number>

  beforeAll(() => {
    // Abhängigkeiten sind Fakes: Die Routen halten sie nur, bis eine Anfrage kommt.
    const route = routeHarness<Page>((router) =>
      routeAll(router, {
        platform: { id: 'linux' },
        cli: {},
        data: {},
        sessionIdOf: () => undefined,
        pty: {},
        preview: { studio: {} },
        // Die Inbox baut ihre Dienste beim Start (erweiterungen/08): ihr Journal antwortet nicht.
        ports: { inboxJournal: () => async () => ({ reason: 'unavailable' }) },
        agentProvider: {},
        policy: {},
        log: { error: () => {}, warn: () => {}, info: () => {} },
        sessions: {},
        windows: {},
        files: {},
        scopes: createConnectionScopes(() => {}),
        system: {},
        appFiles: { file: (name: string) => `/profil/${name}` },
        claudeReady: {},
        opener: {},
        // Der Schalter der Liste (erweiterungen/07): keine Erweiterung aus.
        settings: { get: () => [], onSet: () => () => {} }
      } as unknown as RouteDependencies).dispose()
    )
    registered = route.registered
  })

  it('jede Anfrage und jede Nachricht ist genau einmal angemeldet, auch app.answerLeave', () => {
    expect(handled.length).toBeGreaterThan(50)
    expect(handled).toContain('app.answer-leave')
    const wrong = handled
      .filter((channel) => registered.get(channel) !== 1)
      .map((channel) => `${channel}: ${registered.get(channel) ?? 0}x`)
    expect(wrong).toEqual([])
  })

  it('nichts ist angemeldet, was der Vertrag nicht kennt; Ereignisse haben keinen Handler, auch leaveRequested', () => {
    expect(app.leaveRequested.kind).toBe('event')
    expect(handled).not.toContain(app.leaveRequested.channel)
    expect([...registered.keys()].filter((channel) => !handled.includes(channel))).toEqual([])
  })
})
