/**
 * Was zum Zeigen einer Ansicht gerechnet wird (oberflaechen-architektur/22): geprüfte Angaben, Titel und der Schritt zu
 * einem Ziel. Code der Erweiterung, der wirft, lässt nur seine Ansicht ausfallen.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import type { ViewPart } from '@src/renderer/src/frame/view-contract'
import { registerViews } from '@src/renderer/src/frame/view-register'
import {
  attentionOfNamed,
  failureKey,
  readView,
  sameRead,
  stepOf,
  titleOfView,
  titleOfNamed,
  typeOfNamed
} from '@src/renderer/src/frame/view-showing'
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

  it('der Schlüssel sieht auch, was JSON still wegließe: Set, Map und Zahlen ohne Ende', () => {
    const lists = v.object({
      ids: v.pipe(
        v.array(v.string()),
        v.transform((ids) => new Set(ids))
      ),
      names: v.optional(v.map(v.string(), v.object({ width: v.number() })))
    })
    const views = register(view('a', { params: lists }))
    const read = (ids: string[], width: number) =>
      readView(views, 'probe.a', { ids, names: new Map([['x', { width }]]) }) as { key: string }
    const first = read(['a'], 1)
    expect(read(['a'], 1).key).toBe(first.key)
    for (const other of [read(['a', 'b'], 1), read(['a'], 2), read(['a'], Infinity)]) {
      expect(other.key).not.toBe(first.key)
      expect(sameRead(first as never, other as never)).toBe(other)
    }
    expect(read(['a'], Infinity).key).not.toBe(read(['a'], -Infinity).key)
  })

  it('was sich nicht vergleichen lässt, ist keine Angabe, statt still beim alten Inhalt zu bleiben', () => {
    const anything = register(view('a', { params: v.object({ value: v.unknown() }) }))
    const read = (value: unknown) => readView(anything, 'probe.a', { value })
    for (const value of [() => 1, Symbol('a'), /a/, new (class Eigen {})(), { tief: [new WeakMap()] }])
      expect(read(value)).toMatchObject({ reason: 'invalid-params', error: expect.any(TypeError) })
    for (const value of [undefined, null, new Date(0), new URL('https://example.org'), Object.create(null)])
      expect(read(value)).toHaveProperty('key')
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

describe('sameRead und failureKey', () => {
  it('behält den Stand bei gleichen Angaben, auch das Objekt', () => {
    const views = register(view('a', { params: count }), view('b'))
    const first = readView(views, 'probe.a', { count: 2 })
    expect(sameRead(first, readView(views, 'probe.a', { count: 2 }))).toBe(first)
    const third = readView(views, 'probe.a', { count: 3 })
    expect(sameRead(first, third)).toBe(third)
    // Neu angemeldet, etwa beim Nachladen im Entwicklungslauf, ist es eine andere Ansicht.
    const anew = readView(register(view('a', { params: count })), 'probe.a', { count: 2 })
    expect(sameRead(first, anew)).toBe(anew)
  })

  it('unterscheidet Ausfälle nach Art und Angaben und wirft nie', () => {
    expect(failureKey('probe.a', { count: 'a' })).toBe(failureKey('probe.a', { count: 'a' }))
    expect(failureKey('probe.a', { count: 'a' })).not.toBe(failureKey('probe.a', { count: 'b' }))
    expect(failureKey('probe.a', { count: 1n })).toBe('probe.a')
    expect(failureKey('probe.a', { ids: new Set(['a']) })).not.toBe(failureKey('probe.a', { ids: new Set(['b']) }))
  })

  it('unterscheidet sie auch neben einer Funktion oder Klasse, die keine Daten sind', () => {
    const [cb, own] = [() => 1, new (class Own {})()]
    for (const extra of [{ cb }, { own }])
      expect(failureKey('probe.a', { count: 'a', ...extra })).not.toBe(failureKey('probe.a', { count: 'b', ...extra }))
    expect(failureKey('probe.a', { cb })).toBe(failureKey('probe.a', { cb: () => 2 }))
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

  it('ein leerer Titel zählt nicht', () => {
    expect(titleOfView(view('a', {}, { describe: () => ({ title: '' }) }), {}, m)).toBe('Art')
  })

  it('wirft takes, kennt das Register die Seite nicht, statt den Namen des Tabs scheitern zu lassen', () => {
    const takes = () => {
      throw boom
    }
    expect(titleOfNamed(register(view('a', { name: 'archive' }, { takes })), 'archive', m)).toBeUndefined()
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

  it('führt nicht zu einer anderen Ansicht, die sich den Namen teilt', () => {
    const views = register(
      view('a', { name: 'archive' }, { takes: () => true }),
      view('b', { name: 'archive' }, { takes: () => true })
    )
    expect(stepOf(views, { view: 'probe.a' })).toEqual({ type: 'page', kind: 'archive' })
    expect(stepOf(views, { view: 'probe.b' })).toBeUndefined()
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

it('ruft für den Hinweis einer abgeschalteten Ansicht weder Schema noch Auswahl oder Beschreibung auf', () => {
  const calls: string[] = []
  const params = v.pipe(
    v.object({}),
    v.transform((value) => {
      calls.push('Schema')
      return value
    })
  )
  const one = view(
    'a',
    { params },
    {
      takes() {
        calls.push('Auswahl')
        return true
      },
      describe() {
        calls.push('Beschreibung')
        return { title: 'Probe', attention: 'Offen' }
      }
    }
  )
  let active = false
  const views = registerViews([{ id: 'probe', views: [one] }], () => active)
  expect(attentionOfNamed(views, one.type, {})).toBe('')
  expect(calls).toEqual([])
  // Zum Verlassen bleibt der Typ auch beim Abschalten bekannt.
  expect(typeOfNamed(views, one.type, {})).toEqual({ type: one.type })
  active = true
  expect(attentionOfNamed(views, one.type, {})).toBe('Offen')
  expect(calls).toContain('Beschreibung')
})

it('liest jedes Feld der Angaben einmal und vergleicht den Wert vor toJSON', () => {
  const calls: string[] = []
  const one = new Date(1)
  const data = Object.defineProperty([null], '0', {
    get() {
      calls.push('Wert')
      return Object.assign(new Date(1), {
        toJSON() {
          calls.push('toJSON')
          return 'anders'
        }
      })
    }
  })
  const views = register(view('a', { params: v.unknown() }))
  const first = readView(views, 'probe.a', data)
  expect(calls).toEqual(['Wert'])
  expect(sameRead(first, readView(views, 'probe.a', [one]))).toBe(first)
})

it('erkennt einen Kreis, aber keinen in zwei Verweisen auf dieselben Angaben', () => {
  const views = register(view('a', { params: v.unknown() }))
  const shared = { first: new Date(7) }
  const both = readView(views, 'probe.a', [shared, shared])
  expect(both).toHaveProperty('key')
  expect(sameRead(both, readView(views, 'probe.a', [shared, { ...shared }]))).toBe(both)
  const cycle = new Set<unknown>()
  cycle.add(cycle)
  expect(readView(views, 'probe.a', cycle)).toMatchObject({ reason: 'invalid-params', error: expect.any(Error) })
  expect(failureKey('probe.a', cycle)).toBe('probe.a')
})

it.each(['Titel', 'Hinweis'])(
  'holt keinen %s von der abgeschalteten Ansicht oder einer anderen mit gleichem Namen',
  (kind) => {
    const calls: string[] = []
    let active = true
    const part = (id: string) => {
      const params = v.pipe(
        v.object({}),
        v.transform((value) => {
          calls.push(id + ' Schema')
          return value
        })
      )
      const one = view(
        id,
        { name: 'archive', params },
        {
          takes() {
            calls.push(id + ' Auswahl')
            return true
          },
          describe() {
            calls.push(id + ' Beschreibung')
            return { title: id, attention: id + ' offen' }
          }
        }
      )
      return { id, views: [{ ...one, plugin: id }] }
    }
    const views = registerViews([part('erste'), part('zweite')], (id) => active || id === 'zweite')
    const ask = () => (kind === 'Titel' ? titleOfNamed(views, 'archive', m) : attentionOfNamed(views, 'archive', {}))
    expect(ask()).toBe(kind === 'Titel' ? 'erste' : 'erste offen')
    active = false
    expect(typeOfNamed(views, 'archive', {})).toEqual({ type: 'probe.erste' })
    calls.length = 0
    expect(ask()).toBe(kind === 'Titel' ? undefined : '')
    expect(calls).toEqual([])
    active = true
    expect(ask()).toBe(kind === 'Titel' ? 'erste' : 'erste offen')
  }
)

it('verwirft Angaben mit einem Symbol als Feldnamen, statt das Feld still auszulassen', () => {
  const views = register(view('a', { params: v.unknown() }))
  const field = Symbol('nur hier')
  const params = { filter: { [field]: 'heute' } }
  expect(readView(views, 'probe.a', params)).toMatchObject({
    reason: 'invalid-params',
    error: expect.any(TypeError)
  })
  expect(failureKey('probe.a', params)).not.toBe(failureKey('probe.a', { filter: {} }))
})

it.each([
  ['Array', []],
  ['Menge', new Set()],
  ['Zuordnung', new Map()],
  ['Datum', new Date(0)],
  ['URL', new URL('https://example.org')]
] as const)('verwirft ein Symbolfeld am Wert %s vor dem Vergleich', (_, value) => {
  const views = register(view('a', { params: v.unknown() }))
  const params = { filter: value }
  const original = failureKey('probe.a', params)
  Object.assign(value, { [Symbol('nur hier')]: 'heute' })
  expect(readView(views, 'probe.a', params)).toMatchObject({
    reason: 'invalid-params',
    error: expect.any(TypeError)
  })
  expect(failureKey('probe.a', params)).not.toBe(original)
})
