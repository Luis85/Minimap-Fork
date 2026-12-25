// Gespeicherte Stände (agent-driven-interactions/06): Interaktion und Ansicht werden wie fremde Daten gelesen.
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { EMPTY_VIEW, readCheckpointView, readStoredInteraction } from '@src/shared/interactions/checkpoint'
import { localIdSchema } from '@src/shared/interactions/ids'
import { readNewContent } from '@src/shared/interactions/interaction'
import { submitResponse } from '@src/shared/interactions/responses'
import { ok, opened, T0 } from './interactions.testutil'

const roundTrip = (value: unknown): unknown => JSON.parse(JSON.stringify(value))
const answered = () =>
  ok(submitResponse(opened(), { eventId: 'e1', version: 1, kind: 'answer', payload: { optionId: 'pilot' } }, T0))
    .interaction

describe('readStoredInteraction', () => {
  it('liest eine gespeicherte Interaktion mit Ereignissen unverändert zurück', () => {
    const interaction = answered()
    expect(readStoredInteraction(roundTrip(interaction))).toEqual(interaction)
  })

  it('weist eine Lücke in den Sequenzen, ein fremdes Ereignis und eine zu weite Bestätigung ab', () => {
    const interaction = answered()
    const [event] = interaction.events
    expect(readStoredInteraction({ ...interaction, events: [{ ...event, sequence: 2 }] })).toBeUndefined()
    expect(readStoredInteraction({ ...interaction, events: [{ ...event, interactionId: 'i8' }] })).toBeUndefined()
    expect(readStoredInteraction({ ...interaction, acknowledged: 2 })).toBeUndefined()
  })

  it('weist unbekannte Felder und einen unbekannten Zustand ab', () => {
    expect(readStoredInteraction({ ...opened(), heap: {} })).toBeUndefined()
    expect(readStoredInteraction({ ...opened(), state: 'draft' })).toBeUndefined()
  })
})

describe('readCheckpointView', () => {
  it('hält aktive und inaktive Zweige, Versuch und Berichtsauswahl als eigene Felder', () => {
    const view = {
      step: 's2',
      branches: {
        active: { a: { answers: { x: 1 }, confirmed: true } },
        inactive: { b: { answers: {}, confirmed: false } }
      },
      attempt: {
        attemptId: 'try-1',
        quizVersion: 1,
        keyFingerprint: 'k.1.2',
        order: ['q2', 'q1'],
        hints: [],
        answers: {}
      },
      report: { revision: 3, selected: ['f1'], annotations: { f1: 'prüfen' } }
    }
    expect(readCheckpointView(roundTrip(view))).toEqual(view)
    expect(readCheckpointView(EMPTY_VIEW)).toEqual(EMPTY_VIEW)
  })

  it('behält die Anmerkung zu jedem Befund, den ein Bericht tragen darf, auch zu prototype und constructor (83)', () => {
    const members = Object.getOwnPropertyNames(Object.prototype)
    const names = [...members, 'prototype', 'f-1'].filter((name) => v.is(localIdSchema, name))
    const findings = names.map((id) => ({ id, text: id, unverified: true }))
    // Der Bericht selbst nimmt jede dieser Kennungen an.
    expect(readNewContent({ type: 'report', title: 'Stand', revision: 'r1', findings })).toHaveProperty('content')
    const annotations = Object.fromEntries(names.map((name) => [name, `zu ${name}`]))
    const view = { ...EMPTY_VIEW, report: { revision: 1, selected: names, annotations } }
    expect(readCheckpointView(roundTrip(view))).toEqual(view)
  })

  it('weist einen Zweig ab, der zugleich aktiv und inaktiv ist', () => {
    const branch = { answers: {}, confirmed: false }
    expect(readCheckpointView({ branches: { active: { a: branch }, inactive: { a: branch } } })).toBeUndefined()
  })

  it('übernimmt keinen privaten Zwischenstand neben den bekannten Feldern', () => {
    expect(readCheckpointView({ ...EMPTY_VIEW, guestHeap: { cursor: 4 } })).toBeUndefined()
  })
})
