/** Läufe, Auslöser und Stapel als Stand mit Änderungen (workflow-board/88): was darin steht und wann er sich meldet. */
import * as v from 'valibot'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { DataFolder } from '@src/main/ports/data-folder'
import type { RunsChange } from '@src/main/ports/workflow-runs'
import { createRunFeeds } from '@src/main/workflow/runs/feeds'
import { viewsSeenBy } from '@src/main/workflow/runs/library-seen'
import { absolutePath } from '@src/shared/brands'
import type { MonitoredRun } from '@src/shared/contract/workflow-runs'
import type { BackgroundStatus } from '@src/shared/workflow/repeat-check'
import { triggersViewSchema, type TriggersView } from '@src/shared/workflows/runs-view'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const [here, there] = [absolutePath('/arbeit/eins'), absolutePath('/arbeit/zwei')]
const everything = viewsSeenBy({ list: async () => [] }, { kind: 'owner' }, here)
const run = (runId: string, at = 1) => ({ run: { runId, at }, usage: [] }) as unknown as MonitoredRun

function setup() {
  const listeners = new Set<(change: RunsChange) => void>()
  const ticks = new Set<() => void>()
  const state = {
    listed: { items: [run('b'), run('a')] } as Awaited<ReturnType<Parameters<typeof createRunFeeds>[0]['list']>>,
    triggers: { reason: 'unavailable' } as Awaited<ReturnType<Parameters<typeof createRunFeeds>[0]['triggers']>>,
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
    triggers: async () => state.triggers,
    watch: (changed) => listen(listeners, changed),
    overview,
    log: { error: vi.fn() },
    onTick: (tell) => listen(ticks, tell),
    archived: () => undefined
  })
  return {
    ...{ feeds, state, list, overview, listeners, ticks },
    announce: (part: RunsChange['part']) => listeners.forEach((one) => one({ part, revision: 1 })),
    tick: () => ticks.forEach((one) => one())
  }
}

it('liest nach einer Revision der Läufe neu und nennt nur, was sich änderte; danach hört niemand mehr', async () => {
  const { feeds, state, list, listeners, announce } = setup()
  const feed = feeds.runs(everything)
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

it('meldet den Wechsel eines Prüflaufs, der seinen Stand an Ort und Stelle ändert', async () => {
  const { feeds, state, announce } = setup()
  const row: BackgroundStatus = { path: 'x', hash: 'h', index: 0, state: 'pending' }
  state.listed = { items: [], background: [row] }
  const feed = feeds.runs(everything)
  const seen: unknown[] = []
  feed.subscribe(({ value }) => seen.push(value.background))
  await feed.snapshot()
  row.state = 'denied'
  announce('runs')
  await vi.advanceTimersByTimeAsync(2_000)
  expect(seen).toEqual([[{ ...row, state: 'denied' }]])
})

it('nennt anderen als dem Besitzer nichts, dessen Fassung oder Ticket im Datenordner liegt', async () => {
  const geheim = (path: string) => path.includes('geheim')
  const dataFolder = { closed: async (path: string) => geheim(path) } as unknown as DataFolder
  const nodes = (trigger: object) => [{ id: 's', kind: 'start', settings: { trigger } }]
  const of = (runId: string, more: object) =>
    ({ run: { runId, definition: { nodes: [] }, ...more }, usage: [] }) as unknown as MonitoredRun
  const runs = [
    of('offen', { approved: { file: 'Review.v1.bpmn' }, review: { path: '.scratch/a/issues/01-a.md' } }),
    of('fassung', { approved: { file: 'geheim.v1.bpmn' } }),
    of('ticket', { review: { path: '.scratch/geheim/issues/01-a.md' } }),
    of('ausloeser', { definition: { nodes: nodes({ kind: 'ticket', path: '.scratch/geheim/issues/02-b.md' }) } })
  ]
  const row = (path: string): BackgroundStatus => ({ path, hash: 'h', index: 0, state: 'pending' })
  const background = [row('.scratch/a/issues/01-a.md'), row('.scratch/geheim/issues/01-a.md')]
  const entries = [{ file: 'Review.v1.bpmn' }, { file: 'geheim.v1.bpmn' }] as TriggersView['entries']
  const files = { dataFolder, list: async () => [] }
  const seen = viewsSeenBy(files, { kind: 'external' }, here)
  const view = await seen.runs({ runs, background })
  expect(view.runs.map(({ run: { runId } }) => runId)).toEqual(['offen'])
  expect(view.background).toEqual(background.slice(0, 1))
  expect((await seen.triggers({ actor: null, entries })).entries).toEqual(entries.slice(0, 1))
  const all = await viewsSeenBy(files, { kind: 'owner' }, here).runs({ runs, background })
  expect(all).toEqual({ runs, background })
})

it('mit einer Kennung nur dieser Lauf, ohne die Prüfläufe im Hintergrund', async () => {
  const { feeds, state } = setup()
  state.listed = { items: [run('b'), run('a')], background: [{ path: 'x', hash: 'h', index: 0, state: 'pending' }] }
  const feed = feeds.runs(everything, 'a')
  feed.subscribe(() => {})
  expect((await feed.snapshot()).value).toEqual({ runs: [run('a')], background: [] })
})

it('nicht lesbare Auslöser sagen warum, statt still leer zu sein', async () => {
  const feed = setup().feeds.triggers(everything)
  feed.subscribe(() => {})
  expect((await feed.snapshot()).value).toEqual({ actor: null, entries: [], problem: 'unavailable' })
})

it('unlesbare Freigaben stehen neben den Auslösern, damit keiner als startbereit gilt (app-rahmen/143)', async () => {
  const { feeds, state } = setup()
  state.triggers = { actor: 'human:a', entries: [], grantsUnreadable: true }
  const feed = feeds.triggers(everything)
  feed.subscribe(() => {})
  expect((await feed.snapshot()).value).toEqual({ actor: 'human:a', entries: [], grantsUnreadable: true })
  expect(v.parse(triggersViewSchema, (await feed.snapshot()).value)).toHaveProperty('grantsUnreadable', true)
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
