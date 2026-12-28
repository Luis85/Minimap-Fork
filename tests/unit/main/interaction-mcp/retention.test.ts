/** Die Wahl der Aufbewahrung (remote-control/256): Rückfrage, Speichern, Dateien und Buch. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPageRetention, pageKeeping } from '@src/main/interaction-mcp'
import type { InteractionId } from '@src/shared/interactions/ids'
import type { PageRetention } from '@src/shared/interactions/retention'

const HOUR = 60 * 60_000
beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function setup({ count = 0, wasRead = true, saves = true } = {}) {
  let value: PageRetention = 'session'
  const setting = {
    get: () => value,
    set: vi.fn((next: PageRetention) => void (value = next)),
    wasRead: () => wasRead,
    isSaved: () => saves
  }
  const controller = { tidy: vi.fn(() => undefined), countOutlived: vi.fn(() => count), reload: vi.fn() }
  const packages = { forget: vi.fn(async () => {}) }
  const log = { error: vi.fn(), info: vi.fn() }
  const keeping = pageKeeping(setting, () => true)
  const retention = createPageRetention({ controller, setting, keeping, packages, log })
  return { retention, keeping: keeping.keeping, setting, controller, packages, log, value: () => value }
}

it('fragt mit der Anzahl, bevor eine kürzere Frist etwas löscht; ohne Bestätigung bleibt alles', () => {
  const { retention, controller, value } = setup({ count: 3 })
  expect(retention.choose('30-days')).toEqual({ reason: 'confirm', count: 3 })
  // Inzwischen sind es mehr als die bestätigten.
  expect(retention.choose('30-days', 2)).toEqual({ reason: 'confirm', count: 3 })
  expect(value()).toBe('session')
  expect(controller.tidy).not.toHaveBeenCalled()
  expect(retention.choose('30-days', 3)).toEqual({ value: '30-days' })
  expect(controller.tidy).toHaveBeenCalledOnce()
})

it('ohne Verlust gilt die Wahl sofort', () => {
  const { retention, value } = setup()
  expect(retention.choose('1-year')).toEqual({ value: '1-year' })
  expect(value()).toBe('1-year')
})

it('lässt sie sich nicht speichern, bleibt die alte Frist, und nichts wird gelöscht', () => {
  const { retention, controller, value } = setup({ saves: false })
  expect(retention.choose('30-days')).toEqual({ reason: 'unsaved' })
  expect(value()).toBe('session')
  expect(controller.tidy).not.toHaveBeenCalled()
})

it('ohne lesbaren Wert gilt keine Frist, bis jemand neu wählt', () => {
  const { retention, keeping } = setup({ wasRead: false })
  expect(keeping.retention()).toBeUndefined()
  expect(retention.current()).toBeUndefined()
  retention.choose('90-days')
  expect(keeping.retention()).toBe('90-days')
})

it('löscht mit einer Seite ihre Dateien und liest das Buch danach neu', async () => {
  const { keeping, packages, controller, log } = setup()
  packages.forget.mockRejectedValueOnce(new Error('gesperrt'))
  keeping.removed?.(['i1', 'i2'] as InteractionId[])
  expect(controller.reload).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(0)
  expect(packages.forget.mock.calls).toEqual([['i1'], ['i2']])
  expect(controller.reload).toHaveBeenCalledOnce()
  expect(log.error).toHaveBeenCalledOnce()
  // Das Protokoll nennt nur die Anzahl.
  expect(log.info).toHaveBeenCalledWith('interactions.outlived', { count: 2 })
})

it('räumt nach dem Start und danach alle sechs Stunden auf, bis die Erweiterung endet', () => {
  const { retention, controller } = setup()
  vi.advanceTimersByTime(60_000)
  expect(controller.tidy).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(12 * HOUR)
  expect(controller.tidy).toHaveBeenCalledTimes(3)
  retention.dispose()
  vi.advanceTimersByTime(24 * HOUR)
  expect(controller.tidy).toHaveBeenCalledTimes(3)
})
