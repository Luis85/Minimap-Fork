// Ticket 83: Die Kennung eines Felds ist der Schlüssel seines Werts, im Entwurf wie in der Antwort. Ein neues Formular,
// dessen Eingabe dort verloren ginge, weist Minimap mit Pfad ab. Ein gespeichertes bleibt ausfüllbar: Der Wert kommt
// durch den Vertrag, den Speicher und einen Neustart zum Agenten, und ein Entwurf von main zeigt ihn wieder.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { interactionIdFrom } from '@src/shared/interactions/ids'
import { appOver, I1, mainFolder, page, SPECIAL, stored } from './answer-ids.testutil'

type Json = Record<string, unknown>

const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' }
]
/** Jede Feldart eines freien Formulars mit einem Wert, den ihr Baustein setzt. */
const FIELDS: readonly (readonly [kind: string, rest: Json, value: unknown])[] = [
  ['choice', { options }, 'b'],
  ['single', { options }, 'b'],
  ['many', { options }, ['a', 'b']],
  ['ranking', { items: options }, ['b', 'a']],
  ['slider', { min: 0, max: 10 }, 7],
  ['text', {}, 'Eigener Text'],
  ['plan', { items: options.map((option) => ({ ...option, minutes: 5 })) }, ['a']]
]
const leaf = (kind: string, id: string, rest: Json = {}) => ({ kind, id, label: 'Feld', ...rest })
const contentOf = (...children: Json[]) => ({ type: 'compose', title: 'Formular', children })
const other = leaf('text', 'daneben')
const inSteps = (field: Json, ids = ['eins', 'zwei']) => ({
  kind: 'steps',
  id: 'ablauf',
  steps: [
    { id: ids[0], label: 'Eins', children: [other] },
    { id: ids[1], label: 'Zwei', children: [field] }
  ]
})

describe('Formular: neue Fassungen (83)', () => {
  it.each(FIELDS)('%s: weist jede Kennung ab, unter der die Eingabe verloren ginge', async (kind, rest) => {
    for (const id of SPECIAL) {
      const create = (content: Json) => appOver().call('create_interaction', { requestKey: 'k-1', content })
      const at = (path: string) => ({ reason: 'invalid_input', path })
      const field = leaf(kind, id, rest)
      expect(await create(contentOf(other, field)), id).toMatchObject(at('/content/children/1/id'))
      expect(await create(contentOf(inSteps(field))), id).toMatchObject(at('/content/children/0/steps/1/children/0/id'))
    }
  })

  it('weist sie auch in einer neuen Fassung ab', async () => {
    const app = appOver()
    await app.call('create_interaction', { requestKey: 'k-1', content: contentOf(other) })
    for (const [index, id] of SPECIAL.entries()) {
      const content = contentOf(other, leaf('text', id))
      const update = { requestKey: `u-${index}`, interactionId: 'i1', baseVersion: 1, content }
      expect(await app.call('update_interaction', update), id).toMatchObject({
        reason: 'invalid_input',
        path: '/content/children/1/id'
      })
    }
  })

  it('lässt prototype zu, wo die Kennung kein Schlüssel ist: als Schritt und als Option', async () => {
    const named = [{ id: 'prototype', label: 'Prototyp' }, ...options]
    const content = contentOf(inSteps(leaf('choice', 'wahl', { options: named }), ['prototype', 'zwei']))
    const app = appOver()
    expect(await app.call('create_interaction', { requestKey: 'k-1', content })).not.toHaveProperty('reason')
    app.select({ leafId: 'daneben', value: 'Text' })
    app.select({ leafId: 'wahl', value: 'prototype' })
    expect(app.send({ values: { daneben: 'Text', wahl: 'prototype' } })).not.toHaveProperty('reason')
    expect(await app.payload()).toEqual({ daneben: 'Text', wahl: 'prototype' })
  })
})

describe('Gespeichertes Formular (83)', () => {
  it.each(FIELDS)('%s: der Wert übersteht Neustart, Senden und Übergabe', async (kind, rest, value) => {
    for (const id of ['prototype', 'gewoehnlich']) {
      const folder = await stored(contentOf(other), contentOf(leaf(kind, id, rest), other))
      const app = appOver(folder)
      expect(app.shown()).not.toHaveProperty('values')
      expect(app.select({ leafId: id, value }), id).not.toHaveProperty('reason')
      app.frame.dispose()

      const again = appOver(folder)
      expect(again.shown()?.values, id).toEqual({ [id]: value })
      again.select({ leafId: 'daneben', value: 'Text' })
      const values = { [id]: value, daneben: 'Text' }
      // Eine Freigabe zum Mitlesen nennt dem Agenten den Wert unter derselben Kennung.
      expect(again.frame.release(page, I1, { version: 1, fields: [id] })).not.toHaveProperty('reason')
      const interaction = again.controller.book().interactions[I1]!
      expect(again.live.stateOf(interaction)).toEqual({ version: 1, fields: { [id]: value } })
      expect(again.send({ values }), id).not.toHaveProperty('reason')
      again.frame.dispose()

      const after = appOver(folder)
      expect(after.shown()?.sent, id).toEqual({ kind: 'answer', values, delivery: 'stored' })
      expect(await after.payload(), id).toEqual(values)
    }
  })

  it('zeigt den Wert zu prototype aus einem Entwurf, den main schrieb, und sendet ihn', async () => {
    const values = { prototype: 'Klickbar, ohne Daten', wahl: 'b' }
    const folder = mainFolder()
    const file: unknown = JSON.parse(readFileSync(join(folder, 'interactions.json'), 'utf8'))
    expect(file).toMatchObject({
      environments: {
        '/projekt': {
          interactions: { i1: { revisions: [{ view: { branches: { active: { values: { answers: { values } } } } } }] } }
        }
      }
    })
    const app = appOver(folder)
    const id = interactionIdFrom('i1')!
    expect(app.shown(id)?.values).toEqual(values)
    expect(await app.frame.open(page, id)).toEqual({ local: true })
    expect(app.send({ values }, id)).not.toHaveProperty('reason')
    expect(await app.payload('i1')).toEqual(values)
  })

  it('zeigt auch die gesendete Antwort einer Fragerunde zum Schritt prototype', async () => {
    const steps = (id: string) => ({ type: 'grilling', steps: [{ id, question: 'Welcher?', options }] })
    const app = appOver(await stored(steps('eins'), steps('prototype')))
    app.select({ grilling: { op: 'choose', stepId: 'prototype', optionId: 'b' } })
    app.select({ grilling: { op: 'next', stepId: 'prototype' } })
    app.send({ answers: [{ stepId: 'prototype', optionId: 'b' }] })
    expect(app.shown()?.sent?.values).toEqual({ prototype: 'b' })
  })
})
