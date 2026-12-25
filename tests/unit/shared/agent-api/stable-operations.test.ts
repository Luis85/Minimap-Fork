/**
 * Eine stabile Operation behält ihre Schemas und Gründe (agenten-zugriff/40). Noch trägt keine das Merkmal, darum ist
 * die Aufnahme leer und die Fälle stehen an Beispielen. Eine neu als stabil gekennzeichnete kommt mit
 * `MINIMAP_STABLE_OPERATIONS=write npx vitest run tests/unit/shared/agent-api/stable-operations.test.ts` dazu; eine
 * aufgenommene überschreibt das nie.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import type { AgentOperation } from '@src/shared/agent-api/define-operation'
import { asObject } from '@src/shared/util/as-object'
import { echo, follow } from '@tests/support/agent-api-example'
import { brokenPromises, stableOf } from '@tests/support/stable-operations'

const file = join(import.meta.dirname, '../../../../fixtures/agenten-zugriff/stable-operations.json')
const read = () => asObject(JSON.parse(readFileSync(file, 'utf8')))

if (process.env['MINIMAP_STABLE_OPERATIONS'] === 'write') {
  writeFileSync(file, `${JSON.stringify({ ...stableOf(AGENT_OPERATIONS), ...read() }, null, 2)}\n`)
}

it('der ausgelieferte Katalog hält, was die veröffentlichte Fassung verspricht', () => {
  expect(
    brokenPromises(AGENT_OPERATIONS, read()),
    'geändert: Hauptnummer und ADR; neu als stabil: aufnehmen mit MINIMAP_STABLE_OPERATIONS=write'
  ).toEqual([])
})

describe('eine stabile Operation', () => {
  const stable = { ...echo, stability: 'stable' } as const
  const stream = { ...follow, stability: 'stable' } as const
  const schema = { type: 'object', required: ['text'] }

  it('passt unverändert zu ihrer Aufnahme; eine experimentelle vergleicht niemand', () => {
    expect(brokenPromises([stable, stream], stableOf([stable, stream]))).toEqual([])
    expect(brokenPromises([echo, follow], {})).toEqual([])
  })

  const cases: [string, AgentOperation, AgentOperation][] = [
    ['Eingabe', stable, { ...stable, input: v.object({ text: v.string(), loud: v.boolean() }) }],
    ['Ausgabe', stable, { ...stable, output: v.object({ said: v.number() }) }],
    ['eigener Grund', stable, { ...stable, reasons: { 'no-window': 'absent' } }],
    ['eigenes Schema dazu', stable, { ...stable, publishedInput: schema }],
    [
      'eigenes Schema, fest',
      { ...stable, publishedInput: schema },
      { ...stable, publishedInput: { ...schema, required: [] } }
    ],
    [
      'eigenes Schema, gebildet',
      { ...stable, publishedInput: (derived) => ({ ...derived, title: 'a' }) },
      { ...stable, publishedInput: (derived) => ({ ...derived, title: 'b' }) }
    ],
    [
      'geprüfte Eingabe hinter einem gleichen eigenen Schema (MERKMAL-1)',
      { ...stable, publishedInput: schema },
      { ...stable, publishedInput: schema, input: v.object({ text: v.string(), loud: v.boolean() }) }
    ],
    ['Stand eines Stroms', stream, { ...stream, snapshot: v.object({ count: v.string() }) }],
    ['Änderung eines Stroms', stream, { ...stream, change: v.object({ added: v.string() }) }],
    ['nicht mehr stabil', stable, echo]
  ]
  it.each(cases)('fällt auf, wenn sich etwas ändert: %s', (_what, before, after) => {
    expect(brokenPromises([after], stableOf([before]))).toEqual([before.id])
  })

  it('fällt auf, wenn sie nicht aufgenommen ist oder im Katalog fehlt', () => {
    expect(brokenPromises([stable], {})).toEqual(['demo.echo'])
    expect(brokenPromises([], stableOf([stable]))).toEqual(['demo.echo'])
  })
})
