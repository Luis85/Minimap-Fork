import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import * as v from 'valibot'
import { analyticsRead } from '@src/shared/agent-api/operations/analytics'
import { createAnalyticsRead } from '@src/main/costs/analytics'
import { createToolRecording, recordLiveTool } from '@src/main/costs/tool-recording'
import { jsonCosts } from '@src/main/adapters/app-data/cost-profile'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'
import type { AbsolutePath } from '@src/shared/brands'
import { TOOL_DETAIL_RETENTION_MS } from '@src/shared/costs/tool-details'

const root = '/one' as AbsolutePath
const other = '/two' as AbsolutePath
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setup() {
  const profile = jsonCosts(memoryAppData().appData, 'posix')
  const sessionId = sid('a')
  const daily = Array.from({ length: 51 }, (_, i) => ({
    sessionId,
    provider: 'codex',
    name: 'tool' + i,
    day: '2026-01-01',
    calls: 1,
    succeeded: 1,
    failed: 0,
    timed: 1,
    durationMs: 3
  }))
  const recording = createToolRecording({
    profile,
    roots: () => [],
    native: () => [],
    transcripts: async () => [],
    onError: vi.fn()
  })
  const refresh = vi.fn(async () => ({ sessions: [], timeZone: 'UTC' }))
  const read = createAnalyticsRead({ profile, refresh, native: () => daily })
  function save() {
    recording.set(root, true)
    for (let i = 0; i < 6; i++)
      recordLiveTool(profile, root, {
        provider: 'codex',
        sessionId,
        turn: 'secret-turn',
        actor: 'a',
        at: Date.now(),
        id: String(i),
        status: 'succeeded',
        source: 'live',
        name: 'mcp__minimap__search-catalog',
        input: { query: 'view', token: 'not-shared' },
        result: { operations: [{ id: 'view.show' }], more: [] }
      })
  }
  return { read, daily, recording, refresh, save }
}
it('hält die Reihenfolge trotz neuer Messwerte stabil und trennt Filter, Ordner und Frist', async () => {
  const { read, daily, refresh } = setup()
  const first = await read(root, { section: 'daily' })
  if ('reason' in first) throw new Error(first.reason)
  expect(v.is(analyticsRead.output, first.value)).toBe(true)
  expect(first.value).toMatchObject({ offset: 0, nextOffset: 50, total: 51 })
  daily.length = 0
  const input = { section: 'daily' as const, offset: 50, snapshot: first.value.snapshot }
  expect(await read(root, input)).toMatchObject({ value: { rows: [{ name: 'tool9' }] } })
  expect(refresh).toHaveBeenCalledOnce()
  expect(await read(root, { ...input, group: 'minimap' })).toEqual({ reason: 'stale-snapshot' })
  expect(await read(other, input)).toEqual({ reason: 'stale-snapshot' })
  vi.advanceTimersByTime(300001)
  expect(await read(root, input)).toEqual({ reason: 'stale-snapshot' })
})
it('fordert eine eigene Freigabe und prüft sie vor jeder Folgeseite und nach dem Laden', async () => {
  const { read, save, recording, refresh } = setup()
  save()
  const section = 'previews'
  expect(await read(root, { section })).toEqual({ reason: 'previews-not-shared' })
  expect(refresh).not.toHaveBeenCalled()
  recording.share(root, true)
  expect(await read(other, { section })).toEqual({ reason: 'previews-not-shared' })
  const first = await read(root, { section })
  if ('reason' in first) throw new Error(first.reason)
  expect(v.is(analyticsRead.output, first.value)).toBe(true)
  expect(first.value.rows[0]).toMatchObject({ catalog: { hits: ['view.show'], total: 1 }, source: 'live' })
  expect(JSON.stringify(first)).not.toMatch(/secret-turn|not-shared/)
  const next = { section: 'previews' as const, offset: 5, snapshot: first.value.snapshot }
  expect(await read(root, next)).toMatchObject({ value: { total: 6, offset: 5 } })
  const pending = read(root, { section })
  recording.share(root, false)
  expect(await pending).toEqual({ reason: 'previews-not-shared' })
  expect(await read(root, next)).toEqual({ reason: 'previews-not-shared' })
  recording.share(root, true)
  expect(await read(root, next)).toEqual({ reason: 'stale-snapshot' })
  vi.setSystemTime(Date.now() + TOOL_DETAIL_RETENTION_MS)
  expect(await read(root, { section })).toMatchObject({ value: { rows: [] } })
})

it('liest Tageswerte, Sitzungen und Vorschauen desselben Stands über Abschnittsgrenzen', async () => {
  const { read, save, recording, refresh } = setup()
  save()
  recording.share(root, true)
  const first = await read(root, { section: 'daily' })
  if ('reason' in first) throw new Error(first.reason)
  const { snapshot } = first.value
  expect(await read(root, { section: 'sessions', snapshot })).toMatchObject({ value: { snapshot, total: 0 } })
  expect(await read(root, { section: 'previews', snapshot })).toMatchObject({ value: { snapshot, total: 6 } })
  expect(refresh).toHaveBeenCalledOnce()
  recording.share(root, false)
  expect(await read(root, { section: 'previews', snapshot })).toEqual({ reason: 'previews-not-shared' })
})

it('liefert pro Aufruf nur belegte Beziehungen und entwertet den Stand nach einer Friständerung', async () => {
  const profile = jsonCosts(memoryAppData().appData, 'posix')
  const row = {
    provider: 'claude',
    sessionId: sid('a'),
    id: 'a'.repeat(64),
    actor: 'b'.repeat(64),
    turn: 'c'.repeat(64),
    at: Date.now(),
    name: 'Read',
    status: 'open' as const,
    input: 'privat'
  }
  const read = createAnalyticsRead({
    profile,
    refresh: async () => ({ sessions: [], timeZone: 'UTC' }),
    native: () => [],
    calls: async () => [row, { ...row, id: 'b'.repeat(64) }, { ...row, id: 'd'.repeat(64), actor: 'd'.repeat(64) }]
  })
  const first = await read(root, { section: 'calls' })
  if ('reason' in first) throw new Error(first.reason)
  const { snapshot } = first.value
  expect(first.value).toMatchObject({ total: 3, retentionDays: 30 })
  expect(JSON.stringify(first)).not.toContain('privat')
  expect(await read(root, { section: 'agents', snapshot })).toMatchObject({ value: { total: 3 } })
  expect(await read(root, { section: 'calls', snapshot, trace: row.id })).toMatchObject({ value: { total: 2 } })
  profile.setCallRetention(root, 'all')
  expect(await read(root, { section: 'calls', snapshot })).toEqual({ reason: 'stale-snapshot' })
  expect(await read(root, { section: 'calls' })).toMatchObject({ value: { retentionDays: 'all' } })
})
