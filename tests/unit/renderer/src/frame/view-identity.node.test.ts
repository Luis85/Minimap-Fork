/** Welcher Inhalt derselbe ist, wer ihn zeigt und wohin das Öffnen führt (oberflaechen-architektur/23, A15). */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { draftView, fileView } from './leave-probe.testutil'
import { single, split } from '@src/renderer/src/frame/layout'
import type { Frame } from '@src/renderer/src/frame/main-view'
import { homeOf, identityOf, openingOf } from '@src/renderer/src/frame/view-identity'
import { registerViews, type RegisteredView } from '@src/renderer/src/frame/view-register'
import type { View } from '@src/renderer/src/frame/view-history'
import { lifeOf } from '@src/renderer/src/frame/view-lifetime'
import { readView, sameRead } from '@src/renderer/src/frame/view-showing'
import { sid } from '@tests/fakes/session-id'

const session = {
  regions: ['pane', 'right'] as const,
  params: v.object({ id: v.string(), reading: v.optional(v.boolean()) }),
  identity: { of: 'session', param: 'id' }
}
const terminal = draftView('sessions.terminal', { ...session, name: 'session' })
const chat = draftView('chat.chat', session)
const files = fileView('files.text', '.md')
const page = draftView('probe.a')
const register = registerViews([terminal, chat, files, page].map(({ view }) => ({ id: view.plugin, views: [view] })))
const inPane = { kind: 'session' as const, id: sid('s1'), reading: false }
const frame = (front: number, ...views: View[]): Frame => ({
  tabs: { list: views.map((view, id) => ({ id, kind: 'loose' as const, view })), front, next: views.length },
  paneCount: 0
})
const opened = (layout = single('p1', inPane)): View => ({ kind: 'open', layout })
const grid: View = { kind: 'grid' }

describe('identityOf', () => {
  it('Terminal und Chat derselben Session sind ein Inhalt, zwei Sessions zwei', () => {
    expect(identityOf(terminal.view, { id: 's1', reading: true })).toBe(identityOf(chat.view, { id: 's1' }))
    expect(identityOf(chat.view, { id: 's1' })).not.toBe(identityOf(chat.view, { id: 's2' }))
  })

  it('zählt auch, was JSON still wegließe: `Set`, `Map` und Zahlen ohne Ende, wie der Schlüssel von `ViewHost`', () => {
    const of = (view: RegisteredView, id: unknown) => identityOf(view, { id })
    for (const view of [files.view, chat.view]) {
      expect(of(view, new Set(['a']))).toBe(of(view, new Set(['a'])))
      expect(of(view, new Set(['a']))).not.toBe(of(view, new Set(['b'])))
      expect(of(view, new Map([['a', 1]]))).not.toBe(of(view, new Map([['a', 2]])))
      expect(of(view, Infinity)).not.toBe(of(view, -Infinity))
    }
  })

  it('ohne `identity` und ohne ihre Angabe zählt die Ansicht mit allen Angaben', () => {
    expect(identityOf(files.view, { path: 'a.md' })).toBe(identityOf(files.view, { path: 'a.md' }))
    expect(identityOf(files.view, { path: 'a.md' })).not.toBe(identityOf(files.view, { path: 'b.md' }))
    expect(identityOf(chat.view, {})).not.toBe(identityOf(terminal.view, {}))
    expect(identityOf(chat.view, undefined)).not.toBe(identityOf(terminal.view, undefined))
  })
})

describe('Verschiedene Inhalte am selben Platz', () => {
  const view = draftView('probe.wahl', {
    params: v.object({ id: v.unknown() }),
    identity: { of: 'wahl', param: 'id' }
  }).view
  const views = registerViews([{ id: 'probe', views: [view] }])
  const read = (id: unknown) => readView(views, view.type, { id })

  it.each([
    ['Set', new Set(['a']), { set: ['a'] }],
    ['Map', new Map([['k', 1]]), { map: [['k', 1]] }],
    ['Zahl', Infinity, { number: 'Infinity' }],
    ['leerer Wert', [undefined], [null]],
    ['Datum', new Date(0), new Date(0).toISOString()],
    [
      'Datum aus einem Getter',
      Object.defineProperty([null], '0', { get: () => new Date(0) }),
      [new Date(0).toISOString()]
    ],
    [
      'Datum mit eigenem toJSON',
      Object.assign(new Date(0), { toJSON: () => 'gleich' }),
      Object.assign(new Date(1), { toJSON: () => 'gleich' })
    ],
    ['Adresse', new URL('https://example.org'), 'https://example.org/'],
    ['Minusnull', -0, 0],
    ['Lücke', Array<unknown>(1), [undefined]],
    ['verschachteltes Datum', new Map([['a', new Date(0)]]), new Map([['a', new Date(0).toISOString()]])],
    ['verschachtelt', { wert: new Set(['a']) }, { wert: { set: ['a'] } }]
  ] as const)('verwechselt %s nicht mit gewöhnlichen Angaben', (_name, first, next) => {
    const now = frame(0, { kind: view.type, id: first } as unknown as View)
    const target = { view: view.type, params: { id: next } }
    expect(lifeOf(views, now, view, { id: first })).toBe('drawn')
    expect(openingOf(views, now, undefined, target)).toEqual({ fromRight: false })
    expect(lifeOf(views, now, view, target.params)).toBe('gone')
    const after = read(next)
    expect(sameRead(read(first), after)).toBe(after)
  })

  it('erkennt dieselben Felder bei einer anderen Reihenfolge wieder', () => {
    const first = read({ sitzung: 'a', wahl: 3 })
    expect(sameRead(first, read({ wahl: 3, sitzung: 'a' }))).toBe(first)
  })
})

describe('homeOf', () => {
  it('melden sich drei Plätze zugleich, gilt rechte Leiste vor Feld vor Kachel', () => {
    const claims = [{ region: 'nested' }, { region: 'pane' }, { region: 'right' }] as const
    expect(homeOf(claims)).toBe(claims[2])
    expect(homeOf(claims.slice(0, 2))).toBe(claims[1])
    expect(homeOf(claims.slice(0, 1))).toBe(claims[0])
    expect(homeOf([])).toBeUndefined()
  })

  it('ein verdeckter Platz meldet sich nicht; unter gleichen gilt der erste', () => {
    const claims = [
      { region: 'right', hidden: true },
      { region: 'pane', at: 1 },
      { region: 'pane', at: 2 }
    ] as const
    expect(homeOf(claims)).toBe(claims[1])
  })
})

describe('openingOf', () => {
  it('zweimal dasselbe öffnen führt zum bestehenden Feld, auch in einem Tab dahinter', () => {
    const now = frame(1, opened(single('p1', { kind: 'file', path: 'a.md' })), grid)
    const target = { view: 'files.text', params: { path: 'a.md' } }
    expect(openingOf(register, now, undefined, target)).toEqual({ tab: 0, pane: 'p1', fromRight: false })
    expect(openingOf(register, now, undefined, { ...target, params: { path: 'b.md' } })).toEqual({ fromRight: false })
  })

  it('macht das Schema aus den Angaben ein `Set`, führt eine andere Auswahl nicht zur bestehenden', () => {
    const ids = v.pipe(
      v.array(v.string()),
      v.transform((all) => new Set(all))
    )
    const picked = draftView('probe.picked', { params: v.object({ ids }) }).view
    const all = registerViews([{ id: 'probe', views: [picked] }])
    const now = frame(0, { kind: 'probe.picked', ids: ['a'] } as unknown as View)
    const opening = (id: string) => openingOf(all, now, undefined, { view: 'probe.picked', params: { ids: [id] } })
    expect(opening('a')).toEqual({ tab: 0, fromRight: false })
    expect(opening('b')).toEqual({ fromRight: false })
  })

  it('auch über eine andere Ansicht derselben Session', () => {
    const now = frame(0, opened())
    const target = { view: 'chat.chat', params: { id: sid('s1') } }
    expect(openingOf(register, now, undefined, target)).toEqual({ tab: 0, pane: 'p1', fromRight: false })
  })

  it('steht der Inhalt rechts, holt ihn das Öffnen dort heraus', () => {
    const right = { view: 'chat.chat', params: { id: sid('s1') } }
    const target = { view: 'sessions.terminal', params: { id: sid('s1') } }
    expect(openingOf(register, frame(0, grid), right, target)).toEqual({ fromRight: true })
  })

  it('der vordere Tab geht vor, eine Seite führt zu ihrem Tab, ein Unbekanntes nirgendhin', () => {
    const both = split(single('p1', { kind: 'file', path: 'a.md' }), 'p1', 'right', 'p2', inPane)
    const now = frame(1, opened(single('p9', inPane)), opened(both), { kind: 'probe.a' } as unknown as View)
    const target = { view: 'sessions.terminal', params: { id: sid('s1') } }
    expect(openingOf(register, now, undefined, target)).toMatchObject({ tab: 1, pane: 'p2' })
    expect(openingOf(register, now, undefined, { view: 'probe.a' })).toEqual({ tab: 2, fromRight: false })
    expect(openingOf(register, now, undefined, { view: 'fremd.a' })).toBeUndefined()
  })

  it('ein Feld unter einem Overlay ist ein Platz, das Board hinter „◀“ keiner', () => {
    const overlay: View = {
      kind: 'open',
      layout: single('p2', { kind: 'file', path: 'a.md' }),
      overlay: { under: opened() },
      via: { kind: 'features' }
    } as View
    const board = draftView('board.features', { name: 'features' })
    const all = registerViews([terminal, files, board].map(({ view }) => ({ id: view.plugin, views: [view] })))
    const now = frame(0, overlay)
    const session = { view: 'sessions.terminal', params: { id: sid('s1') } }
    expect(openingOf(all, now, undefined, session)).toEqual({ tab: 0, pane: 'p1', fromRight: false })
    expect(openingOf(all, now, undefined, { view: 'board.features' })).toEqual({ fromRight: false })
  })
})
