/** Läufe, Auslöser und Stapel als Stand mit Änderungen (workflow-board/88): was darin steht und wann er sich meldet. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RunsChange } from '@src/main/ports/workflow-runs'
import { createRunFeeds } from '@src/main/workflow/runs/feeds'
import { absolutePath } from '@src/shared/brands'
import type { MonitoredRun } from '@src/shared/contract/workflow-runs'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const [here, there] = [absolutePath('/arbeit/eins'), absolutePath('/arbeit/zwei')]
const run = (runId: string, at = 1) => ({ run: { runId, at }, usage: [] }) as unknown as MonitoredRun

function setup() {
  const listeners = new Set<(change: RunsChange) => void>()
  const ticks = new Set<() => void>()
  const state = {
    listed: { items: [run('b'), run('a')] } as Awaited<ReturnType<Parameters<typeof createRunFeeds>[0]['list']>>,
    halted: false
  }
  const listen = <T>(set: Set<T>, one: T) => {
    set.add(one)
    return { dispose: () => void set.delete(one) }
  }
  const list = vi.fn(async () => state.listed)
  const overview = vi.fn(() => ({
    lane: { environment: there, key: 'org/demo#2', pull: 2 },
    works: [
      { environment: there, key: 'org/demo#2', pull: 2, state: 'running', fastlane: true, at: 1 } as const,
      {
        ...{ environment: here, key: 'org/demo#1', pull: 1, fastlane: false, at: 2 },
        state: state.halted ? ('halted' as const) : ('running' as const)
      }
    ],
    haltedTickets: [
      { environment: there, ticket: '.scratch/b/issues/02-b.md' },
      { environment: here, ticket: '.scratch/a/issues/01-a.md' }
    ]
  }))
  const feeds = createRunFeeds({
    environment: here,
    registry: { environmentPages: () => [] },
    list,
    triggers: async () => ({ reason: 'unavailable' }),
    watch: (changed) => listen(listeners, changed),
    overview,
    log: { error: vi.fn() },
    onTick: (tell) => listen(ticks, tell)
  })
  return {
    ...{ feeds, state, list, overview, listeners, ticks },
    announce: (part: RunsChange['part']) => listeners.forEach((one) => one({ part, revision: 1 })),
    tick: () => ticks.forEach((one) => one())
  }
}

it('liest nach einer Revision der Läufe neu und nennt nur, was sich änderte; danach hört niemand mehr', async () => {
  const { feeds, state, list, listeners, announce } = setup()
  const feed = feeds.runs()
  const seen: unknown[] = []
  const listening = feed.subscribe(({ value }) => seen.push(value))
  expect((await feed.snapshot()).value).toEqual({ runs: [run('b'), run('a')], background: [] })
  announce('triggers')
  await vi.advanceTimersByTimeAsync(2_000)
  expect(list).toHaveBeenCalledOnce()
  state.listed = { items: [run('b', 2), run('a')], background: [{ path: 'x', hash: 'h', index: 0, state: 'pending' }] }
  announce('runs')
  await vi.advanceTimersByTimeAsync(2_000)
  state.listed = { reason: 'corrupt' }
  announce('runs')
  await vi.advanceTimersByTimeAsync(2_000)
  expect(seen).toEqual([
    { runs: { changed: [run('b', 2)] }, background: [{ path: 'x', hash: 'h', index: 0, state: 'pending' }] },
    { runs: { changed: [], order: [] }, background: [], problem: 'corrupt' }
  ])
  listening.dispose()
  expect(listeners.size).toBe(0)
})

it('mit einer Kennung nur dieser Lauf, ohne die Prüfläufe im Hintergrund', async () => {
  const { feeds, state } = setup()
  state.listed = { items: [run('b'), run('a')], background: [{ path: 'x', hash: 'h', index: 0, state: 'pending' }] }
  const feed = feeds.runs('a')
  feed.subscribe(() => {})
  expect((await feed.snapshot()).value).toEqual({ runs: [run('a')], background: [] })
})

it('nicht lesbare Auslöser sagen warum, statt still leer zu sein', async () => {
  const feed = setup().feeds.triggers()
  feed.subscribe(() => {})
  expect((await feed.snapshot()).value).toEqual({ actor: null, entries: [], problem: 'unavailable' })
})

it('der Besitzer sieht den Stapel aller Ordner, jeder andere nur, was in seinem liegt', async () => {
  const { feeds } = setup()
  const all = feeds.stack(true)
  all.subscribe(() => {})
  expect((await all.snapshot()).value).toMatchObject({
    lane: { key: 'org/demo#2', folder: 'zwei', own: false },
    works: [
      { key: 'org/demo#2', folder: 'zwei', own: false },
      { key: 'org/demo#1', folder: 'eins', own: true }
    ],
    haltedTickets: ['.scratch/a/issues/01-a.md']
  })
  const own = feeds.stack(false)
  own.subscribe(() => {})
  const { value } = await own.snapshot()
  expect(value).toEqual({
    works: [{ key: 'org/demo#1', pull: 1, state: 'running', fastlane: false, at: 2, folder: 'eins', own: true }],
    haltedTickets: ['.scratch/a/issues/01-a.md']
  })
  expect(JSON.stringify(value)).not.toContain('zwei')
})

it('meldet den Stapel nur, wenn er sich geändert hat, und liest ihn nur, solange jemand folgt', async () => {
  const { feeds, state, overview, tick, ticks } = setup()
  tick()
  expect(overview).not.toHaveBeenCalled()
  const feed = feeds.stack(true)
  const heard = vi.fn()
  const listening = feed.subscribe(heard)
  await feed.snapshot()
  for (let at = 0; at < 2; at++) {
    tick()
    await vi.advanceTimersByTimeAsync(2_000)
  }
  expect(heard).not.toHaveBeenCalled()
  state.halted = true
  tick()
  await vi.advanceTimersByTimeAsync(2_000)
  expect(heard).toHaveBeenCalledOnce()
  listening.dispose()
  expect(ticks.size).toBe(0)
})
