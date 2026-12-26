/** Was von einer Ansicht lebt, wenn ein anderer Tab vorn steht (oberflaechen-architektur/23, A15, ADR 0049). */
import { describe, expect, it } from 'vitest'
import * as v from 'valibot'
import { draftView, fileView } from './leave-probe.testutil'
import { single } from '@src/renderer/src/frame/layout'
import type { Frame } from '@src/renderer/src/frame/main-view'
import { lifeOf } from '@src/renderer/src/frame/view-lifetime'
import { registerViews, type RegisteredView } from '@src/renderer/src/frame/view-register'
import type { View } from '@src/renderer/src/frame/view-history'
import { sid } from '@tests/fakes/session-id'

const opened = (path: string): View => ({ kind: 'open', layout: single('p1', { kind: 'file', path }) })
/** Drei Workspace-Tabs mit a, b und c; b war zuletzt vorn, davor steht jetzt `front`. */
const frame = (front: number, workspace = 1): Frame => ({
  tabs: {
    list: ['a.probe', 'b.probe', 'c.probe'].map((path, id) => ({ id, kind: 'workspace' as const, view: opened(path) })),
    front,
    next: 3,
    workspace
  },
  paneCount: 3
})
const base = fileView('probe.files', '.probe').view
const mounted = (kept?: RegisteredView['kept']): RegisteredView => ({
  ...base,
  spec: { ...base.spec, keep: 'mounted' },
  ...(kept && { kept })
})
const livesOf = (view: RegisteredView, now: Frame) =>
  ['a.probe', 'b.probe', 'c.probe'].map((path) =>
    lifeOf(registerViews([{ id: 'probe', views: [view] }]), now, view, { path })
  )

/** Vorn steht eine Seite in einem losen Tab; dahinter bleibt der zuletzt gezeigte Workspace-Tab montiert. */
const behindPage: Frame = {
  ...frame(9),
  tabs: { ...frame(9).tabs, list: [...frame(9).tabs.list, { id: 9, kind: 'loose', view: { kind: 'grid' } }] }
}

describe('lifeOf', () => {
  it('gezeichnet sind der vordere Tab und, verdeckt, der zuletzt gezeigte Workspace-Tab; ohne Wunsch geht der Rest', () => {
    expect(livesOf(base, frame(2, 2))).toEqual(['gone', 'gone', 'drawn'])
    expect(livesOf(base, behindPage)).toEqual(['gone', 'hidden', 'gone'])
  })

  it('der Wunsch zeichnet keinen Tab mehr: Was `kept` nennt, bleibt geparkt, sonst nichts', () => {
    const view = mounted(() => [{ params: { path: 'a.probe' } }])
    expect(livesOf(view, frame(2, 2))).toEqual(['parked', 'gone', 'drawn'])
    expect(livesOf(view, behindPage)).toEqual(['parked', 'hidden', 'gone'])
    expect(livesOf(mounted(), behindPage)).toEqual(['gone', 'hidden', 'gone'])
  })

  it('`kept` ohne den Wunsch zählt nicht; wirft es, bleibt die Arbeit', () => {
    const kept = () => [{ params: { path: 'a.probe' } }]
    expect(livesOf({ ...base, kept }, frame(2, 2))).toEqual(['gone', 'gone', 'drawn'])
    const broken = mounted(() => {
      throw new Error('kaputt')
    })
    expect(livesOf(broken, frame(2, 2))).toEqual(['parked', 'parked', 'drawn'])
  })

  it('nennt `kept` ein anderes `Set`, ist der Inhalt nicht geparkt; sagt es Angaben, die keine Daten sind, bleibt er', () => {
    const view = (kept: unknown) => mounted(() => [{ params: { ids: kept } }])
    const life = (one: RegisteredView) =>
      lifeOf(registerViews([{ id: 'probe', views: [one] }]), frame(2, 2), one, { ids: new Set(['a']) })
    expect(life(view(new Set(['a'])))).toBe('parked')
    expect(life(view(new Set(['b'])))).toBe('gone')
    expect(life(view(() => 1))).toBe('parked')
  })

  it('zeigt das Feld das Terminal einer Session, ist ihr Chat nicht gezeichnet', () => {
    const session = { name: 'session', params: v.object({ id: v.string() }), identity: { of: 'session', param: 'id' } }
    const terminal = draftView('sessions.terminal', session).view
    const chat = draftView('chat.chat', { ...session, name: 'chat' }).view
    const register = registerViews([terminal, chat].map((view) => ({ id: view.plugin, views: [view] })))
    const layout = single('p1', { kind: 'session', id: sid('s1'), reading: false })
    const now: Frame = {
      tabs: { list: [{ id: 0, kind: 'loose', view: { kind: 'open', layout } }], front: 0, next: 1 },
      paneCount: 1
    }
    expect([terminal, chat].map((view) => lifeOf(register, now, view, { id: 's1' }))).toEqual(['drawn', 'gone'])
  })

  it('was ein Overlay verdeckt, ist nicht gezeichnet', () => {
    const view: View = {
      kind: 'open',
      layout: single('p2', { kind: 'file', path: 'b.probe' }),
      overlay: { under: opened('a.probe') }
    }
    const now: Frame = { tabs: { list: [{ id: 0, kind: 'loose', view }], front: 0, next: 1 }, paneCount: 2 }
    expect(livesOf(base, now)).toEqual(['gone', 'drawn', 'gone'])
  })

  it('verdeckt montiert bleiben nur Felder, keine Seite', () => {
    const page = draftView('probe.a').view
    const register = registerViews([{ id: 'probe', views: [page] }])
    const list = [
      { id: 0, kind: 'workspace' as const, view: { kind: 'probe.a' } as unknown as View },
      { id: 1, kind: 'loose' as const, view: { kind: 'grid' as const } }
    ]
    expect(lifeOf(register, { tabs: { list, front: 1, next: 2, workspace: 0 }, paneCount: 0 }, page, {})).toBe('gone')
  })
})
