/**
 * Was während eines Weges anderswo geschieht (oberflaechen-architektur/23): ein zweiter Anlass, eine Session, die von
 * selbst weiterarbeitet, und eine Seite vorn, die gar nicht geht. Nichts davon hält einen Weg auf, den der Nutzer schon
 * beantwortet hat, und nichts geht verloren. Jeder Fall wie heute ohne Ansicht mit `leave` und mit einer.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { sid } from '@tests/fakes/session-id'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { useNativeDraft } from '@src/renderer/src/composables/use-native-draft'
import { useWorkflowLibrary } from '@src/renderer/src/composables/use-workflow-library'
import { single } from '@src/renderer/src/frame/layout'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useWorkflowsStore } from '@src/renderer/src/stores/workflows'
import { settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import { file, leaveWindow } from './view.leave.testutil'

let api: FakeApi
let w: ReturnType<typeof leaveWindow>
let scope: ReturnType<typeof effectScope>
beforeEach(() => {
  vi.stubGlobal('window', new EventTarget())
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  w = leaveWindow()
  scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => {
    scope.stop()
    vi.unstubAllGlobals()
  }
})

const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
const isOpen = (path: string) => w.viewTabs.paneOfFile(path) !== undefined
async function choose(choice: 'save' | 'discard'): Promise<void> {
  await w.answer(choice)
  await settle()
}

/** Eine geänderte Datei in ihrem Feld; mit `slow` wartet jedes Sichern auf `done`. */
function edited(path: string, slow = false) {
  const typed = typedFile(path, 'neu')
  const waiting: ReturnType<typeof slowSave>[] = []
  const save = (): Promise<boolean> => {
    const text = typed.text
    const next = slowSave(() => (typed.disk = text))
    const saved = next.decision.save()
    if (slow) waiting.push(next)
    else next.done()
    return saved
  }
  Object.assign(typed.guard, { save, autoSave: save })
  const pane = w.viewTabs.paneOfFile(path)!
  w.editing.register(pane, typed.guard)
  return Object.assign(typed, {
    done: async () => (waiting.shift()?.done(), settle()),
    /** Was die Vorschau beim Abbau tut (`use-preview-feed.ts`). */
    unmount(): void {
      if (!w.editing.park(pane, typed.guard, () => isOpen(path))) w.editing.unregister(pane, typed.guard)
    }
  })
}

describe.each(['ohne Ansicht mit `leave`', 'mit einer'])('Während eines Weges, %s', (how) => {
  beforeEach(() => {
    if (how !== 'mit einer') w.offer()
  })

  it('schließt der Tab, bevor das Fenster fragt: „Speichern“ sichert dort trotzdem alle genannten Dateien', async () => {
    await w.view.navigate({ type: 'open-tab', content: file('a.md') })
    const tab = w.viewTabs.frontTab!.id
    const a = edited('a.md')
    await w.view.navigate({ type: 'open-tab', content: file('b.md') })
    const b = edited('b.md')
    const closing = w.viewTabs.closeTab(tab)
    await settle()
    api.emit('app.leaveRequested', 1)
    await choose('save')
    expect(await closing).toBe(true)
    a.unmount()
    await choose('save')
    expect([a.disk, b.disk]).toEqual(['neu', 'neu'])
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
  })

  it('geht der Tab während seiner Rückfrage nach hinten, sichert „Speichern“ die Datei und schließt ihn', async () => {
    await w.view.navigate({ type: 'open-tab', content: file('a.md') })
    const a = edited('a.md')
    const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await settle()
    await w.view.navigate({ type: 'open-tab', content: file('b.md') })
    a.unmount()
    await choose('save')
    expect(await closing).toBe(true)
    expect([a.disk, isOpen('a.md')]).toEqual(['neu', false])
  })

  it('schließt ein Tab dahinter, darf man in der Seite vorn weiterschreiben', async () => {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    const tab = w.viewTabs.frontTab!.id
    const a = edited('a.md', true)
    await w.view.navigate({ type: 'workflows', definition: 'w.md' })
    scope.run(() => useWorkflowLibrary(() => '/projekt'))
    await settle()
    const store = useWorkflowsStore()
    const definition = (name: string) => ({ id: 'w', name }) as never
    store.base = { file: 'w.md', definition: definition('alt') } as never
    store.draft = definition('neu')
    const closing = w.viewTabs.closeTab(tab)
    await choose('save')
    store.draft = definition('noch neuer')
    await a.done()
    expect(await closing).toBe(true)
    expect([isOpen('a.md'), w.view.page, store.draft]).toEqual([false, 'workflows', { id: 'w', name: 'noch neuer' }])
  })

  describe('nimmt die Session einen wartenden Auftrag an, während die Datei daneben sichert', () => {
    async function withChat(leave: () => unknown, inPane = true) {
      await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('s1.md')) })
      await w.view.navigate({ type: 'split', edge: 'right', content: file('a.md') })
      const a = edited('a.md', true)
      const store = useNativeChatStore()
      const saveDraft = vi.spyOn(store, 'saveDraft').mockResolvedValue({ ok: true } as never)
      const draft = store.draftFor(sid('s1'))
      draft.text = 'Entwurf'
      const pane = inPane ? w.viewTabs.paneOfFile('s1.md') : undefined
      scope.run(() => useNativeDraft(sid('s1'), pane))!.restore(undefined, [])
      const left = leave()
      await choose('save')
      saveDraft.mockClear()
      draft.queue.items = [{ id: 'q1', text: 'angenommen', references: [], attachments: [], options: {} }] as never
      await nextTick()
      return { a, saveDraft, left }
    }
    const texts = (saved: { mock: { calls: unknown[][] } }) =>
      saved.mock.calls.map(([change]) => (change as { draft: { items: { text: string }[] } }).draft.items[0]?.text)

    it('sichert der Chat still nach, und der Tab schließt', async () => {
      const { a, saveDraft, left } = await withChat(() => w.viewTabs.closeTab(w.viewTabs.frontTab!.id))
      await a.done()
      expect(await left).toBe(true)
      expect(texts(saveDraft)).toEqual(['angenommen'])
    })

    it.each([true, false])('ebenso vor dem Schließen des Fensters (im Feld: %s)', async (inPane) => {
      const { a, saveDraft } = await withChat(() => api.emit('app.leaveRequested', 1), inPane)
      await a.done()
      expect(answers()).toEqual([{ requestId: 1, allowed: true }])
      expect(texts(saveDraft)).toEqual(['angenommen'])
    })

    it('gelingt das nicht, bleibt der Tab offen', async () => {
      const { a, saveDraft, left } = await withChat(() => w.viewTabs.closeTab(w.viewTabs.frontTab!.id))
      saveDraft.mockResolvedValue({ reason: 'storage' })
      await a.done()
      expect(await left).toBe(false)
      expect(isOpen('a.md')).toBe(true)
    })
  })

  it('„Automatisch speichern“ sichert beim Wechsel des Workspace auch, was man währenddessen tippt', async () => {
    useSettingsStore().set('autoSave', true)
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    const a = edited('a.md', true)
    a.guard.canAutoSave = () => true
    const switching = w.view.switchWorkspace(single('neu', file('z.md')))
    await settle()
    a.text = 'neu und mehr'
    await a.done()
    expect(isOpen('a.md')).toBe(true)
    await a.done()
    expect(await switching).toBe(true)
    expect(a.disk).toBe('neu und mehr')
  })
})
