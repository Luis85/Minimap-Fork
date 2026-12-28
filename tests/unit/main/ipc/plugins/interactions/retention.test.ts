/** Aufbewahrung der Berichte und Seiten (remote-control/256) vom Fenster bis in den Speicher der Fragen. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import short from '@fixtures/agent-driven-interactions/quick/report.json'
import { interactionAccess } from '@src/shared/contract/interaction-access'
import { interactions } from '@src/shared/contract/interactions'
import { fakePage } from '@tests/fakes/connection'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { fakePackageDrafts } from '@tests/fakes/package-drafts'
import { connectedRun, question, setUp } from './main-part.testutil'

const PAGE = {
  'index.html': '<meta name="viewport" content="width=device-width"><script>minimap.select(\'q\', [\'a\'])</script>'
}
const DAY = 24 * 60 * 60_000
const START = Date.UTC(2026, 11, 28)
beforeEach(() => void vi.useFakeTimers({ now: START }))
afterEach(() => void vi.useRealTimers())

async function withPages() {
  const forget = vi.fn(async () => {})
  const given = setUp({
    core: { nativeSessions: { exists: () => true } },
    extra: {
      interactionPackages: () => ({ ...fakeInteractionPackages(), ...fakePackageDrafts({ fragen: PAGE }), forget })
    }
  })
  const { call } = connectedRun(given)
  const report = await call('interactions.create', { ...short.short })
  if (!('ok' in report)) throw new Error(JSON.stringify(report))
  const page = fakePage(1)
  const ids = async () =>
    (await given.route.call(interactions.items, undefined, page)).map((item) => item.interactionId)
  const keep = (input: { retention: '30-days' | 'session'; confirmed?: number }) =>
    given.route.call(interactionAccess.keep, input, page)
  return { ...given, call, forget, ids, keep, id: report.value['interactionId'] as string }
}

it('löscht erst nach der Bestätigung, samt Dateien und Eintrag', async () => {
  const { settings, keep, ids, id, forget } = await withPages()
  vi.setSystemTime(START + 31 * DAY)
  expect(await keep({ retention: '30-days' })).toEqual({ reason: 'confirm', count: 1 })
  expect(settings.get('interactionsRetention')).toBe('session')
  expect(await ids()).toEqual([id])
  expect(await keep({ retention: '30-days', confirmed: 1 })).toEqual({ value: '30-days' })
  await vi.advanceTimersByTimeAsync(0)
  expect(settings.get('interactionsRetention')).toBe('30-days')
  expect(await ids()).toEqual([])
  expect(forget).toHaveBeenCalledExactlyOnceWith(id)
})

it('eine offene Frage bleibt, auch weit nach der Frist', async () => {
  const { call, keep, ids, id } = await withPages()
  const asked = await call('interactions.create', { ...question, requestKey: 'frage' })
  vi.setSystemTime(START + 400 * DAY)
  expect(await keep({ retention: '30-days', confirmed: 1 })).toEqual({ value: '30-days' })
  await vi.advanceTimersByTimeAsync(0)
  const left = await ids()
  expect(left).not.toContain(id)
  expect(left).toEqual([asked && 'ok' in asked && asked.value['interactionId']])
})
