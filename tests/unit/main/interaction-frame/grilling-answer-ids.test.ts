// Ticket 83: Die Kennung eines Schritts ist der Schlüssel seines Zweigs im Entwurf der Fragerunde. Eine neue Runde,
// deren Antwort dort verloren ginge, weist Minimap mit Pfad ab; eine gespeicherte läuft weiter, und jede Antwort samt
// eigenem Text und Kommentar bleibt über Vertrag, Speicher, Neustart und Übergabe an den Agenten erhalten.
import { describe, expect, it } from 'vitest'
import { interactionIdFrom } from '@src/shared/interactions/ids'
import { grillingFrameSchema } from '@src/shared/interactions/quick/grilling-steps'
import { roundOf } from '@src/shared/interactions/quick/grilling-round'
import * as v from 'valibot'
import { appOver, I1, mainFolder, page, SPECIAL, stored } from './answer-ids.testutil'

const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' }
]
const contentOf = (...ids: string[]) => ({
  type: 'grilling',
  title: 'Runde',
  steps: ids.map((id) => ({ id, question: `Was gilt bei ${id}?`, options }))
})

type App = ReturnType<typeof appOver>
const op = (app: App, grilling: Record<string, unknown>, id = I1) =>
  expect(app.select({ grilling }, id)).not.toHaveProperty('reason')
/** Die Antworten, die die Vorschau zeigt; genau sie sendet das Fenster. */
const answersOf = (app: App, id = I1) => {
  const item = app.shown(id)!
  return roundOf(v.parse(grillingFrameSchema, item.grilling), item.round!).answers
}

describe('Fragerunde: neue Fassungen (83)', () => {
  it('weist beim Anlegen jede Kennung ab, unter der die Antwort verloren ginge, an jeder Stelle', async () => {
    for (const id of SPECIAL) {
      const create = (content: object) => appOver().call('create_interaction', { requestKey: 'k-1', content })
      const refused = { reason: 'invalid_input', path: '/content/steps/0/id' }
      expect(await create(contentOf(id, 'b')), id).toMatchObject(refused)
      expect(await create(contentOf('a', id)), id).toMatchObject({ ...refused, path: '/content/steps/1/id' })
    }
  })

  it('weist sie in einer neuen Fassung ab, auch über eine Teilersetzung kommt keine hinein', async () => {
    const app = appOver()
    await app.call('create_interaction', { requestKey: 'k-1', content: contentOf('eins', 'zwei') })
    const base = { interactionId: 'i1', baseVersion: 1 }
    for (const [index, id] of SPECIAL.entries()) {
      const whole = { requestKey: `u-${index}`, ...base, content: contentOf(id, 'b') }
      const refused = { reason: 'invalid_input', path: '/content/steps/0/id' }
      expect(await app.call('update_interaction', whole), id).toMatchObject(refused)
      // Eine Teilersetzung behält die Kennung ihres Schritts; umbenennen kann sie ihn nie.
      const sections = [{ sectionId: 'eins', content: contentOf(id).steps[0] }]
      const part = await app.call('update_interaction', { requestKey: `t-${index}`, ...base, sections })
      expect(part, id).toMatchObject({ reason: 'invalid_input', path: '/sections/0/content/id' })
    }
  })

  it('lässt solche Namen als Option zu: Sie sind Werte, nie Schlüssel einer Antwort', async () => {
    const named = [
      { id: 'constructor', label: 'A' },
      { id: 'prototype', label: 'B' }
    ]
    const app = appOver()
    const content = { type: 'grilling', steps: [{ id: 'a', question: 'Welche?', options: named }] }
    expect(await app.call('create_interaction', { requestKey: 'k-1', content })).not.toHaveProperty('reason')
    op(app, { op: 'choose', stepId: 'a', optionId: 'constructor' })
    op(app, { op: 'next', stepId: 'a' })
    expect(app.send({ answers: answersOf(app) })).not.toHaveProperty('reason')
    expect(await app.payload()).toEqual({ answers: [{ stepId: 'a', optionId: 'constructor' }] })
  })
})

describe('Gespeicherte Fragerunde (83)', () => {
  it.each(['prototype', 'gewoehnlich'])('%s: jede Antwort übersteht Neustart, Senden und Übergabe', async (id) => {
    const folder = await stored(contentOf('a', 'b'), contentOf(id, 'b'))
    const app = appOver(folder)
    op(app, { op: 'own', stepId: id, text: 'Eigener Text' })
    op(app, { op: 'comment', stepId: id, text: 'Mit Kommentar' })
    op(app, { op: 'next', stepId: id })
    app.frame.dispose()

    const again = appOver(folder)
    expect(answersOf(again)).toEqual([{ stepId: id, text: 'Eigener Text', comment: 'Mit Kommentar' }])
    op(again, { op: 'choose', stepId: 'b', optionId: 'a' })
    op(again, { op: 'next', stepId: 'b' })
    expect(again.send({ answers: answersOf(again) })).not.toHaveProperty('reason')
    again.frame.dispose()

    const after = appOver(folder)
    expect(after.shown()?.sent).toMatchObject({ kind: 'answer', delivery: 'stored' })
    expect(await after.payload()).toEqual({
      answers: [
        { stepId: id, text: 'Eigener Text', comment: 'Mit Kommentar' },
        { stepId: 'b', optionId: 'a' }
      ]
    })
  })

  it('öffnet die Runde, die main mit dem Schritt prototype anlegte, und behält die neue Antwort', async () => {
    const folder = mainFolder()
    const id = interactionIdFrom('i2')!
    const app = appOver(folder)
    expect(await app.frame.open(page, id)).toEqual({ local: true })
    expect(answersOf(app, id)).toEqual([{ stepId: 'wahl', optionId: 'b' }])
    op(app, { op: 'choose', stepId: 'prototype', optionId: 'a' }, id)
    op(app, { op: 'next', stepId: 'prototype' }, id)
    app.frame.dispose()

    const again = appOver(folder)
    const answers = [
      { stepId: 'prototype', optionId: 'a' },
      { stepId: 'wahl', optionId: 'b' }
    ]
    expect(answersOf(again, id)).toEqual(answers)
    expect(again.send({ answers }, id)).not.toHaveProperty('reason')
    expect(await again.payload('i2')).toEqual({ answers })
  })
})
