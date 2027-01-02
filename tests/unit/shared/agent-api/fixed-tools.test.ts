/** Die zwei festen Werkzeuge des Servers `minimap` (agenten-zugriff/41): Namen, Hinweise, Suche und Anzeige. */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { defineOperation, toolNameOf, type OperationCatalog } from '@src/shared/agent-api/define-operation'
import { answerTool, SEARCH_HITS, servedTools, shownTool } from '@src/shared/agent-api/fixed-tools'
import { catalogEntryOf, publishedSchemasOf } from '@src/shared/agent-api/mcp-face'
import { isOperationTool, isSessionServerTool, shownToolName } from '@src/shared/agent-api/session-tools'
import { MCP_REPLY_MAX_BYTES, replyBytes } from '@src/shared/mcp/tool-content'
import { echo, FIXED_TOOLS, follow, peek } from '@tests/support/agent-api-example'

const fixed = servedTools([])

/** `count` Operationen ohne eigenes Werkzeug, die alle auf „many“ passen. */
const many = (count: number, description = 'One of many.'): OperationCatalog =>
  Array.from({ length: count }, (_, index) =>
    defineOperation({
      id: `demo.number${index}`,
      useCase: 'test-the-search',
      access: 'view',
      effect: 'read',
      needsApp: true,
      input: v.object({}),
      output: v.object({}),
      reasons: {},
      description
    })
  )

async function search(catalog: OperationCatalog, input: unknown) {
  const ask = vi.fn(async () => ({ reason: 'operation-failed' }))
  const reply = await answerTool('search-catalog', input, { operations: catalog, available: () => catalog, ask })
  expect(ask).not.toHaveBeenCalled()
  return reply
}
type Found = { operations: { id: string }[]; more: string[] }
const found = async (catalog: OperationCatalog, query: string) =>
  (await search(catalog, { query })).structured['result'] as Found

describe('Namen und Hinweise', () => {
  it('kein Name fällt mit dem einer Operation zusammen, auch wenn ein Anbieter „-“ zu „_“ macht', () => {
    expect(fixed.map(({ name }) => name)).toEqual(FIXED_TOOLS)
    // Der Name einer Operation hat immer einen Unterstrich, die festen haben keinen.
    expect(toolNameOf('a.b')).toContain('_')
    for (const name of FIXED_TOOLS) expect(name).not.toContain('_')
    const flat = (name: string) => name.replaceAll('-', '_')
    const taken = AGENT_OPERATIONS.map(({ id }) => flat(toolNameOf(id)))
    for (const name of FIXED_TOOLS) expect(taken).not.toContain(flat(name))
  })

  it('sind für alle Anbieter gültig: höchstens 64 Zeichen mit Präfix, beginnend mit einem Buchstaben', () => {
    for (const name of FIXED_TOOLS) {
      expect(name).toMatch(/^[a-z][a-z0-9_-]*$/)
      expect(`mcp__minimap__${name}`.length).toBeLessThanOrEqual(64)
    }
  })

  it('nur Durchsuchen liest; Aufrufen kann jede Operation rufen und sagt das', () => {
    const [searching, calling] = fixed
    expect(searching?.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false })
    expect(calling?.annotations).toMatchObject({ destructiveHint: true, idempotentHint: false })
    expect(calling?.annotations.readOnlyHint).not.toBe(true)
  })

  it('beide Schemas sind Objekte ohne fremde Felder', () => {
    expect(fixed.map(({ inputSchema }) => inputSchema)).toMatchObject([
      { type: 'object', required: ['query'], additionalProperties: false },
      {
        type: 'object',
        required: ['operation'],
        additionalProperties: false,
        properties: { input: { type: 'object' } }
      }
    ])
    for (const { outputSchema } of fixed) expect(outputSchema['type']).toBe('object')
  })

  it('zählen als Werkzeuge des eigenen Servers', () => {
    for (const name of FIXED_TOOLS) {
      expect(isOperationTool(name)).toBe(true)
      expect(isSessionServerTool(`mcp__minimap__${name}`)).toBe(true)
      expect(isSessionServerTool(`mcp__fremd__${name}`)).toBe(false)
    }
  })
})

describe('Durchsuchen', () => {
  const { mcpTool: _, ...plain } = echo

  it('nennt zu einem Wort die passenden mit Kennung, Beschreibung und den Schemas des Katalogs', async () => {
    const catalog = [plain, peek, follow]
    expect(await found(catalog, 'ECHO')).toEqual({
      operations: [{ ...catalogEntryOf(plain), ...publishedSchemasOf(plain) }],
      more: [],
      index: {
        version: expect.stringMatching(/^v1-[a-f0-9]{16}$/),
        mask: '7',
        ranks: [1],
        scores: [expect.any(Number)]
      }
    })
    expect(await found(catalog, 'nichts')).toEqual({
      operations: [],
      more: [],
      index: { version: expect.stringMatching(/^v1-[a-f0-9]{16}$/), mask: '7', ranks: [], scores: [] }
    })
    expect((await found(catalog, 'demo_peek')).operations.map(({ id }) => id)).toEqual(['demo.peek'])
  })

  it('die mit mehr passenden Wörtern zuerst; ein Wort in der Kennung zählt mehr als eins in der Beschreibung', async () => {
    const named = { ...echo, id: 'window.list' as const, description: 'Lists.' }
    const ids = (await found([peek, follow, named], 'window')).operations.map(({ id }) => id)
    expect(ids).toEqual(['window.list', 'demo.peek'])
    const both = (await found([peek, follow, named], 'follow counter window')).operations.map(({ id }) => id)
    expect(both[0]).toBe('demo.follow')
  })

  it('höchstens zehn mit Schema, die übrigen nur mit Kennung', async () => {
    const { operations, more } = await found(many(SEARCH_HITS + 2), 'many')
    expect(operations).toHaveLength(SEARCH_HITS)
    expect(more).toEqual(['demo.number10', 'demo.number11'])
  })

  it('bleibt auch mit riesigen Einträgen unter der Obergrenze und nennt sie dann nur mit Kennung', async () => {
    const reply = await search(many(6, 'many '.repeat(10_000)), { query: 'many' })
    expect(reply.isError).toBe(false)
    expect(replyBytes(reply)).toBeLessThan(MCP_REPLY_MAX_BYTES)
    const { operations, more } = reply.structured['result'] as Found
    expect(operations).toHaveLength(2)
    expect(more).toHaveLength(4)
  })

  it.each([
    [{}, { path: '/query', rule: 'required' }],
    [{ query: ' ' }, { path: '/query', rule: 'too_short' }],
    [
      { query: 'x', limit: 3 },
      { path: '/limit', rule: 'unknown_field' }
    ]
  ])('%j ist invalid-input', async (input, detail) => {
    expect((await search([echo], input)).structured).toMatchObject({ reason: 'invalid-input', detail })
  })
})

describe('Name in Verlauf und Überwachung', () => {
  it('nennt die gerufene Operation, aber nie Text, den der Katalog nicht kennt', () => {
    expect(shownTool([echo], 'call-operation', { operation: 'demo.echo', input: { text: 'geheim' } })).toBe('demo_echo')
    expect(shownTool([echo], 'call-operation', { operation: 'geheim.text' })).toBe('call-operation')
    expect(shownTool([echo], 'call-operation', undefined)).toBe('call-operation')
    expect(shownTool([echo], 'demo_peek', { operation: 'demo.echo' })).toBe('demo_peek')
    expect(shownToolName('mcp__minimap__call-operation', { operation: 'view.show' })).toBe('mcp__minimap__view_show')
    expect(shownToolName('mcp__fremd__call-operation', { operation: 'view.show' })).toBe('mcp__fremd__call-operation')
    expect(shownToolName('Read', { operation: 'view.show' })).toBe('Read')
  })
})
