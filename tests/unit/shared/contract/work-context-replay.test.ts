/** Nur die Antwort auf eine Änderung nennt die frühere Revision des Vorgangs (Ticket 121). */
import { expect, it } from 'vitest'
import * as v from 'valibot'
import { workContexts } from '@src/shared/contract/work-contexts'

const current = {
  id: crypto.randomUUID(),
  projectId: crypto.randomUUID(),
  title: 'Aktuell',
  revision: 3,
  created: 1,
  updated: 3,
  entries: [],
  conflicts: []
}

it('überträgt die damalige Revision nur in der Antwort auf die Änderung', () => {
  const reply = { value: { ...current, operationRevision: 2 } }
  expect(v.parse(workContexts.update.output, reply)).toEqual(reply)
  expect(v.parse(workContexts.update.output, { value: current })).toEqual({ value: current })
  expect(v.parse(workContexts.read.output, reply)).toEqual({ value: current })
  expect(v.parse(workContexts.create.output, reply)).toEqual({ value: current })
  expect(v.parse(workContexts.changed.value, reply.value)).toEqual({ id: current.id, revision: 3 })
})

it('akzeptiert als zusätzliche Revision nur eine frühere, positive ganze Zahl', () => {
  for (const operationRevision of [0, 1.5, 3, 4, '2'])
    expect(v.is(workContexts.update.output, { value: { ...current, operationRevision } })).toBe(false)
})

it('nur die Wiederholung kennt die damals nicht geschriebenen Felder', () => {
  const operationConflicts = [crypto.randomUUID(), null]
  const reply = { value: { ...current, operationRevision: 2, operationConflicts } }
  expect(v.parse(workContexts.update.output, reply)).toEqual(reply)
  expect(v.parse(workContexts.read.output, reply)).toEqual({ value: current })
  expect(v.is(workContexts.update.output, { value: { ...current, operationConflicts } })).toBe(false)
  for (const invalid of [[], [3], ['falsche ID']])
    expect(v.is(workContexts.update.output, { value: { ...reply.value, operationConflicts: invalid } })).toBe(false)
})

it('erhält bei der Sicherung nur die ausdrückliche Angabe für eine Wiederholung', () => {
  const draft = {
    id: crypto.randomUUID(),
    base: 1,
    operationId: crypto.randomUUID(),
    known: 123,
    changes: [],
    title: 'A'
  }
  const input = { id: current.id, draft: { ...draft, retry: true } }
  expect(v.parse(workContexts.saveDraft.input, input)).toEqual(input)
  expect(v.is(workContexts.saveDraft.input, { ...input, draft: { ...draft, retry: 1 } })).toBe(false)
})
