import { mergePreviews, technicalCall } from '@src/main/costs/tool-preview'
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { createToolRecording, recordLiveTool } from '@src/main/costs/tool-recording'
import { jsonCosts } from '@src/main/adapters/app-data/cost-profile'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'
import type { AbsolutePath } from '@src/shared/brands'
import { TOOL_DETAIL_RETENTION_MS, type RawToolDetail } from '@src/shared/costs/tool-details'

const root = '/one' as AbsolutePath
function setup() {
  const profile = jsonCosts(memoryAppData().appData, 'posix')
  const calls: RawToolDetail[] = []
  const parts = {
    profile,
    roots: () => [root],
    native: () => [],
    transcripts: vi.fn(async () => calls),
    onError: vi.fn()
  }
  const recording = createToolRecording(parts)
  const call: RawToolDetail = {
    sessionId: sid('a'),
    provider: 'codex',
    name: 'mcp__minimap__test',
    id: 'untrusted-id',
    at: Date.now(),
    status: 'open',
    input: { file: 'readme', nested: { api_key: 'not-stored' } }
  }
  return { profile, recording, call, calls, parts }
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('Lokale Werkzeugvorschauen', () => {
  it('maskiert vor dem Speichern und ergänzt beim Abschluss nur denselben Aufruf', async () => {
    const { profile, recording, call } = setup()
    recordLiveTool(profile, root, call)
    expect(profile.recordings()).toEqual({})
    recording.set(root, true)
    recordLiveTool(profile, root, call)
    const { input: _, ...end } = call
    recordLiveTool(profile, root, { ...end, status: 'succeeded', result: 'Bearer not-stored' })
    const saved = JSON.stringify(profile.recordings())
    expect(saved).not.toContain('not-stored')
    expect(saved).not.toContain('untrusted-id')
    expect((await recording.read(root)).calls).toMatchObject([
      { status: 'succeeded', input: expect.stringContaining('readme'), result: '[…]' }
    ])
    expect((await recording.read('/two' as AbsolutePath)).enabled).toBe(false)
    recording.dispose()
  })
  it('verwirft ältere und künftige Aufrufe, kürzt Felder und räumt beim Neustart alle Umgebungen auf', async () => {
    const { profile, recording, call, calls, parts } = setup()
    recording.set(root, true)
    calls.push({ ...call, at: call.at - 1 }, { ...call, at: call.at + 1 }, { ...call, result: 'x'.repeat(5000) })
    const { calls: rows } = await recording.read(root)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.result).toHaveLength(2048)
    recording.dispose()
    vi.setSystemTime(call.at + TOOL_DETAIL_RETENTION_MS)
    const again = createToolRecording({ ...parts, roots: () => [] })
    expect(profile.recordings()[root]?.calls).toEqual([])
    again.dispose()
  })
  it('schreibt nach Ausschalten auch bei erneuter Freigabe kein laufendes Lesen zurück', async () => {
    const { profile, recording, call, calls } = setup()
    recording.set(root, true)
    calls.push(call)
    const pending = recording.read(root)
    recording.set(root, false)
    recording.set(root, true)
    expect((await pending).calls).toEqual([])
    expect(profile.recordings()[root]?.calls).toEqual([])
    recording.dispose()
  })
  it('behält je Umgebung höchstens 500 eindeutige Aufrufe', async () => {
    const { recording, calls, call } = setup()
    recording.set(root, true)
    for (let i = 0; i < 510; i++) calls.push({ ...call, id: String(i) })
    await recording.read(root)
    expect((await recording.read(root)).calls).toHaveLength(500)
    recording.dispose()
  })
})

it('behält ergänzende Journalaufrufe und trennt technische Daten von Inhalten', () => {
  const raw: RawToolDetail = {
    provider: 'claude',
    sessionId: sid('a'),
    at: 1,
    status: 'open',
    name: 'Read',
    id: 'a',
    input: 'privat',
    result: 'privat'
  }
  const other = { ...raw, id: 'b', name: 'Bash' }
  const rows = mergePreviews([], [raw], [raw, other], 0, 2)
  expect(rows.map((row) => row.name).sort()).toEqual(['Bash', 'Read'])
  expect(JSON.stringify(technicalCall(raw))).not.toContain('privat')
})
