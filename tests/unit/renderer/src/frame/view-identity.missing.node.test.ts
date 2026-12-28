/** Leere Plätze und eigene Angaben beim Öffnen und Zeichnen (oberflaechen-architektur/23, A15). */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { draftView, fileView } from './leave-probe.testutil'
import { leavingHeld } from '@src/renderer/src/frame/held-contents'
import { single, withoutResolvedContent } from '@src/renderer/src/frame/layout'
import type { Frame } from '@src/renderer/src/frame/main-view'
import type { Tab } from '@src/renderer/src/frame/tabs'
import { identityOf, openingOf } from '@src/renderer/src/frame/view-identity'
import { lifeOf } from '@src/renderer/src/frame/view-lifetime'
import { registerViews } from '@src/renderer/src/frame/view-register'
import { readView, sameRead } from '@src/renderer/src/frame/view-showing'

const grid: Tab = { id: 1, kind: 'loose', view: { kind: 'grid' } }
const frame = (front: number, ...list: Tab[]): Frame => ({
  tabs: { list, front, next: 3, ...(list.some((tab) => tab.kind === 'workspace') && { workspace: 0 }) },
  paneCount: 2
})

describe('Ein gemerktes Feld ohne Ressource', () => {
  const file = fileView('files.text', '.md').view
  const views = registerViews([{ id: file.plugin, views: [file] }])
  const params = { path: 'a.md' }
  const target = { view: file.type, params }
  const content = { kind: 'file', ...params } as const
  const layout = { ...single('p1', content), durable: true as const }
  const empty: Tab = {
    id: 0,
    kind: 'workspace',
    view: { kind: 'open', layout: withoutResolvedContent(layout, 'p1') }
  }

  it('zeichnet die fehlende Datei weder vorn noch dahinter, behält sie aber für die Rückfrage', () => {
    const now = frame(0, empty, grid)
    expect(lifeOf(views, now, file, params)).toBe('gone')
    expect(lifeOf(views, frame(1, empty, grid), file, params)).toBe('gone')
    expect(openingOf(views, now, undefined, target)).toEqual({ fromRight: false })
    expect(leavingHeld(now, frame(1, grid))).toMatchObject([{ pane: 'p1', content }])
  })

  it('findet die wieder geöffnete Datei im anderen Tab trotz des leeren Felds vorn', () => {
    const shown: Tab = { id: 2, kind: 'kept', view: { kind: 'open', layout: single('p2', content) } }
    expect(openingOf(views, frame(0, empty, shown), undefined, target)).toEqual({
      tab: 2,
      pane: 'p2',
      fromRight: false
    })
  })
})

describe('Eigene Angaben der Identität', () => {
  const first = draftView('probe.first', {
    name: 'grid',
    params: v.unknown(),
    identity: { of: 'wahl', param: 'toString' }
  }).view
  const second = draftView('probe.second', {
    params: v.object({ id: v.unknown() }),
    identity: { of: 'wahl', param: 'id' }
  }).view
  const views = registerViews([{ id: 'probe', views: [first, second] }])
  const now = frame(1, grid)
  const target = (id: unknown) => ({ view: second.type, params: { id } })

  it('überspringt eine geerbte Methode und erkennt eine eigene Angabe auch beim Typwechsel', () => {
    expect(lifeOf(views, now, first, {})).toBe('drawn')
    expect(openingOf(views, now, undefined, { view: first.type })).toEqual({ tab: 1, fromRight: false })
    const right = { view: first.type, params: { toString: 'a' } }
    expect(openingOf(views, now, right, target('a'))).toEqual({ fromRight: true })
    expect(openingOf(views, now, right, target('b'))).toEqual({ fromRight: false })
  })

  it.each([
    ['Liste', () => ['x']],
    ['Menge', () => new Set(['x'])],
    ['Zuordnung', () => new Map([['x', 1]])],
    ['Datum', () => new Date(0)],
    ['Adresse', () => new URL('https://example.org')]
  ] as const)('unterscheidet eigene Datenfelder an einem Wert vom Typ %s', (_, make) => {
    const a = Object.assign(make(), { owner: 'a', scope: ['x'] })
    const again = Object.assign(make(), { scope: ['x'], owner: 'a' })
    const b = Object.assign(make(), { owner: 'b', scope: ['x'] })
    const read = (id: unknown) => readView(views, second.type, { id })
    const before = read(a)
    const after = read(b)
    expect(sameRead(before, read(again))).toBe(before)
    expect(sameRead(before, after)).toBe(after)
    expect(openingOf(views, now, target(a), target(again))).toEqual({ fromRight: true })
    expect(openingOf(views, now, target(a), target(b))).toEqual({ fromRight: false })
  })

  it('vergleicht auch ein Feld namens 01 und einen Datenwert namens toJSON', () => {
    const key = (extra: object) => identityOf(second, { id: Object.assign(['x', 'y'], extra) })
    expect(key({ '01': 'a' })).not.toBe(key({ '01': 'b' }))
    expect(key({ toJSON: 'a' })).not.toBe(key({ toJSON: 'b' }))
    expect(key({ toJSON: () => 'a' })).toBe(key({}))
  })
})
