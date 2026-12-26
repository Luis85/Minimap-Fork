/**
 * Kein Feld einer Eingabe fällt still weg (agenten-zugriff/41, MCP41-3): `v.record` ließ `__proto__`, `prototype` und
 * `constructor` ohne Befund fallen, und ein Filter `where` verlor so eine Bedingung. Über den echten Draht (stdio,
 * eigenes Werkzeug und `call-operation`) für jedes Feld des Katalogs mit freien Namen.
 */
import * as fc from 'fast-check'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { callerScope, createAgentApiGate, createAgentDoor, createContributedOperations } from '@src/main/agent-api'
import type { HeldCaller } from '@src/shared/agent-api/caller'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { toolNameOf } from '@src/shared/agent-api/define-operation'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { agentId, U } from '@tests/support/agent-api-example'
import { refused, stdioClient, type Input } from '@tests/support/agent-api-faces'

const DROPPED = ['__proto__', 'prototype', 'constructor']
const ownRun: HeldCaller = {
  kind: 'minimap-agent',
  agentId,
  environment: U,
  run: { provider: 'claude', workdir: U, runId: 'r1' }
}

/** Was die Handler als Eingabe bekamen. */
const seen: unknown[] = []
const ending: (() => unknown)[] = []
beforeEach(() => void seen.splice(0))
afterEach(async () => void (await Promise.all(ending.splice(0).map((end) => end()))))

/** Der ausgelieferte Katalog hinter der Tür; der Client spricht über stdio mit ihm. */
async function connect() {
  const run = async ({ input }: { input: unknown }) => {
    seen.push(input)
    return { reason: 'operation-failed' as const }
  }
  const contributed = createContributedOperations(AGENT_OPERATIONS)
  contributed.add({ handlers: Object.fromEntries(AGENT_OPERATIONS.map(({ id }) => [id, { scope: callerScope, run }])) })
  const check = () => ({ ok: true as const, level: 'control' as const })
  const gate = createAgentApiGate({ operations: [], handlers: {}, access: { check, peek: check }, contributed })
  const door = memoryAgentDoor()
  const opened = await door.host.open(createAgentDoor({ gate, callerOf: () => ownRun }))
  if ('reason' in opened) throw new Error(opened.reason)
  return stdioClient(door.client, {}, U, ending)
}

/** Ein Objekt wie vom Draht: `JSON.parse` legt auch `__proto__` als eigenes Feld an. */
const wired = (fields: readonly (readonly [string, unknown])[]): Input =>
  JSON.parse(`{${fields.map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`).join()}}`)

const trigger = { event: 'pull-requests.opened' }
/** Je Feld mit freien Namen: Operation, Pfad und eine sonst gültige Eingabe mit diesem Feld. */
const OPEN_FIELDS: readonly (readonly [string, string, (record: Input) => Input])[] = [
  ['autopilots.propose', '/trigger/where', (where) => ({ name: 'A', template: 't', trigger: { ...trigger, where } })],
  [
    'autopilots.propose',
    '/trigger/inputs',
    (inputs) => ({ name: 'A', template: 't', trigger: { ...trigger, inputs } })
  ],
  [
    'interactions.update',
    '/sections/0/content',
    (content) => ({ requestKey: 'k', interactionId: 'i', baseVersion: 1, sections: [{ sectionId: 's', content }] })
  ],
  ['interactions.create-from-template', '/data', (data) => ({ requestKey: 'k', id: 't', version: 1, data })]
]

describe.each(OPEN_FIELDS)('%s %s über stdio', (id, path, inputWith) => {
  it.each(DROPPED)('%s: invalid-input mit Pfad und Regel, der Handler läuft nicht', async (key) => {
    const call = await connect()
    const input = inputWith(
      wired([
        ['label', 'ready'],
        [key, 'x']
      ])
    )
    const answer = { ...refused('invalid-input'), detail: { path: `${path}/${key}`, rule: 'invalid_value' } }
    expect(await call(toolNameOf(id), input)).toEqual(answer)
    expect(await call('call-operation', { operation: id, input })).toEqual(answer)
    expect(seen).toEqual([])
  })

  it('jedes Feld kommt an oder wird abgewiesen, keines fällt weg', async () => {
    const call = await connect()
    const name = fc.oneof(fc.constantFrom(...DROPPED, 'toString', 'hasOwnProperty'), fc.string({ maxLength: 6 }))
    await fc.assert(
      fc.asyncProperty(fc.dictionary(name, fc.string({ maxLength: 4 }), { maxKeys: 4 }), async (fields) => {
        seen.splice(0)
        const input = inputWith(wired(Object.entries(fields)))
        const answer = await call(toolNameOf(id), input)
        if (DROPPED.some((key) => Object.hasOwn(fields, key))) {
          expect(answer).toMatchObject({ reason: 'invalid-input', detail: { rule: 'invalid_value' } })
          expect(seen).toEqual([])
        } else expect(seen).toEqual([input])
      }),
      { numRuns: 200 }
    )
  })
})

it('was kein Objekt ist, behält seine Regel', async () => {
  const call = await connect()
  for (const [id, path, inputWith] of OPEN_FIELDS)
    expect(await call(toolNameOf(id), inputWith('x' as unknown as Input))).toMatchObject({
      reason: 'invalid-input',
      detail: { path, rule: 'wrong_type' }
    })
})
