// Ticket 83: Was eine eigene Seite unter einem Feldnamen meldet, kommt unverändert zurück, auch unter `prototype` und
// `constructor`: gemerkte Werte im nächsten Gast und nach einem Neustart, die Daten einer Folgeaktion beim Agenten.
// Einen nicht erlaubten Namen (`__proto__`, `_x`) nennt der Rahmen; der Rest der Nachricht bleibt. Geprüft vom Text der
// Bindung bis zum wieder gelesenen Stand.
import { describe, expect, it } from 'vitest'
import { ALLOWED, appFolder, appOver, I1, mainFolder, page, SPECIAL } from './answer-ids.testutil'

const content = {
  type: 'custom',
  html: '<h1>Seite</h1>',
  question: {
    id: 'wahl',
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' }
    ]
  }
}
const create = { requestKey: 'k-1', content }
/** Ein Objekt mit eigenen Feldern dieser Namen, auch `__proto__`, wie `JSON.parse` es baut. */
const fieldsOf = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, `zu ${name}`]))
const checkpoint = (state: object) => JSON.stringify({ v: 1, kind: 'checkpoint', checkpoint: state })
const request = (data: object) => JSON.stringify({ v: 1, kind: 'request', request: { action: 'weiter', ...data } })
const NAMES = [...ALLOWED, 'name']
const UNFIT = [...SPECIAL.filter((name) => !ALLOWED.includes(name)), '_x', 'böse key', '']

async function opened(folder = appFolder()) {
  const app = appOver(folder)
  expect(await app.call('create_interaction', create)).not.toHaveProperty('reason')
  return app
}

describe('Gemerkte Werte einer eigenen Seite (83)', () => {
  it('kommen unter jedem erlaubten Namen zurück, im nächsten Gast und nach einem Neustart', async () => {
    const folder = mainFolder()
    const id = appOver(folder).controller.interactionsOf('/projekt').at(-1)!.id
    const state = { step: 2, values: fieldsOf(NAMES), focus: 'prototype' }
    const app = appOver(folder)
    const tab = await app.guest(id, checkpoint(state))
    expect(app.frame.restoreOf(tab)).toEqual(state)
    expect(app.shown(id)).not.toHaveProperty('dropped')
    app.frame.dispose()

    const again = appOver(folder)
    expect(again.frame.restoreOf(await again.guest(id))).toEqual(state)
  })

  it('nennt jeden nicht erlaubten Namen und behält die übrigen Werte', async () => {
    const app = await opened()
    const tab = await app.guest(I1, checkpoint({ values: fieldsOf([...UNFIT, ...NAMES]) }))
    expect(app.frame.restoreOf(tab)).toEqual({ values: fieldsOf(NAMES) })
    expect(app.shown()?.dropped).toEqual({ names: UNFIT })
    expect(Object.getPrototypeOf(app.frame.restoreOf(tab)!.values)).toBe(Object.prototype)
  })

  it('nennt auch ein Feld neben step, values und focus; eine unpassende ID des Fokus kostet keinen Wert', async () => {
    const app = await opened()
    const tab = await app.guest(I1, checkpoint({ entwurf: 'Text', values: { name: 'Ada' }, focus: '_x' }))
    expect(app.frame.restoreOf(tab)).toEqual({ values: { name: 'Ada' } })
    expect(app.shown()?.dropped).toEqual({ names: ['entwurf'] })
  })
})

describe('Daten einer Folgeaktion (83)', () => {
  it('kommen unter jedem erlaubten Namen zum Agenten, auch nach einem Neustart', async () => {
    const folder = appFolder()
    const app = await opened(folder)
    const data = fieldsOf(NAMES)
    await app.guest(I1, request(data))
    expect(app.shown()?.proposal).toEqual({ action: 'weiter', data })
    expect(app.shown()).not.toHaveProperty('dropped')
    expect(app.confirm()).not.toHaveProperty('reason')
    app.frame.dispose()
    expect(await appOver(folder).payload()).toEqual({ action: 'weiter', data })
  })

  it('nennt jeden nicht erlaubten Namen, zeigt die Aktion mit dem Rest und sendet genau den', async () => {
    const app = await opened()
    await app.guest(I1, request(fieldsOf([...UNFIT, 'name'])))
    expect(app.shown()).toMatchObject({ proposal: { action: 'weiter', data: { name: 'zu name' } } })
    expect(app.shown()?.dropped).toEqual({ names: UNFIT })
    expect(app.confirm()).not.toHaveProperty('reason')
    expect(await app.payload()).toEqual({ action: 'weiter', data: { name: 'zu name' } })
  })
})

describe('Die Meldung zu nicht erlaubten Namen (83)', () => {
  it('stapelt nicht: Dieselben Namen melden nichts Neues, weitere kommen dazu', async () => {
    const app = await opened()
    await app.guest(I1)
    let changes = 0
    app.frame.onChange(() => (changes += 1))
    const same = checkpoint({ values: { _x: 1 } })
    await app.guest(I1, same, same, same)
    expect(app.shown()?.dropped).toEqual({ names: ['_x'] })
    expect(changes).toBe(1)
    await app.guest(I1, request({ _y: 1, _x: 2 }))
    expect(app.shown()?.dropped).toEqual({ names: ['_x', '_y'] })
  })

  it('begrenzt Länge und Zahl der Namen und zeigt keine Steuerzeichen', async () => {
    const app = await opened()
    await app.guest(I1, checkpoint({ values: { [`_${'🙂'.repeat(200)}`]: 1, '_a\u202E\nb': 1 } }))
    expect(app.shown()?.dropped).toEqual({ names: [`_${'🙂'.repeat(39)}…`, '_a\uFFFD\uFFFDb'] })
    await app.guest(I1, checkpoint({ values: fieldsOf(Array.from({ length: 60 }, (_, index) => `_${index}`)) }))
    const { names, more } = app.shown()!.dropped!
    expect(names).toHaveLength(8)
    expect(more).toBe(true)
    let changes = 0
    app.frame.onChange(() => (changes += 1))
    await app.guest(I1, checkpoint({ values: { _neu: 1 } }))
    expect(changes).toBe(0)
  })

  it('endet mit einer neuen Fassung der Seite', async () => {
    const app = await opened()
    await app.guest(I1, checkpoint({ values: { _x: 1 } }))
    const update = { requestKey: 'u-1', interactionId: 'i1', baseVersion: 1, content: { ...content, html: '<p>2</p>' } }
    expect(await app.call('update_interaction', update)).not.toHaveProperty('reason')
    expect(app.shown()).not.toHaveProperty('dropped')
    expect(await app.frame.open(page, I1)).toHaveProperty('tabId')
    expect(app.shown()).not.toHaveProperty('dropped')
  })

  it('nennt nichts, was gar keine Nachricht des SDK ist', async () => {
    const app = await opened()
    await app.guest(I1, JSON.stringify({ v: 2, kind: 'checkpoint', checkpoint: { values: { _x: 1 } } }), '{"_x":1}')
    expect(app.shown()).not.toHaveProperty('dropped')
  })
})
