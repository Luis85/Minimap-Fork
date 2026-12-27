/** Das stille Update beim Entwickeln (remote-control/121): warten auf Ruhe, beenden, Projekte wieder öffnen. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { followQuietUpdate, UPDATE_LOOK_MS } from '@src/main/app/quiet-update'
import type { Busy } from '@src/main/quit'
import { absolutePath } from '@src/shared/brands'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const a = absolutePath('/a')
const b = absolutePath('/b')

async function follow({ stored = [] as (typeof a)[], waiting = false } = {}) {
  const state = {
    waiting,
    busy: undefined as Busy | undefined,
    open: [] as (typeof a)[],
    quitting: false,
    sharing: false
  }
  const start = { pageId: 1 }
  const parts = {
    request: { waiting: () => state.waiting, accept: vi.fn(), phoneExpected: vi.fn() },
    projects: { read: () => stored, save: vi.fn() },
    registry: {
      environmentPages: () => state.open.map((path) => ({ environment: { path }, page: {} })),
      startPage: () => (state.open.length ? null : start)
    },
    opened: vi.fn(),
    sharing: () => state.sharing,
    busy: vi.fn(async () => state.busy),
    quitting: {
      isQuitting: () => state.quitting,
      quitWhen: vi.fn(async (calm: () => Promise<boolean>) => void (state.quitting = await calm()))
    },
    open: vi.fn(async (path: typeof a, _origin: unknown) => void state.open.push(path)),
    log: { info: vi.fn(), error: vi.fn() }
  }
  const following = followQuietUpdate(parts as never)
  await vi.advanceTimersByTimeAsync(0)
  const look = (times = 1) => vi.advanceTimersByTimeAsync(UPDATE_LOOK_MS * times)
  return { ...parts, state, start, look, following }
}

it('beendet die App beim zweiten ruhigen Nachsehen und sagt es dem Dienst', async () => {
  const { state, look, request } = await follow({ waiting: true })
  await look()
  expect(state.quitting).toBe(false)
  await look()
  expect(state.quitting).toBe(true)
  expect(request.accept).toHaveBeenCalledOnce()
})

it('wartet ohne Ruhe, nennt jeden Grund einmal und beginnt danach von vorn', async () => {
  const { state, look, request, log } = await follow({ waiting: true })
  await look()
  state.busy = 'chat'
  await look(3)
  expect(state.quitting).toBe(false)
  expect(log.info.mock.calls).toEqual([['app.update.waits', { reason: 'chat' }]])
  state.busy = undefined
  await look()
  expect(request.accept).not.toHaveBeenCalled()
  await look()
  expect(state.quitting).toBe(true)
})

it('sieht ohne vorgemerktes Update nicht nach', async () => {
  const { look, busy, quitting } = await follow()
  await look(3)
  expect(busy).not.toHaveBeenCalled()
  expect(quitting.quitWhen).not.toHaveBeenCalled()
})

it('öffnet die vorher offenen Projekte, das erste an der Stelle der Startseite', async () => {
  const { open, opened, start } = await follow({ stored: [a, b] })
  expect(open.mock.calls).toEqual([
    [a, start],
    [b, null]
  ])
  expect(opened).toHaveBeenCalledOnce()
})

it('merkt sich die offenen Projekte, aber nicht, dass sie beim Beenden zugehen', async () => {
  const { state, look, projects } = await follow()
  state.open = [a, b]
  await look(2)
  expect(projects.save.mock.calls).toEqual([[[a, b]]])
  state.quitting = true
  state.open = []
  await look()
  expect(projects.save).toHaveBeenCalledOnce()
})

it('endet mit der App', async () => {
  const { state, look, following, busy } = await follow()
  following.dispose()
  state.waiting = true
  await look(3)
  expect(busy).not.toHaveBeenCalled()
})

it('sagt dem Dienst, ob das Handy nach dem Start antworten muss, aber nicht, dass die Freigabe beim Beenden endet', async () => {
  const { state, look, request } = await follow()
  state.sharing = true
  await look(2)
  state.quitting = true
  state.sharing = false
  await look()
  expect(request.phoneExpected.mock.calls).toEqual([[true]])
})
