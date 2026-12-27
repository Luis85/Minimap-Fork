// Ticket 83: Die Kennung der Frage einer eigenen Seite ist der Schlüssel ihrer Antwort. Eine neue Frage, deren Antwort
// unter dieser Kennung verloren ginge, weist Minimap mit Pfad ab; eine gespeicherte bleibt beantwortbar, und Auswahl
// wie Antwort bleiben über Vertrag, Speicher, Neustart, Agent und wartenden Workflow hinweg erhalten.
import { describe, expect, it } from 'vitest'
import { decisionVerdict } from '@src/shared/interactions/decision-release'
import { interactionIdFrom } from '@src/shared/interactions/ids'
import { ALLOWED, appOver, I1, mainFolder, SPECIAL, stored, T0 } from './answer-ids.testutil'

const contentOf = (id: string) => ({
  type: 'custom',
  html: '<h1>Seite</h1>',
  question: {
    id,
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' }
    ]
  }
})
const pick = (questionId: string) =>
  JSON.stringify({ v: 1, kind: 'selection', selection: { questionId, optionIds: ['b'] } })
const refused = { reason: 'invalid_input', path: '/content/question/id' }

/** Ohne Nutzschema und mit einem, das die Kennung nicht nennt: Beide sagten bisher nichts zur Kennung. */
const SCHEMAS = [
  ['ohne Nutzschema', {}],
  ['mit offenem Nutzschema', { schema: { type: 'object' } }]
] as const

describe.each(SCHEMAS)('Frage einer eigenen Seite, %s: neue Fassungen (83)', (_name, extra) => {
  it('weist beim Anlegen jede Kennung ab, unter der die Antwort verloren ginge', async () => {
    for (const id of SPECIAL) {
      const made = await appOver().call('create_interaction', { requestKey: 'k-1', content: contentOf(id), ...extra })
      expect(made, id).toMatchObject(refused)
    }
  })

  it('weist sie auch in einer neuen Fassung ab', async () => {
    const app = appOver()
    await app.call('create_interaction', { requestKey: 'k-1', content: contentOf('wahl'), ...extra })
    for (const [index, id] of SPECIAL.entries()) {
      const input = { requestKey: `u-${index}`, interactionId: 'i1', baseVersion: 1, content: contentOf(id) }
      expect(await app.call('update_interaction', input), id).toMatchObject(refused)
    }
  })

  it('bringt die Antwort unter einer gewöhnlichen Kennung unverändert zum Agenten, auch nach neuer Fassung', async () => {
    const app = appOver()
    await app.call('create_interaction', { requestKey: 'k-1', content: contentOf('wahl'), ...extra })
    const input = { requestKey: 'u-1', interactionId: 'i1', baseVersion: 1, content: contentOf('stand') }
    expect(await app.call('update_interaction', input)).not.toHaveProperty('reason')
    await app.guest(I1, pick('stand'))
    expect(app.send({ optionId: 'b', version: 2 })).not.toHaveProperty('reason')
    expect(await app.payload()).toEqual({ stand: 'b' })
  })
})

describe('Gespeicherte Frage einer eigenen Seite (83)', () => {
  it('nennt die Regel, wenn das Muster der Kennung stimmt', async () => {
    const made = await appOver().call('create_interaction', { requestKey: 'k-1', content: contentOf('prototype') })
    expect(made).toEqual({ ...refused, rule: 'invalid_value' })
  })

  it.each([...ALLOWED, 'gewoehnlich'])('%s: Auswahl und Antwort überstehen Neustart und Übergabe', async (id) => {
    const folder = await stored(contentOf('wahl'), contentOf(id))
    const app = appOver(folder)
    expect(app.shown()).toMatchObject({ question: { id } })
    expect(app.shown()).not.toHaveProperty('draft')
    await app.guest(I1, pick(id))
    app.frame.dispose()

    const again = appOver(folder)
    expect(again.shown()).toMatchObject({ draft: 'b' })
    await again.guest(I1)
    expect(again.send({ optionId: 'b' })).not.toHaveProperty('reason')
    again.frame.dispose()

    const after = appOver(folder)
    expect(after.shown()?.sent).toEqual({ kind: 'answer', optionId: 'b', delivery: 'stored' })
    expect(await after.payload()).toEqual({ [id]: 'b' })
    // Ein Workflow, der auf diese Antwort wartet, sieht sie.
    const verdict = decisionVerdict(after.controller.book().interactions[I1], { field: id, values: ['b'] }, T0)
    expect(verdict).toMatchObject({ kind: 'released' })
  })

  it('beantwortet die Frage, die main mit der Kennung prototype anlegte', async () => {
    const app = appOver(mainFolder())
    const id = interactionIdFrom('i3')!
    expect(app.shown(id)).toMatchObject({ question: { id: 'prototype' }, state: 'pending' })
    await app.guest(id, pick('prototype'))
    expect(app.send({ optionId: 'b' }, id)).not.toHaveProperty('reason')
    expect(await app.payload('i3')).toEqual({ prototype: 'b' })
  })
})
