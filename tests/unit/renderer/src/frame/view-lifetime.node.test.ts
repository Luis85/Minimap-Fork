/** Was von einer Ansicht lebt, wenn ein anderer Tab vorn steht (oberflaechen-architektur/23, A15, ADR 0049). */
import { describe, expect, it } from 'vitest'
import { fileView } from './leave-probe.testutil'
import { single } from '@src/renderer/src/frame/layout'
import type { Frame } from '@src/renderer/src/frame/main-view'
import { lifeOf } from '@src/renderer/src/frame/view-lifetime'
import { registerViews, type RegisteredView } from '@src/renderer/src/frame/view-register'
import type { View } from '@src/renderer/src/frame/view-history'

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
})
