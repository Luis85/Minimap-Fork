/** Tatsächliche Katalogantworten in den Hüllen der Anbieter. */
import { describe, it, expect } from 'vitest'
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
