/** Löscht der Nutzer einen Chat, enden seine offenen Fragen sofort; ein fertiger Bericht bleibt höchstens 30 Tage (remote-control/382). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import short from '@fixtures/agent-driven-interactions/quick/report.json'
import { interactions } from '@src/shared/contract/interactions'
import { fakePage } from '@tests/fakes/connection'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { fakePackageDrafts } from '@tests/fakes/package-drafts'
import { connectedRun, idOf, question, SESSION, setUp } from './main-part.testutil'

const PAGE = {
  'index.html': '<meta name="viewport" content="width=device-width"><script>minimap.select(\'q\', [\'a\'])</script>'
}
beforeEach(() => void vi.useFakeTimers({ now: Date.UTC(2026, 11, 28) }))
afterEach(() => void vi.useRealTimers())

it('schließt die offene Frage, ohne auf den nächsten Start zu warten, und lässt den Bericht stehen', async () => {
  const gone = new Set<string>()
  const listeners = new Set<() => void>()
  const forget = vi.fn(async () => {})
  const given = setUp({
    core: {
      nativeSessions: {
        holds: (id: string) => !gone.has(id),
        isDeleted: (id: string) => gone.has(id),
        onDeleted: (listener: () => void) => (listeners.add(listener), { dispose: () => listeners.delete(listener) })
      }
    },
    extra: {
      interactionPackages: () => ({ ...fakeInteractionPackages(), ...fakePackageDrafts({ fragen: PAGE }), forget })
    }
  })
  const { call } = connectedRun(given)
  const report = idOf(await call('interactions.create', { ...short.short }))
  const asked = idOf(await call('interactions.create', { ...question, requestKey: 'frage' }))
  const shown = async () =>
    (await given.route.call(interactions.items, undefined, fakePage(1))).map((item) => item.interactionId)
  expect((await shown()).toSorted()).toEqual([report, asked].toSorted())

  gone.add(SESSION)
  for (const listener of listeners) listener()
  await vi.advanceTimersByTimeAsync(0)
  expect(await shown()).toEqual([report])
  expect(forget).toHaveBeenCalledExactlyOnceWith(asked)
})
