/**
 * Die alten Wächter mit eigenem Entwurf (oberflaechen-architektur/23): Chat, Canvas, Whiteboards und Arbeitsstände. Ihr
 * „Verwerfen“ gilt nur dem Stand, zu dem gefragt wurde, und nur für den Weg, auf dem gefragt wurde.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, shallowRef } from 'vue'
import { sid } from '@tests/fakes/session-id'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useNativeDraft } from '@src/renderer/src/composables/use-native-draft'
import { createDraftPersistence } from '@src/renderer/src/composables/use-studio-draft'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { useWorkflowLibrary } from '@src/renderer/src/composables/use-workflow-library'
import { single } from '@src/renderer/src/frame/layout'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'
import { useWhiteboardSavesStore } from '@src/renderer/src/stores/whiteboard-saves'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { useWorkflowsStore } from '@src/renderer/src/stores/workflows'
import type { CommentDraft } from '@src/shared/browser'
import { contract } from '@src/shared/contract'
import type { PaneId } from '@src/shared/pane'
import { draftView, settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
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
  w.offer()
  scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => {
    scope.stop()
    vi.unstubAllGlobals()
  }
})

const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
async function choose(choice: 'save' | 'discard' | 'cancel'): Promise<void> {
  await w.answer(choice)
  await settle()
}
const closeFront = () => w.viewTabs.closeTab(w.viewTabs.frontTab!.id)

/** Zwei Felder in einem Tab; im zweiten die geänderte `a.md`, deren Sichern auf den Test wartet. */
async function besideFile(first: string): Promise<{ pane: PaneId; done: () => Promise<void> }> {
  await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file(first)) })
  await w.view.navigate({ type: 'split', edge: 'right', content: file('a.md') })
  const typed = typedFile('a.md', 'eins')
  const slow = slowSave(() => (typed.disk = typed.text))
  Object.assign(typed.guard, { save: slow.decision.save, autoSave: slow.decision.save })
  w.editing.register(w.viewTabs.paneOfFile('a.md')!, typed.guard)
  return { pane: w.viewTabs.paneOfFile(first)!, done: async () => (slow.done(), settle()) }
}

describe('Ein Chat-Entwurf, der sich nicht sichern lässt', () => {
  async function chat(pane?: PaneId) {
    const store = useNativeChatStore()
    vi.spyOn(store, 'saveDraft').mockResolvedValue({ reason: 'storage' })
    const discard = vi.spyOn(store, 'discardDraft')
    const draft = store.draftFor(sid('s1'))
    const own = effectScope()
    own.run(() => useNativeDraft(sid('s1'), pane))!.restore(undefined, [])
    draft.text = 'alter Text'
    await nextTick()
    return { draft, discard, own }
  }

  it.each([
    ['im Feld', true],
    ['ohne Feld', false]
  ])('„Verwerfen“, dann weitertippen, solange eine Datei sichert: Das Fenster bleibt offen (%s)', async (_what, at) => {
    const { pane, done } = await besideFile('s1.md')
    const { draft, own } = await chat(at ? pane : undefined)
    api.emit('app.leaveRequested', 1)
    await choose('discard')
    await choose('save')
    draft.text = 'alter Text und viel Neues'
    await nextTick()
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    own.stop()
  })

  it('bricht der Weg danach ab, bleibt der Text, auch wenn sein Feld später ohne Frage abhängt', async () => {
    const { pane } = await besideFile('s1.md')
    const { discard, own } = await chat(pane)
    const closing = closeFront()
    await choose('discard')
    await choose('cancel')
    expect(await closing).toBe(false)
    own.stop()
    expect(discard).not.toHaveBeenCalled()
  })

  it('ebenso, wenn das Fenster nach seiner Zustimmung doch offen bleibt, etwa wegen eines anderen', async () => {
    const { discard, own } = await chat('p9')
    api.emit('app.leaveRequested', 1)
    await choose('discard')
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    own.stop()
    expect(discard).not.toHaveBeenCalled()
  })

  it('schließt das Feld, ist er verworfen', async () => {
    await w.view.navigate({ type: 'show', content: file('s1.md') })
    const { discard, own } = await chat(w.view.panes[0]!.id)
    const closing = closeFront()
    await choose('discard')
    expect(await closing).toBe(true)
    own.stop()
    expect(discard).toHaveBeenCalledOnce()
  })
})

describe('Eine Canvas, die sich nicht schreiben lässt', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 })
    return () => vi.useRealTimers()
  })

  function canvas(flush: () => Promise<boolean> = async () => false) {
    const doc = shallowRef<object>({ nodes: ['alt'] })
    const dirty = ref(true)
    const release = vi.fn()
    const edit = { editing: ref<string>(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
    const parts = { path: 'p.canvas', usable: () => true, canvas: { doc, dirty, flush }, edit, release }
    const leave = scope.run(() => useCanvasLeave(parts as never))!
    return { doc, dirty, release, leave }
  }

  it.each(['ohne Ansicht mit `leave`', 'mit einer'])(
    '„Verwerfen“, dann „Abbrechen“ bei der Datei daneben: Später wird wieder gefragt (%s)',
    async (how) => {
      if (how === 'mit einer') w.offer(w.probe.view)
      const { pane } = await besideFile('p.canvas')
      const { leave } = canvas()
      w.guards.registerLeaveGuard(pane, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
      const closing = closeFront()
      await choose('discard')
      await choose('cancel')
      expect(await closing).toBe(false)
      expect(leave.hasUnsaved()).toBe(true)
      const again = w.view.navigate({ type: 'close-pane', pane })
      await choose('discard')
      expect(await again).toBe(true)
    }
  )

  it('auf der Whiteboard-Seite ebenso, wenn danach die Datei im Workspace „Abbrechen“ hört', async () => {
    await besideFile('b.md')
    await w.view.navigate(page('whiteboards'))
    const { leave } = canvas()
    const receive = vi.fn()
    const sync = { path: 'p.canvas', canvas: { receive }, files: shallowRef({}), sendWatched: vi.fn(), leave }
    scope.run(() => useWhiteboardSync({ scope: 'project', ...sync }))!.start()
    const switching = w.view.switchWorkspace(single('neu', file('z.md')))
    await choose('discard')
    await choose('cancel')
    expect(await switching).toBe(false)
    expect(leave.hasUnsaved()).toBe(true)
    void w.view.navigate(page('archive'))
    await vi.waitFor(() => expect(w.editing.asking).toBeDefined())
    expect(w.view.page).toBe('whiteboards')
  })

  it('nach der Zustimmung des Fensters ist nichts verworfen: Es kann doch offen bleiben', async () => {
    const { leave } = canvas()
    w.guards.registerLeaveGuard('p9', leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
    api.emit('app.leaveRequested', 1)
    await choose('discard')
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    expect(leave.hasUnsaved()).toBe(true)
  })

  it('schließt der Tab, hält sie nichts zurück', async () => {
    await w.view.navigate({ type: 'show', content: file('p.canvas') })
    const { leave, release } = canvas()
    w.guards.registerLeaveGuard(w.view.panes[0]!.id, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
    const closing = closeFront()
    await choose('discard')
    expect(await closing).toBe(true)
    leave.close()
    await vi.waitFor(() => expect(release).toHaveBeenCalledWith({ unsaved: true, discard: true }))
  })

  it('wer weiterzeichnet, während sie schreibt, bekommt auch das geschrieben', async () => {
    const written: object[] = []
    let writing: ReturnType<typeof slowSave>
    const { doc, leave } = canvas(() => {
      const now = doc.value
      writing = slowSave(() => written.push(now))
      return writing.decision.save()
    })
    const [first, second] = [doc.value, { nodes: ['alt', 'neu'] }]
    const leaving = leave.confirmLeave()
    doc.value = second
    writing!.done()
    await settle()
    writing!.done()
    expect(await leaving).toBe(true)
    expect(written).toEqual([first, second])
  })

  it('„Speichern“ gilt nicht für das, was danach gezeichnet wird, solange die Datei daneben sichert', async () => {
    const { pane, done } = await besideFile('p.canvas')
    const { dirty, leave } = canvas(async () => ((dirty.value = false), true))
    w.guards.registerLeaveGuard(pane, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
    const switching = w.view.switchWorkspace(single('neu', file('z.md')))
    await choose('save')
    await choose('save')
    dirty.value = true
    await done()
    expect(await switching).toBe(false)
  })
})

describe('Eine Seite, die ihren Entwurf nach der Antwort behält, gilt nur in seinem Stand', () => {
  /** Die Seite hat geantwortet, die Datei im Workspace dahinter sichert noch. */
  async function switching(goOn: () => void, writeFirst?: () => void): Promise<boolean> {
    const { done } = await besideFile('b.md')
    await w.view.navigate(page('whiteboards'))
    writeFirst?.()
    const went = w.view.switchWorkspace(single('neu', file('z.md')))
    if (writeFirst) {
      await vi.waitFor(() => expect(useDialogsStore().question).toBeDefined())
      useDialogsStore().answer(true)
    }
    await choose('save')
    goOn()
    await done()
    return went
  }

  it.each([true, false])('im Design-Studio (weitergeschrieben: %s)', async (goesOn) => {
    const draft = shallowRef<CommentDraft | null>({ text: 'alt' } as unknown as CommentDraft)
    createDraftPersistence(draft, async () => true).followDraft(() => true)
    const went = await switching(() => {
      if (goesOn) draft.value = { text: 'neu' } as unknown as CommentDraft
    })
    expect(went).toBe(!goesOn)
  })

  it.each([true, false])('in den Workflows (weitergeschrieben: %s)', async (goesOn) => {
    scope.run(() => useWorkflowLibrary(() => '/projekt'))
    await settle()
    const store = useWorkflowsStore()
    const definition = (name: string) => ({ id: 'w', name }) as never
    const went = await switching(
      () => {
        if (goesOn) store.draft = definition('noch neuer')
      },
      () => {
        store.base = { file: 'w.md', definition: definition('alt') } as never
        store.draft = definition('neu')
      }
    )
    expect(went).toBe(!goesOn)
  })
})

describe('Beim Fenster', () => {
  it('beginnt eine Zeichnung nach der Zustimmung des Whiteboards zu sichern, bleibt es offen', async () => {
    const view = draftView('probe.a')
    w.offer(view.view)
    const slow = slowSave(() => undefined)
    view.respond = async () => [slow.decision]
    const saves = useWhiteboardSavesStore()
    api.emit('app.leaveRequested', 1)
    await settle()
    void saves.save(useWhiteboardStore().drawingAt('https://seite'), () => new Promise<boolean>(() => undefined))
    slow.done()
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it.each([true, false])(
    'gilt „Verwerfen“ in den Workflows nur dem Stand der Frage (weitergeschrieben: %s)',
    async (goesOn) => {
      const { done } = await besideFile('b.md')
      scope.run(() => useWorkflowLibrary(() => '/projekt'))
      await settle()
      const store = useWorkflowsStore()
      const definition = (name: string) => ({ id: 'w', name }) as never
      store.base = { file: 'w.md', definition: definition('alt') } as never
      store.draft = definition('neu')
      api.emit('app.leaveRequested', 1)
      await vi.waitFor(() => expect(useDialogsStore().question).toBeDefined())
      useDialogsStore().answer(true)
      await choose('save')
      if (goesOn) store.draft = definition('noch neuer')
      await done()
      expect(answers()).toEqual([{ requestId: 1, allowed: !goesOn }])
    }
  )

  it('bricht es nach „Verwerfen“ zu einem Arbeitsstand ab, löscht das Ende der Seite dessen Entwurf nicht', async () => {
    await besideFile('b.md')
    const drafts = useWorkContextDraftsStore()
    api.answer(contract.workContexts.saveDraft, () => ({ reason: 'storage' }))
    drafts.change('7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11', 1, { kind: 'edit', id: 'e1', text: 'neu' })
    api.emit('app.leaveRequested', 1)
    await choose('discard')
    await choose('cancel')
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    drafts.leave()
    expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  })

  it('findet es die Entwürfe in Tabs dahinter; „Verwerfen“ nennt ihre Sicherungen', async () => {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    await w.view.navigate({ type: 'split', edge: 'right', content: file('b.md') })
    const open = ['a.md', 'b.md'].map((path) => {
      const guard = typedFile(path, 'neu').guard
      const pane = w.viewTabs.paneOfFile(path)!
      w.editing.register(pane, guard)
      return { path, guard, pane }
    })
    await w.viewTabs.newWorkspaceTab()
    for (const { path, guard, pane } of open)
      expect(w.editing.park(pane, guard, () => w.viewTabs.paneOfFile(path) !== undefined)).toBe(true)
    api.emit('app.leaveRequested', 1)
    await choose('discard')
    const drafts = ['a.md', 'b.md'].map((path) => ({ path, revision: 'r1' }))
    expect(answers()).toEqual([{ requestId: 1, allowed: true, drafts }])
  })
})
