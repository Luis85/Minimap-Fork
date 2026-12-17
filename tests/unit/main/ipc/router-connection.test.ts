/**
 * Der Router gibt die Verbindung weiter (architecture/112, ADR 0024): Jeder
 * Handler bekommt den Absender als `Connection`. Eine Route, die ein Fenster
 * braucht, nimmt `WindowConnection` und lässt sich nur an einem Router für
 * Fenster anmelden; sonst scheitert schon der Übersetzer.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { none, request } from '@src/shared/contract/define'
import type { Router } from '@src/main/ipc/router'
import type { Connection, WindowConnection } from '@src/main/ports/connection'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

const kind = request('test.kind', { in: none, out: v.string() })
const focus = request('test.focus', { in: none, out: v.number() })

/** Was jede Verbindung kann. */
const kindOf = (_input: undefined, sender: Connection): string => sender.kind
/** Was nur ein Fenster kann, etwa den Fokus holen. */
const pageOf = (_input: undefined, sender: WindowConnection): number => sender.pageId

describe('Router gibt die Verbindung weiter', () => {
  it('reicht dem Handler den Absender, auch eine Verbindung ohne Fenster', async () => {
    const harness = routeHarness<Connection>((router) => router.area({ kind }, { kind: kindOf }))

    expect(await harness.call(kind, undefined, fakeConnection('erweiterungen-1', 'extension-host'))).toBe(
      'extension-host'
    )
    expect(await harness.call(kind, undefined, fakePage(3))).toBe('window')
  })

  it('meldet eine Route, die ein Fenster braucht, nur an einem Router für Fenster an', async () => {
    const forAny = (router: Router<{ sender: Connection }>): void => {
      // @ts-expect-error Ein Router für jede Verbindung gibt dem Handler keine WindowConnection.
      router.area({ focus }, { focus: pageOf })
      // @ts-expect-error Ebenso einzeln.
      router.handle(focus, pageOf)
    }
    const harness = routeHarness<WindowConnection>((router) => router.area({ focus }, { focus: pageOf }))

    expect(forAny).toBeTypeOf('function')
    expect(await harness.call(focus, undefined, fakePage(7))).toBe(7)
  })
})
