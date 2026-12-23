import { describe, expect, it } from 'vitest'
import type { SessionId } from '@src/shared/brands'
import type { PaneId } from '@src/shared/pane'
import { single, split, type Content } from '@src/renderer/src/frame/layout'
import type { View } from '@src/renderer/src/frame/view-history'
import { pageFromStored, pageKey, pageToStored, type Page } from '@src/renderer/src/whiteboard/page'

const [left, right] = ['1', '2'] as unknown as [PaneId, PaneId]
const readme: Content = { kind: 'file', path: 'README.md' }
const plan: Content = { kind: 'file', path: 'plan.md' }
const open = (layout: ReturnType<typeof single>): View => ({ kind: 'open', layout })

describe('Whiteboard: zu welcher Seite es gehört', () => {
  it('ein gespeicherter Workspace zählt nach seiner ID, nicht nach seinem Inhalt', () => {
    expect(pageKey({ view: open(single(left, readme)), workspaceId: 'w1' })).toBe(
      pageKey({ view: open(single(left, plan)), workspaceId: 'w1' })
    )
    expect(pageKey({ view: open(single(left, readme)), workspaceId: 'w1' })).not.toBe(
      pageKey({ view: open(single(left, readme)), workspaceId: 'w2' })
    )
  })

  it('eine Anordnung zählt nach ihren Inhalten, nicht nach Teilung und aktivem Feld', () => {
    const beside = split(single(left, readme), left, 'right', right, plan)
    const below = split(single(left, readme), left, 'bottom', right, plan)
    expect(pageKey({ view: open(beside) })).toBe(pageKey({ view: open({ ...below, active: left }) }))
    expect(pageKey({ view: open(beside) })).not.toBe(pageKey({ view: open(single(left, readme)) }))
  })

  it('jede andere Ansicht hat ihren eigenen Schlüssel', () => {
    const views: View[] = [
      { kind: 'grid' },
      { kind: 'archive' },
      { kind: 'board', feature: 'a' },
      { kind: 'board', feature: 'b' }
    ]
    expect(new Set(views.map((view) => pageKey({ view }))).size).toBe(4)
  })

  it('eine Session zählt nach ihrer heutigen ID, gleich ob Terminal oder Leseansicht', () => {
    const [old, now] = ['alt', 'neu'] as unknown as [SessionId, SessionId]
    const session = (id: SessionId, reading?: true): Page => ({
      view: open(single(left, { kind: 'session', id, ...(reading && { reading }) } as Content))
    })
    const today = (id: SessionId) => (id === old ? now : id)
    expect(pageKey(session(old), today)).toBe(pageKey(session(now, true), today))
    expect(pageKey(session(old))).not.toBe(pageKey(session(now)))
  })

  it('was die Datei nennt, führt nach dem Neustart zum selben Schlüssel', () => {
    const pages: Page[] = [
      { view: { kind: 'grid' } },
      { view: { kind: 'archive' } },
      { view: { kind: 'board', feature: 'a', epic: 'e' } },
      { view: open(split(single(left, readme), left, 'right', right, plan)) },
      { view: { kind: 'grid' }, workspaceId: 'ws-1' }
    ]
    for (const page of pages) {
      const stored = JSON.parse(JSON.stringify(pageToStored(page))) as NonNullable<ReturnType<typeof pageToStored>>
      expect(pageKey(pageFromStored(stored)!)).toBe(pageKey(page))
    }
  })

  it('ein Terminal nennt die Datei nicht: Seine Nummer vergibt die nächste App neu', () => {
    expect(
      pageToStored({ view: open(single(left, { kind: 'shell', id: 's1' } as unknown as Content)) })
    ).toBeUndefined()
  })
})
