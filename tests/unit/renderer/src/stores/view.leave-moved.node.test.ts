/** Beim Schließen zählt die Datei, nach der wirklich gefragt wurde, auch im neuen Feld (oberflaechen-architektur/23). */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'
import { single } from '@src/renderer/src/frame/layout'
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
})
