import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { workflow } from '@src/shared/contract/workflow'
import { newTicketFields } from '@src/shared/workflow/new-ticket'

const schema = v.strictObject(newTicketFields)
const valid = { feature: 'karten', title: 'Eins', type: 'task', description: '' }

describe('newTicketFields (workflow-board/67)', () => {
  it.each([
    ['ein leeres Feature', { feature: '' }],
    ['ein zu langes Feature', { feature: 'f'.repeat(201) }],
    ['einen Titel nur aus Leerzeichen', { title: '  ' }],
    ['einen zu langen Titel', { title: 't'.repeat(201) }],
    ['eine Art mit Großbuchstaben', { type: 'Task' }],
    ['eine zu lange Beschreibung', { description: 'd'.repeat(5_001) }]
  ])('weist %s ab, im Vertrag des Fensters ebenso', (_name, wrong) => {
    expect(v.safeParse(schema, { ...valid, ...wrong }).success).toBe(false)
    expect(v.safeParse(workflow.createTicket.input, { ...valid, ...wrong }).success).toBe(false)
  })

  it('nur der Vertrag des Fensters nimmt null als Feature; fehlen darf es nirgends', () => {
    const { feature: _feature, ...without } = valid
    expect(v.safeParse(workflow.createTicket.input, { ...valid, feature: null }).success).toBe(true)
    expect(v.safeParse(schema, { ...valid, feature: null }).success).toBe(false)
    for (const one of [schema, workflow.createTicket.input]) expect(v.safeParse(one, without).success).toBe(false)
  })

  it('nimmt die Grenzen selbst an und kürzt den Titel um Leerraum, wie der Vertrag', () => {
    const input = { ...valid, title: ` ${'t'.repeat(200)} `, description: 'd'.repeat(5_000) }
    expect(v.parse(schema, input).title).toBe('t'.repeat(200))
    expect(v.parse(workflow.createTicket.input, input)).toEqual(v.parse(schema, input))
  })
})
