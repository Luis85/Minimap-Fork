import { describe, expect, it } from 'vitest'
import type { PaneId } from '@src/shared/pane'
import { single, split, type Content } from '@src/renderer/src/frame/layout'
import type { View } from '@src/renderer/src/frame/view-history'
import { pageKey } from '@src/renderer/src/whiteboard/page'

const [left, right] = ['1', '2'] as unknown as [PaneId, PaneId]
const readme: Content = { kind: 'file', path: 'README.md' }
const plan: Content = { kind: 'file', path: 'plan.md' }
const open = (layout: ReturnType<typeof single>): View => ({ kind: 'open', layout })

describe('Whiteboard: zu welcher Seite es gehört', () => {
  it('ein gespeicherter Workspace zählt nach seiner ID, nicht nach seinem Inhalt', () => {
    expect(pageKey(open(single(left, readme)), 'w1')).toBe(pageKey(open(single(left, plan)), 'w1'))
    expect(pageKey(open(single(left, readme)), 'w1')).not.toBe(pageKey(open(single(left, readme)), 'w2'))
  })

  it('eine Anordnung zählt nach ihren Inhalten, nicht nach Teilung und aktivem Feld', () => {
    const beside = split(single(left, readme), left, 'right', right, plan)
    const below = split(single(left, readme), left, 'bottom', right, plan)
    expect(pageKey(open(beside))).toBe(pageKey(open({ ...below, active: left })))
    expect(pageKey(open(beside))).not.toBe(pageKey(open(single(left, readme))))
  })

  it('jede andere Ansicht hat ihren eigenen Schlüssel', () => {
    const views: View[] = [
      { kind: 'grid' },
      { kind: 'archive' },
      { kind: 'board', feature: 'a' },
      { kind: 'board', feature: 'b' }
    ]
    expect(new Set(views.map((view) => pageKey(view))).size).toBe(4)
  })
})
