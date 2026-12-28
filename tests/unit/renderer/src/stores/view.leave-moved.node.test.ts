/** Beim Schließen zählt die Datei, nach der wirklich gefragt wurde, auch im neuen Feld (oberflaechen-architektur/23). */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'
import { single } from '@src/renderer/src/frame/layout'
import { refresh, resolveWith } from '@src/renderer/src/frame/layout-memory'
import type { FileSaveResult } from '@src/shared/explorer'
import { settle, typedFile } from '../frame/leave-probe.testutil'
import { file, leaveWindow } from './view.leave.testutil'

const path = 'Plan.md'

describe.each([false, true])('Datei zieht in ein neues Feld, Ansicht mit leave: %s', (registered) => {
  let w: ReturnType<typeof leaveWindow>
  beforeEach(() => {
    fakeApi()
    w = leaveWindow()
    if (!registered) w.offer()
    const scope = effectScope()
    scope.run(() => w.editing.follow())
    return () => scope.stop()
  })

  it('ein alter Platz für eine fehlende Datei hält das Speichern im neuen Tab nicht auf', async () => {
    const missing = resolveWith([], () => false, { missing: new Set([path]) })
    const layout = refresh({ ...single('p1', file(path)), durable: true }, missing)
    await w.viewTabs.openWorkspaceTab('alt', layout)
    await w.view.navigate({ type: 'open-tab', content: file(path) })
    const first = typedFile(path, 'Geändert')
    w.editing.register(w.viewTabs.paneOfFile(path)!, first.guard)
    const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await w.answer('save')
    expect(await closing).toBe(true)
    expect(first.disk).toBe('Geändert')
  })

  it('vor der Übernahme eines geparkten Entwurfs darf ein anderer Tab nach vorn', async () => {
    await w.view.navigate({ type: 'open-tab', content: file(path) })
    const pane = w.viewTabs.paneOfFile(path)!
    const old = typedFile(path, 'Entwurf')
    w.editing.register(pane, old.guard)
    await w.view.navigate({ type: 'open-tab', content: file('b.txt') })
    const other = w.viewTabs.frontTab!.id
    expect(w.editing.park(pane, old.guard, () => true)).toBe(true)
    await w.viewTabs.openWorkspaceTab('neu', single('p1', file(path)))
    const change = w.viewTabs.showTab(other)
    await settle()
    expect(w.editing.asking).toBeUndefined()
    expect(await change).toBe(true)
    expect(w.viewTabs.frontTab!.id).toBe(other)
    expect(w.editing.takeParked(path)?.draft).toBe('Entwurf')
  })

  it('ein Umzug während der vorigen Frage verhindert die überholte Rückfrage', async () => {
    await w.view.navigate({ type: 'open-tab', content: file(path) })
    const first = w.viewTabs.frontTab!.id
    const pane = w.viewTabs.paneOfFile(path)!
    const old = typedFile(path, 'Entwurf')
    w.editing.register(pane, old.guard)
    await w.view.navigate({ type: 'open-tab', content: file('b.txt') })
    expect(w.editing.park(pane, old.guard, () => true)).toBe(true)
    const second = typedFile('b.txt', 'Zweiter Entwurf')
    const otherPane = w.viewTabs.paneOfFile('b.txt')!
    w.editing.register(otherPane, second.guard)
    const front = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await settle()
    expect(w.editing.asking?.message).toContain('b.txt')
    const behind = w.viewTabs.closeTab(first)
    await settle()
    expect(w.editing.park(otherPane, second.guard, () => true)).toBe(true)
    await w.viewTabs.openWorkspaceTab('neu', single('p1', file(path)))
    const moved = typedFile(path, w.editing.takeParked(path)!.draft, old)
    w.editing.register(w.viewTabs.paneOfFile(path)!, moved.guard)
    await w.answer('cancel')
    await settle()
    expect(w.editing.asking).toBeUndefined()
    expect(await front).toBe(false)
    expect(await behind).toBe(false)
    expect(moved.discarded).toEqual([])
  })

  it('während die andere Datei schreibt, wird die später umgezogene Datei erst schmutzig', async () => {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file(path)) })
    await w.view.navigate({ type: 'split', edge: 'right', content: file('b.txt') })
    const pane = w.viewTabs.paneOfFile(path)!
    const first = typedFile(path)
    w.editing.register(pane, first.guard)
    const write = deferred<FileSaveResult>()
    const second = createEditorSession({
      path: 'b.txt',
      name: 'b.txt',
      autoSave: () => false,
      confirmOverwrite: async () => false,
      show: () => undefined,
      save: () => write.promise
    })
    second.restore({ draft: 'b', base: { text: '', hash: 'h1' } })
    w.editing.register(w.viewTabs.paneOfFile('b.txt')!, second.guard)
    const writing = second.saveNow()
    await settle()
    const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await settle()
    expect(w.editing.asking).toBeUndefined()
    first.text = 'Später'
    write.resolve({ ok: true, hash: 'h2' })
    expect(await writing).toBe(true)
    await settle()
    expect(w.editing.asking).toBeDefined()
    await w.viewTabs.openWorkspaceTab('w1', single('p1', file(path)))
    const after = w.viewTabs.paneOfFile(path)!
    expect(after).not.toBe(pane)
    expect(w.editing.park(pane, first.guard, () => true)).toBe(true)
    const next = typedFile(path, w.editing.takeParked(path)!.draft, first)
    const withdraw = vi.fn()
    w.editing.register(after, { ...next.guard, withdraw })
    await w.answer('discard')
    expect(await closing).toBe(false)
    expect(withdraw).not.toHaveBeenCalled()
    expect(next.discarded).toEqual([])
    expect(next.text).toBe('Später')
    expect(w.viewTabs.paneOfFile(path)).toBe(after)
    second.dispose()
  })

  it('beim Schließen des leeren Feldes gehört der geparkte Text schon dem neuen Tab', async () => {
    await w.view.navigate({ type: 'open-tab', content: file(path) })
    const tab = w.viewTabs.frontTab!.id
    const pane = w.viewTabs.paneOfFile(path)!
    const old = typedFile(path, 'Entwurf')
    w.editing.register(pane, old.guard)
    await w.view.navigate({ type: 'open-tab', content: file('b.txt') })
    expect(w.editing.park(pane, old.guard, () => true)).toBe(true)
    await w.viewTabs.openWorkspaceTab('w1', single('p1', file(path)))
    const after = w.viewTabs.paneOfFile(path)!
    expect(after).not.toBe(pane)
    const closing = w.viewTabs.closeTab(tab)
    await settle()
    expect(w.editing.asking).toBeUndefined()
    expect(await closing).toBe(false)
    expect(w.viewTabs.paneOfFile(path)).toBe(after)
    expect(w.editing.takeParked(path)?.draft).toBe('Entwurf')
    expect(old.discarded).toEqual([])
  })

  /** Der neue Workspace verschwindet vor dem Zeichnen wieder hinter dem alten. Der Entwurf bleibt geparkt. */
  async function parkedBehind() {
    await w.viewTabs.openInNewTab({ content: file(path) })
    const before = w.viewTabs.paneOfFile(path)!
    const old = typedFile(path, 'Entwurf')
    w.editing.register(before, old.guard)
    await w.viewTabs.openWorkspaceTab('alt', single('p1', file('b.txt')))
    const other = w.viewTabs.frontTab!.id
    expect(w.editing.park(before, old.guard, () => w.viewTabs.paneOfFile(path) !== undefined)).toBe(true)
    const opening = w.viewTabs.openWorkspaceTab('neu', single('p1', file(path)))
    const target = w.viewTabs.frontTab!.id
    const returning = w.viewTabs.showTab(other)
    expect(await opening).toBe(true)
    expect(await returning).toBe(true)
    expect(w.viewTabs.mountedTabs.map(({ id }) => id)).toEqual([other])
    expect(w.viewTabs.paneOfFile(path)).not.toBe(before)
    return { old, other, target }
  }

  it('im anderen Workspace kann man das Feld teilen, einen Tab öffnen und den Workspace schließen', async () => {
    const { old, other } = await parkedBehind()
    expect(await w.view.navigate({ type: 'split', edge: 'right', content: file('c.txt') })).toBe(true)
    expect(await w.viewTabs.openInNewTab({ content: file('d.txt') })).toBe(true)
    expect(await w.viewTabs.closeTab(other)).toBe(true)
    expect(w.editing.asking).toBeUndefined()
    expect(w.editing.takeParked(path)?.draft).toBe('Entwurf')
    expect(old.discarded).toEqual([])
  })

  it('beim Schließen des anderen Workspace fragt und speichert nur dessen Datei', async () => {
    const { old, other } = await parkedBehind()
    const second = typedFile('b.txt', 'Zweiter Entwurf')
    w.editing.register(w.viewTabs.paneOfFile('b.txt')!, second.guard)
    const closing = w.viewTabs.closeTab(other)
    await settle()
    expect(w.editing.asking?.message).toContain('b.txt')
    await w.answer('save')
    expect(await closing).toBe(true)
    expect(second.disk).toBe('Zweiter Entwurf')
    expect(w.editing.takeParked(path)?.draft).toBe('Entwurf')
    expect(old.disk).toBe('')
    expect(old.discarded).toEqual([])
  })

  it('„Andere Tabs schließen“ würde das alte leere Feld schließen und wartet auf die Übernahme', async () => {
    const { old, target } = await parkedBehind()
    expect(await w.viewTabs.closeOtherTabs(target)).toBe(false)
    expect(w.editing.asking).toBeUndefined()
    expect(w.editing.takeParked(path)?.draft).toBe('Entwurf')
    expect(old.discarded).toEqual([])
  })

  it('der verdeckte Ziel-Workspace fragt nach seinem geparkten Entwurf und speichert ihn', async () => {
    const { old, target } = await parkedBehind()
    const closing = w.viewTabs.closeTab(target)
    await settle()
    expect(w.editing.asking?.message).toContain(path)
    await w.answer('save')
    expect(await closing).toBe(true)
    expect(old.disk).toBe('Entwurf')
    expect(w.viewTabs.paneOfFile(path)).toBeUndefined()
  })

  it('eine neue Eingabe am Ziel nach „Verwerfen“ hält den Workspace offen', async () => {
    const { old, target } = await parkedBehind()
    const closing = w.viewTabs.closeTab(target)
    await settle()
    expect(w.editing.asking?.message).toContain(path)
    expect(await w.viewTabs.showTab(target)).toBe(true)
    const moved = typedFile(path, w.editing.takeParked(path)!.draft, old)
    w.editing.register(w.viewTabs.paneOfFile(path)!, moved.guard)
    w.editing.asking!.resolve('discard')
    moved.text = 'Neue Eingabe'
    expect(await closing).toBe(false)
    expect(w.viewTabs.frontTab?.id).toBe(target)
    expect(moved.text).toBe('Neue Eingabe')
    expect(moved.discarded).toEqual([])
    expect(old.discarded).toEqual([])
  })
})
