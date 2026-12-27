/**
 * `call-operation` und der direkte Aufruf einer Operation sind derselbe Aufruf (agenten-zugriff/41, MCP41-2): für jede
 * Operation des ausgelieferten Katalogs dieselbe Antwort und dieselbe Eingabe am Handler, auch mit Feldnamen, die ein
 * lockeres Schema still verwirft. Keine Eingabe ändert einen Prototyp.
 */
import * as fc from 'fast-check'
import { beforeEach, describe, expect, it } from 'vitest'
import { callerScope, createAgentApiGate, createContributedOperations, minimapMcpServer } from '@src/main/agent-api'
import type { HeldCaller } from '@src/shared/agent-api/caller'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { isCall, isMcpTool, toolNameOf } from '@src/shared/agent-api/define-operation'
import { agentApiReply } from '@src/shared/agent-api/mcp-face'
import { agentId, U } from '@tests/support/agent-api-example'

const ownRun: HeldCaller = {
  kind: 'minimap-agent',
  agentId,
  environment: U,
  run: { provider: 'claude', workdir: U, runId: 'r1' }
}
const CALLS = AGENT_OPERATIONS.filter(isCall)
/** Diese Namen lässt `v.record` still fallen. */
const DROPPED = ['__proto__', 'prototype', 'constructor']

/** Was die Handler als Eingabe bekamen. */
const seen: unknown[] = []
beforeEach(() => void seen.splice(0))
const handler = {
  scope: callerScope,
  run: async ({ input }: { input: unknown }) => {
    seen.push(input)
    return { reason: 'operation-failed' as const }
  }
}
const contributed = createContributedOperations(AGENT_OPERATIONS)
contributed.add({ handlers: Object.fromEntries(CALLS.map(({ id }) => [id, handler])) })
const check = () => ({ ok: true as const, level: 'control' as const })
const gate = createAgentApiGate({ operations: [], handlers: {}, access: { check, peek: check }, contributed })
const server = minimapMcpServer({ gate, callerOf: () => ownRun })

async function overTool(tool: string, input: Record<string, unknown>) {
  const client = { session: 's1', server: 'minimap' as const, name: undefined, version: undefined }
  const { signal } = new AbortController()
  const { structured, isError } = await server.call({ client, folder: U, tool, arguments: input, signal })
  return { structured, isError, ran: seen.splice(0) }
}
const fixed = (id: string, input: unknown) => overTool('call-operation', { operation: id, input })

/** Der direkte Aufruf: das eigene Werkzeug, sonst das Tor wie von der CLI. */
async function direct(id: string, input: Record<string, unknown>) {
  if (CALLS.some((operation) => operation.id === id && isMcpTool(operation))) return overTool(toolNameOf(id), input)
  const { structured, isError } = agentApiReply(await gate.answer({ operation: id, caller: ownRun, input }))
  return { structured, isError, ran: seen.splice(0) }
}

/** Ein Objekt wie vom Draht: `JSON.parse` legt auch `__proto__` als eigenes Feld an. */
const wired = (...fields: (readonly [string, unknown])[]): Record<string, unknown> =>
  JSON.parse(`{${fields.map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`).join()}}`)

describe('call-operation wie der direkte Aufruf', () => {
  it.each(CALLS.map(({ id }) => id))('%s: auch mit __proto__, prototype und constructor', async (id) => {
    for (const key of [...DROPPED, 'fremd'])
      for (const value of [{ polluted: true }, 'x']) {
        const input = wired([key, value])
        expect(await fixed(id, input), key).toEqual(await direct(id, input))
      }
  })

  it('ein strenges Schema nennt das Feld, statt es fallen zu lassen', async () => {
    for (const key of DROPPED) {
      expect((await fixed('ecs.list', wired([key, 1]))).structured).toMatchObject({
        reason: 'invalid-input',
        detail: { path: `/${key}`, rule: 'unknown_field' }
      })
    }
  })

  it('ohne input gilt die leere Eingabe; eine, die kein Objekt ist, weist es selbst ab', async () => {
    expect(await overTool('call-operation', { operation: 'catalog.list' })).toMatchObject({ ran: [{}] })
    for (const input of [null, 'x', 1])
      expect((await fixed('catalog.list', input)).structured).toMatchObject({
        reason: 'invalid-input',
        detail: { path: '/input', rule: 'wrong_type' }
      })
  })

  it('jede Eingabe vom Draht: dieselbe Antwort, und kein Prototyp ändert sich', async () => {
    const known = CALLS.flatMap(({ input }) => Object.keys('entries' in input ? (input.entries as object) : {}))
    const key = fc.oneof(
      fc.constantFrom(...DROPPED, 'toString'),
      fc.constantFrom(...known),
      fc.string({ maxLength: 4 })
    )
    const { value } = fc.letrec((tie) => ({
      value: fc.oneof({ maxDepth: 3 }, fc.constantFrom('', 'a', 0, 1, true, null), tie('list'), tie('object')),
      list: fc.array(tie('value'), { maxLength: 3 }),
      object: fc.array(fc.tuple(key, tie('value')), { maxLength: 4 }).map((fields) => wired(...fields))
    }))
    const input = fc.array(fc.tuple(key, value), { maxLength: 4 })
    const before = Object.getOwnPropertyNames(Object.prototype)
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...CALLS.map(({ id }) => id)), input, async (id, fields) => {
        const sent = wired(...fields)
        const answer = await fixed(id, sent)
        expect(answer).toEqual(await direct(id, sent))
        for (const ran of answer.ran) expect(Object.getPrototypeOf(ran)).toBe(Object.prototype)
      }),
      { numRuns: 1_000 }
    )
    expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(before)
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined()
  })
})
