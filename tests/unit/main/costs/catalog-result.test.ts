/** Tatsächliche Katalogantworten in den Hüllen der Anbieter. */
import { describe, it, expect } from 'vitest'
import { mergePreviews, technicalCall } from '@src/main/costs/tool-preview'
import { toolEvents } from '@src/main/adapters/codex/tool-event'
import { catalogResult } from '@src/main/costs/catalog-result'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { answerTool } from '@src/shared/agent-api/fixed-tools'
import type { RawToolDetail } from '@src/shared/costs/tool-details'
import { mcpContent } from '@src/shared/mcp/tool-content'
import { sid } from '@tests/fakes/session-id'

const call: RawToolDetail = {
  name: 'mcp__minimap__search-catalog',
  provider: 'claude',
  at: 10,
  id: 'a',
  sessionId: sid('a'),
  status: 'succeeded'
}
const empty = { operations: [], more: [] }

describe('Treffer der Minimap-Katalogsuche', () => {
  it('liest dieselbe echte Antwort vor dem Kürzen aus Claude, Codex und Ollama', async () => {
    const operations = AGENT_OPERATIONS.slice(0, 60)
    const reply = await answerTool(
      'search-catalog',
      { query: '.' },
      { operations, available: () => operations, ask: async () => ({ reason: 'operation-failed' }) }
    )
    expect(reply.text.length).toBeGreaterThan(2048)
    const content = mcpContent(reply.text)
    const expected = { hits: operations.slice(0, 50).map(({ id }) => id), total: operations.length }
    expect(catalogResult({ ...call, result: content })).toEqual(expected)
    expect(
      catalogResult({ ...call, provider: 'codex', result: { structuredContent: reply.structured, content } })
    ).toEqual(expected)
    expect(catalogResult({ ...call, provider: 'ollama', result: reply.text })).toEqual(expected)
  })
  it('gibt nur bekannte Kennungen in Antwortreihenfolge aus, auch aus more und beim Alias', () => {
    const result = {
      operations: [{ id: 'view.show', schema: { id: 'geheim' } }, { id: 'geheim' }],
      more: ['catalog.describe', 'unbekannt']
    }
    expect(catalogResult({ ...call, name: 'mcp__minimap__catalog-search', result })).toEqual({
      hits: ['view.show', 'catalog.describe'],
      total: 4
    })
  })
  it('unterscheidet leere Ergebnisse von Fehlern, fremden Hüllen und fehlenden Antworten', () => {
    expect(catalogResult({ ...call, result: empty })).toEqual({ hits: [], total: 0 })
    expect(catalogResult({ ...call, status: 'failed', result: empty })).toBeUndefined()
    expect(catalogResult({ ...call, name: 'mcp__fremd__search-catalog', result: empty })).toBeUndefined()
    expect(catalogResult({ ...call, name: 'mcp__minimap__call-operation', result: empty })).toBeUndefined()
    for (const result of [
      undefined,
      '{',
      'nichts',
      { ok: false, result: empty },
      { isError: true, content: mcpContent(JSON.stringify(empty)) },
      { payload: empty },
      { operations: [] },
      { ...empty, more: Array(5000).fill('view.show') },
      ' '.repeat(524288) + JSON.stringify(empty)
    ]) {
      expect(catalogResult({ ...call, result })).toBeUndefined()
    }
  })
})

describe('Technische Suchbelege', () => {
  it('bewahrt die echten Ränge, Trefferarten und die damalige Sicht, auch beim Codex-Journal', async () => {
    const available = AGENT_OPERATIONS.filter((_, i) => i % 2 === 1).slice(0, 20)
    const reply = await answerTool(
      'search-catalog',
      { query: '.' },
      {
        operations: AGENT_OPERATIONS,
        available: () => available,
        ask: async () => ({ reason: 'operation-failed' })
      }
    )
    const result = { structuredContent: reply.structured }
    const search = technicalCall({ ...call, result })?.search
    expect(search?.available).toEqual(available.map(({ id }) => id))
    expect(search?.version).toMatch(/^v1-[a-f0-9]{16}$/)
    expect(search?.hits).toHaveLength(20)
    expect(search?.hits[0]).toMatchObject({ rank: 1, withSchema: true, score: expect.any(Number) })
    expect(search?.hits[19]).toMatchObject({ rank: 20, withSchema: false })
    const [tool] = toolEvents(
      { type: 'mcpToolCall', server: 'minimap', tool: 'search-catalog', id: 'a', status: 'completed', result },
      true
    )
    expect(tool?.search).toEqual(search)
    expect(JSON.stringify(tool)).not.toContain('structuredContent')
  })

  it('rekonstruiert bei großen Schemata die Platzierung unabhängig von der Liste, kennt keine fremde Version', () => {
    const result = {
      operations: [{ id: 'view.show' }],
      more: ['catalog.describe', 'unbekannt'],
      index: {
        version: 'v1-0000000000000000',
        mask: 'f',
        ranks: [2],
        scores: [7, 6, 5]
      }
    }
    expect(technicalCall({ ...call, result })?.search).toEqual({
      total: 3,
      hits: [
        { id: 'catalog.describe', rank: 1, score: 7, withSchema: false },
        { id: 'view.show', rank: 2, score: 6, withSchema: true }
      ]
    })
    expect(technicalCall({ ...call, result: { ...result, index: undefined } })?.search).toEqual({
      total: 3,
      hits: [
        { id: 'view.show', rank: 1, withSchema: true },
        { id: 'catalog.describe', rank: 2, withSchema: false }
      ]
    })
  })

  it('lässt nur die feste Wortfolge im einzigen Suchfeld der Vorschau durch', () => {
    const query = 'token usage'
    const raw = { ...call, input: { query }, result: empty }
    const preview = (item: RawToolDetail) => mergePreviews([], [item], [], 0, 100)[0]
    expect(preview(raw)?.input).toEqual(JSON.stringify({ query }))
    expect(JSON.stringify(technicalCall(raw))).not.toContain(query)
    expect(preview({ ...raw, name: 'Read' })?.input).toEqual('[…]')
    for (const input of [{ query: query + ' secret' }, { query, token: 'privat' }, { query, extra: 'privat' }])
      expect(preview({ ...raw, input })?.input).toEqual('[…]')
  })
})
