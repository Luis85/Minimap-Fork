/**
 * Was zum Zeigen einer Ansicht gerechnet wird (oberflaechen-architektur/22): geprüfte Angaben, Titel und der Schritt zu
 * einem Ziel. Code der Erweiterung, der wirft, lässt nur seine Ansicht ausfallen.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import type { ViewPart } from '@src/renderer/src/frame/view-contract'
import { registerViews } from '@src/renderer/src/frame/view-register'
import { readView, stepOf, titleOfView, titleOfNamed, typeOfNamed } from '@src/renderer/src/frame/view-showing'
import { messagesFor } from '@src/shared/i18n'
import type { PluginView } from '@src/shared/plugins/define'

const boom = new Error('kaputt')
const load = async () => ({ default: {} })
const view = (name: string, spec: Partial<PluginView> = {}, part: Partial<ViewPart> = {}) => ({
  load,
  ...part,
  type: `probe.${name}`,
  plugin: 'probe',
  spec: { regions: ['main'], title: () => 'Art', stored: false, ...spec } as PluginView
})
const register = (...views: ReturnType<typeof view>[]) => registerViews([{ id: 'probe', views }])
const m = messagesFor('de')
const count = v.object({ count: v.number(), step: v.optional(v.number(), 1) })

describe('readView', () => {
  it('gibt die Ansicht mit dem Ergebnis des Schemas, nicht mit der Eingabe', () => {
    const read = readView(register(view('a', { params: count })), 'probe.a', { count: 2, fremd: true })
    expect(read).toMatchObject({ view: { type: 'probe.a' }, params: { count: 2, step: 1 } })
    expect(read).toHaveProperty('params', { count: 2, step: 1 })
  })

  it('der Schlüssel ist gleich, solange Typ und Angaben es sind', () => {
    const views = register(view('a', { params: count }))
    const keyOf = (params: unknown) => (readView(views, 'probe.a', params) as { key: string }).key
    expect(keyOf({ count: 2 })).toBe(keyOf({ count: 2, step: 1 }))
    expect(keyOf({ count: 2 })).not.toBe(keyOf({ count: 3 }))
  })

  it('unbekannte Art und ungültige Angaben sind zwei Gründe', () => {
    const views = register(view('a', { params: count }))
    expect(readView(views, 'probe.b', {})).toEqual({ reason: 'unknown-type' })
    expect(readView(views, 'probe.a', { count: 'zwei' })).toEqual({ reason: 'invalid-params' })
  })

  it('wirft das Schema oder sind die Angaben kein JSON, sind sie ungültig, und der Fehler steht dabei', () => {
    const throwing = v.pipe(
      v.object({}),
      v.check(() => {
        throw boom
      })
    )
    expect(readView(register(view('a', { params: throwing })), 'probe.a')).toEqual({
      reason: 'invalid-params',
      error: boom
    })
    const big = readView(register(view('a', { params: v.object({ n: v.bigint() }) })), 'probe.a', { n: 1n })
    expect(big).toMatchObject({ reason: 'invalid-params', error: expect.any(TypeError) })
  })
})

describe('typeOfNamed', () => {
  it('wirft takes, ist das ein Grund mit Fehler und keine Ausnahme', () => {
    const takes = () => {
      throw boom
    }
    const views = register(view('a', { name: 'session' }, { takes }))
    expect(() => views.typeOf('session', {})).toThrow(boom)
    expect(typeOfNamed(views, 'session', {})).toEqual({ reason: 'invalid-params', error: boom })
  })
})

describe('titleOfView und titleOfNamed', () => {
  it('nehmen describe, sonst den Namen der Art, auch wenn describe wirft', () => {
    const titled = view('a', { params: count }, { describe: () => ({ title: 'Mein Inhalt' }) })
    expect(titleOfView(titled, { count: 1 }, m)).toBe('Mein Inhalt')
    expect(titleOfView(view('b'), {}, m)).toBe('Art')
    const describeThrows = () => {
      throw boom
    }
    expect(titleOfView(view('c', {}, { describe: describeThrows }), {}, m)).toBe('Art')
  })

  it('finden die Seite unter ihrem gemerkten Namen; eine fremde kennt das Register nicht', () => {
    const views = register(
      view('a', { name: 'archive' }, { describe: () => ({ title: 'Archiv der Probe' }) }),
      view('b', { params: count }, { describe: () => ({ title: 'nie' }) })
    )
    expect(titleOfNamed(views, 'archive', m)).toBe('Archiv der Probe')
    // Die Seite braucht Angaben, die der Name allein nicht hat: Es bleibt beim Namen der Art.
    expect(titleOfNamed(views, 'probe.b', m)).toBe('Art')
    expect(titleOfNamed(views, 'ended', m)).toBeUndefined()
  })
})

describe('stepOf', () => {
  it('zeigt eine Seite unter ihrem gemerkten Namen, sonst unter der Typ-ID', () => {
    const views = register(view('a', { name: 'archive' }), view('b'))
    expect(stepOf(views, { view: 'probe.a' })).toEqual({ type: 'page', kind: 'archive' })
    expect(stepOf(views, { view: 'probe.b' })).toEqual({ type: 'page', kind: 'probe.b' })
  })

  it('kennt keinen Weg zu fremden Zielen, anderen Regionen und Seiten mit Angaben', () => {
    const views = register(view('a', { params: count }), view('b', { regions: ['left'] }), view('c', { name: 'costs' }))
    expect(stepOf(views, { view: 'probe.fehlt' })).toBeUndefined()
    expect(stepOf(views, { view: 'probe.a', params: { count: 1 } })).toBeUndefined()
    expect(stepOf(views, { view: 'probe.b' })).toBeUndefined()
    // `costs` ist eine Seite mit Umfang; ein Schritt ohne ihn gehört dem Ticket 27.
    expect(stepOf(views, { view: 'probe.c' })).toBeUndefined()
  })
})
