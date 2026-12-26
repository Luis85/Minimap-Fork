/**
 * Was während eines Weges anderswo geschieht (oberflaechen-architektur/23): ein zweiter Anlass, eine Session, die von
 * selbst weiterarbeitet, und eine Seite vorn, die gar nicht geht. Nichts davon hält einen Weg auf, den der Nutzer schon
 * beantwortet hat, und nichts geht verloren. Jeder Fall wie heute ohne Ansicht mit `leave` und mit einer.
 *
 * Kommt ein Tab dabei nach vorn, baut sich sein Feld neu auf, und die Datei bekommt einen neuen Wächter mit demselben
 * Entwurf (`takeParked`): Die Antwort gilt der Datei, nicht dem alten Wächter (RAHMEN23-1).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, shallowRef } from 'vue'
import { sid } from '@tests/fakes/session-id'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useNativeDraft } from '@src/renderer/src/composables/use-native-draft'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { useWorkflowLibrary } from '@src/renderer/src/composables/use-workflow-library'
import { single } from '@src/renderer/src/frame/layout'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useWorkflowsStore } from '@src/renderer/src/stores/workflows'
import { settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import { file, leaveWindow, page } from './view.leave.testutil'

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
async function choose(choice: 'save' | 'discard' | 'cancel'): Promise<void> {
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
    },
    /** Und beim Aufbau, wenn der Tab zurückkommt: Ein neuer Wächter nimmt den gehaltenen Entwurf auf. */
    remount(): ReturnType<typeof typedFile> {
      const again = typedFile(path, w.editing.takeParked(path)!.draft)
      w.editing.register(pane, again.guard)
      return again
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

  /** `a.md` und `b.md`, je geändert in einem eigenen Tab; vorn steht `b.md`, das Feld von `a.md` ist abgebaut. */
  async function twoTabs(slow = false) {
    await w.view.navigate({ type: 'open-tab', content: file('a.md') })
    const tab = w.viewTabs.frontTab!.id
    const a = edited('a.md', slow)
    await w.view.navigate({ type: 'open-tab', content: file('b.md') })
    a.unmount()
    return { a, b: edited('b.md'), tab }
  }

  it.each(['save', 'discard'] as const)(
    'schließt der Tab vorn, solange das Fenster fragt, kommt der dahinter nach vorn: Nach „%s“ geht es trotzdem',
    async (choice) => {
      const { a, b } = await twoTabs()
      const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
      await settle()
      api.emit('app.leaveRequested', 1)
      await choose('save')
      expect(await closing).toBe(true)
      b.unmount()
      a.remount()
      await choose(choice)
      const drafts = [
        { path: 'b.md', revision: 'r1' },
        { path: 'a.md', revision: 'r1' }
      ]
      const [answer] = answers()
      expect(answer).toMatchObject({ requestId: 1, allowed: true })
      expect((answer!.drafts ?? []).toSorted((x, y) => (x.path < y.path ? 1 : -1))).toEqual(
        choice === 'discard' ? drafts : []
      )
      expect([a.disk, b.disk]).toEqual([choice === 'save' ? 'neu' : '', 'neu'])
    }
  )

  it('kommt der Tab nach vorn, solange seine Datei sichert, schließt er danach', async () => {
    const { a, tab } = await twoTabs(true)
    const closing = w.viewTabs.closeTab(tab)
    await choose('save')
    await w.viewTabs.showTab(tab)
    a.remount()
    await a.done()
    expect(await closing).toBe(true)
    expect([a.disk, isOpen('a.md'), isOpen('b.md')]).toEqual(['neu', false, true])
  })

  it('wer im neu aufgebauten Feld weiterschreibt, verliert es nicht: Der Tab bleibt', async () => {
    const { a, tab } = await twoTabs(true)
    const closing = w.viewTabs.closeTab(tab)
    await choose('save')
    await w.viewTabs.showTab(tab)
    a.remount().text = 'neu und mehr'
    await a.done()
    expect(await closing).toBe(false)
    expect(isOpen('a.md')).toBe(true)
  })

  it('hielten zwei Felder dieselbe Datei, zählt der Entwurf in jedem', async () => {
    await w.view.navigate({ type: 'show', content: file('a.md') })
    const [first, second] = [typedFile('a.md', 'eins'), typedFile('a.md', 'zwei')]
    let written = (_revision: string): void => undefined
    second.guard.draftRevision = () => new Promise((resolve) => (written = resolve))
    w.editing.register('p8', first.guard)
    w.editing.register('p9', second.guard)
    api.emit('app.leaveRequested', 1)
    await choose('discard')
    first.text = 'eins und mehr'
    written('r1')
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it('baut sich ein Chat während seiner Frage neu auf, gilt „Verwerfen“ seinem Entwurf; er bleibt im Store', async () => {
    await w.view.navigate({ type: 'show', content: file('s1.md') })
    const pane = w.viewTabs.paneOfFile('s1.md')!
    const store = useNativeChatStore()
    vi.spyOn(store, 'saveDraft').mockResolvedValue({ reason: 'storage' })
    const draft = store.draftFor(sid('s1'))
    const mount = (): ReturnType<typeof effectScope> => {
      const own = effectScope()
      const stored = { revision: 'r1', text: 'alter Text', quote: '', references: [], items: [] }
      own.run(() => useNativeDraft(sid('s1'), pane))!.restore(stored, [])
      return own
    }
    const before = mount()
    draft.text = 'Entwurf'
    await nextTick()
    const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await vi.waitFor(() => expect(w.editing.asking).toBeDefined())
    before.stop()
    const after = mount()
    await choose('discard')
    expect(await closing).toBe(true)
    after.stop()
    expect(store.draftFor(sid('s1')).text).toBe('Entwurf')
  })

  it('schließt ein Tab dahinter, darf man auf dem Whiteboard vorn weiterzeichnen, auch wenn es vorher sicherte', async () => {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    const tab = w.viewTabs.frontTab!.id
    const a = edited('a.md', true)
    await w.view.navigate(page('whiteboards'))
    const [doc, dirty] = [shallowRef<object>({ nodes: ['alt'] }), ref(true)]
    const canvas = { doc, dirty, receive: vi.fn(), flush: async () => ((dirty.value = false), true) }
    const edit = { editing: ref<string>(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
    const parts = { path: 'p.canvas', usable: () => true, canvas, edit, release: vi.fn() }
    scope.run(() => {
      const leave = useCanvasLeave(parts as never)
      const board = { path: 'p.canvas', canvas, files: shallowRef({}), sendWatched: vi.fn(), leave }
      useWhiteboardSync({ scope: 'project', ...board }).start()
    })
    const closing = w.viewTabs.closeTab(tab)
    await choose('save')
    expect(dirty.value).toBe(false)
    doc.value = { nodes: ['alt', 'neu'] }
    dirty.value = true
    await a.done()
    expect(await closing).toBe(true)
    expect([isOpen('a.md'), w.view.page, dirty.value]).toEqual([false, 'whiteboards', true])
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
