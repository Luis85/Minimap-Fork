/** Der Datensatz enthält nur ausgewählte lokale Felder und keine automatisch errechnete Bewertung. */
import { describe, expect, it } from 'vitest'
import { toolDataset, type ToolDatasetSelection } from '@src/shared/costs/tool-dataset'
import type { ToolDetail } from '@src/shared/costs/tool-details'
import { costMetrics, costSession, dayBuckets, emptyCostData } from '@tests/fakes/cost-data'
import { sid } from '@tests/fakes/session-id'

const day = '2027-01-02'
const old = '2027-01-01'
const at = Date.parse('2027-01-01T23:00:00Z')
const selection: ToolDatasetSelection = { range: 7, group: 'all', session: '', selected: '' }
const stat = {
  sessionId: sid('a'),
  provider: 'claude',
  day,
  name: 'mcp__minimap__search',
  calls: 3,
  failed: 1,
  succeeded: 1,
  timed: 1,
  durationMs: 500
}
const detail: ToolDetail = {
  sessionId: sid('a'),
  provider: 'claude',
  name: stat.name,
  id: 'one',
  at,
  status: 'succeeded'
}
const source = emptyCostData({ today: '2027-01-08', timeZone: 'Europe/Berlin', toolStats: [stat] })

describe('Versionierter Werkzeugdatensatz', () => {
  it('exportiert nur technische Felder der passenden Aufrufe, auch bei zusätzlichen Vorschaufeldern', () => {
    const call = { ...detail, input: 'privat', result: 'privat', catalog: { hits: ['privat'], total: 1 } }
    const toolCalls = [call, { ...call, at: at - 1 }, { ...call, name: 'Read' }, { ...call, sessionId: sid('b') }]
    const dataset = toolDataset(
      { ...source, toolCalls, callRetentionDays: 'all' },
      { ...selection, session: 'a', selected: detail.name },
      undefined
    )
    expect(dataset.calls).toEqual([detail])
    expect(dataset.callCoverage.retentionDays).toBe('all')
    expect(JSON.stringify(dataset)).not.toContain('privat')
  })
  it('trennt Tage und gesamte Session, hält interne Texte und andere Sessions heraus', () => {
    const session = costSession('a', {
      own: dayBuckets('main', [old, 50, 5], [day, 7, 5]),
      subagents: Object.values(dayBuckets('sub', [day, 3, 7])),
      metrics: costMetrics({
        turns: 2,
        turnMs: 550,
        compactions: { auto: 2, manual: 1 },
        changedFiles: ['/private/path'],
        skills: { private: 1 }
      }),
      runtime: { source: 'reported', ms: 2000 },
      modelTime: 0
    })
    const data = {
      ...source,
      root: '/private/root',
      names: { ...source.names, sessions: { a: { title: 'private' } } },
      sessions: [session, costSession('b')],
      toolStats: [stat, { ...stat, day: old }, { ...stat, sessionId: sid('b'), provider: 'codex' }]
    }
    const dataset = toolDataset(data, selection, undefined)
    expect(dataset.schema).toBe('minimap.tool-dataset.v1')
    expect(dataset.period).toEqual({
      range: 7,
      timeZone: 'Europe/Berlin',
      today: '2027-01-08',
      fromDay: day,
      toDay: '2027-01-08'
    })
    expect(dataset.daily).toEqual([stat, data.toolStats[2]])
    expect(dataset.sessions).toMatchObject([
      {
        sessionId: 'a',
        provider: 'claude',
        periodUsage: {
          own: [{ day, model: 'main', tokens: { input: 7, answers: 1 } }],
          subagents: [{ model: 'sub', tokens: { output: 7, answers: 1 } }]
        },
        wholeSession: {
          runtimeMs: 2000,
          runtimeSource: 'reported',
          modelTimeMs: 0,
          turns: 2,
          turnMs: 550,
          compactions: 3
        }
      }
    ])
    expect(JSON.stringify(dataset)).not.toContain('private')
    expect(dataset).not.toHaveProperty('previews')
  })

  it('wendet auf Vorschauen und Tageswerte dieselbe Auswahl einschließlich Ortszeit an', () => {
    const changes = [{ sessionId: sid('b') }, { name: 'mcp__minimap__other' }, { name: 'Read' }]
    const toolStats = [stat, ...changes.map((change) => ({ ...stat, ...change })), { ...stat, day: '' }]
    const calls = [detail, ...changes.map((change) => ({ ...detail, ...change })), { ...detail, at: at - 1 }]
    const filters = { session: 'a', group: 'minimap' as const, selected: stat.name }
    const result = toolDataset({ ...source, toolStats }, { ...selection, ...filters }, { enabled: true, calls })
    expect(result.filters).toEqual(filters)
    expect(result.daily).toStrictEqual([stat])
    expect(result.previews).toStrictEqual([detail])
    const all = toolDataset(
      { ...source, toolStats },
      { ...selection, range: 'all', group: 'ordinary' },
      { enabled: true, calls }
    )
    expect(all.daily.map((row) => row.name)).toEqual(['Read'])
    expect(all.previews?.map((call) => call.name)).toEqual(['Read'])
  })

  it('erhält nur freigegebene Vorschaufelder und liefert eine stabile Reihenfolge', () => {
    const first: ToolDetail = {
      ...detail,
      actor: '1'.repeat(64),
      turn: '2'.repeat(64),
      source: 'journal',
      model: 'test',
      wireName: 'search',
      endedAt: at,
      durationMs: 0,
      durationSource: 'observed',
      input: 'masked',
      result: '',
      catalog: { hits: ['Read'], total: 2 }
    }
    const second = { ...detail, id: 'two' }
    const calls = [{ ...detail, sessionId: sid('b') }, { ...detail, at: at + 1 }, second, first]
    const toolStats = [stat, { ...stat, sessionId: sid('b') }, { ...stat, day: '' }]
    const options = { ...selection, range: 'all' as const }
    const previews = { enabled: true, since: at, calls }
    const result = toolDataset({ ...source, toolStats }, options, previews)
    expect(result.previewCoverage).toMatchObject({ included: true, since: at, masking: 'best-effort', maxCalls: 500 })
    expect(result.previews).toStrictEqual([first, second, calls[1], calls[0]])
    expect(result.daily[0]?.day).toBe('')
    const reversed = toolDataset({ ...source, toolStats: [...toolStats].reverse() }, options, {
      ...previews,
      calls: [...calls].reverse()
    })
    expect(JSON.stringify(reversed)).toBe(JSON.stringify(result))
    const disabled = toolDataset(source, options, { ...previews, enabled: false })
    expect(disabled).toStrictEqual(toolDataset(source, options, undefined))
    expect(JSON.stringify(disabled)).not.toContain('masked')
  })

  it('übernimmt aus einer Team-Sitzung keine Kostenbuchwerte und erlaubt reine Vorschauen', () => {
    const data = emptyCostData({
      sessions: [costSession('a', { metrics: costMetrics({ unlisted: { changedFiles: 1, prs: 0 } }) })]
    })
    const result = toolDataset(data, { ...selection, range: 'all' }, { enabled: true, calls: [detail] })
    expect(result.sessions).toEqual([])
    expect(result.daily).toEqual([])
    expect(result.previews).toEqual([detail])
  })
})
