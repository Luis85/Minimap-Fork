/** Das benannte Ergebnis eines Workflows (checks/04): welche Ausgabe ein Aufruf zurückbekommt. */
import { describe, expect, it } from 'vitest'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { workflowResult } from '@src/shared/workflows/result'
import { validateWorkflow } from '@src/shared/workflows/validation'

const values = { 'start.exitCode': 9, 'a.exitCode': 0, 'b.exitCode': 1, 'c.exitCode': 2 }
const named = (from: string[]) => ({ settings: { result: [{ name: 'exitCode', from }] } })

describe('workflowResult', () => {
  it('ohne Angabe die Ausgaben aller erledigten Schritte, bei doppeltem Feld ungewiss', () => {
    expect(workflowResult({}, { values, completed: ['a'] })).toEqual({ exitCode: 0 })
    expect(workflowResult({}, { values, completed: ['a', 'b'] })).toBeUndefined()
  })

  it('mit Angabe gilt die letzte Quelle, deren Schritt erledigt ist', () => {
    const result = named(['a.exitCode', 'b.exitCode', 'c.exitCode'])
    expect(workflowResult(result, { values, completed: ['a', 'b'] })).toEqual({ exitCode: 1 })
    expect(workflowResult(result, { values, completed: ['a'] })).toEqual({ exitCode: 0 })
    expect(workflowResult(result, { values, completed: [] })).toEqual({})
  })
})

describe('Modellprüfung des benannten Ergebnisses', () => {
  const box = { x: 0, y: 0, width: 40, height: 40 }
  const step = (id: string, type: string): WorkflowNode => ({
    ...{ ...box, id, kind: 'service' },
    settings: {
      action: { kind: 'command', target: 'npm test' },
      outputs: [{ name: 'exitCode', type }],
      completion: 'result'
    }
  })
  const flow = (sourceId: string, targetId: string) => ({ id: `${sourceId}-${targetId}`, sourceId, targetId })
  const definition = (from: string[]): WorkflowDefinition => ({
    ...{ id: 'w', name: 'W', lanes: [], ...named(from) },
    nodes: [
      { ...box, id: 's', kind: 'start' },
      step('a', 'number'),
      step('b', 'string'),
      { ...box, id: 'e', kind: 'end' }
    ],
    flows: [flow('s', 'a'), flow('a', 'b'), flow('b', 'e')]
  })
  const codes = (from: string[]) => validateWorkflow(definition(from)).findings.map(({ code }) => code)

  it('nimmt vorhandene Ausgaben eines Typs und nennt jede andere', () => {
    expect(codes(['a.exitCode'])).toEqual([])
    expect(codes(['a.exitCode', 'b.exitCode'])).toEqual(['typeMismatch'])
    expect(codes(['fehlt.exitCode'])).toEqual(['invalidReference'])
    expect(codes(['kein Verweis'])).toEqual(['invalidSettings'])
  })
})
