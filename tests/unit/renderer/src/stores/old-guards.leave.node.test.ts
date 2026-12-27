/**
 * Die alten Wächter mit eigenem Entwurf (oberflaechen-architektur/23): Chat, Seiten und Arbeitsstände. Ihr
 * „Verwerfen“ gilt nur dem Stand, zu dem gefragt wurde, und nur für den Weg, auf dem gefragt wurde.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import { sid } from '@tests/fakes/session-id'
import { useNativeDraft } from '@src/renderer/src/composables/use-native-draft'
import { createDraftPersistence } from '@src/renderer/src/composables/use-studio-draft'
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
import { answers, api, besideFile, choose, closeFront, followWindow, scope, w } from './old-guards.leave.testutil'
import { file, page } from './view.leave.testutil'

beforeEach(() => followWindow(false))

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
