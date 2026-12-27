/** Eine neu aufgebaute Canvas darf nur die Antwort zu ihrem eigenen, unveränderten Stand übernehmen (oberflaechen-architektur/23). */
import { beforeEach, it, expect, onTestFinished, vi } from 'vitest'
import { effectScope, shallowRef } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import { file, leaveWindow } from '@tests/unit/renderer/src/stores/view.leave.testutil'
import { doc, node, patch, state } from '@tests/unit/renderer/src/composables/use-canvas-document.testutil'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { cancelableTimer as setTimer } from '@src/renderer/src/util/timer'
import { createDocumentRegistry } from '@src/renderer/src/canvas/document-registry'
import { createCanvasDocument } from '@src/renderer/src/composables/use-canvas-document'
import { createTextEdit } from '@src/renderer/src/composables/use-text-edit'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useCanvasSync } from '@src/renderer/src/composables/use-canvas-sync'

let api: ReturnType<typeof fakeApi>
let w: ReturnType<typeof leaveWindow>
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  api = fakeApi()
  api.app.answerLeave.mockImplementation(() => undefined as never)
  w = leaveWindow()
  w.offer()
  const scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => {
    scope.stop()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

const path = 'plan.canvas'
it.each([
  ['Tab', 'gleich', true],
  ['Fenster', 'gleich', true],
  ['Fenster', 'nach Freigabe zeichnen', true],
  ['Fenster', 'nach Freigabe tippen', true],
  ['Tab', 'ohne', true],
  ['Tab', 'weiter', false],
  ['Tab', 'Text', false],
  ['Tab', 'abbrechen', false],
  ['Fenster', 'späteres Nein', false],
  ['Tab', 'fremd', false],
  ['Tab', 'Neuaufbau während Frage', true],
  ['Tab', 'während Frage weiter', false],
  ['Fenster', 'während Frage weiter', false],
  ['Tab', 'andere Quelle ohne Änderung', false]
] as const)('Canvas %s nach Schreibfehler und Neubau: %s', async (way, how, closes) => {
  await w.view.navigate({ type: 'open-tab', content: file('andere.canvas') })
  const other = w.viewTabs.frontTab!.id
  await w.view.navigate({ type: 'open-tab', content: file(path) })
  const tab = w.viewTabs.frontTab!.id
  const pane = w.viewTabs.paneOfFile(path)!
  const registry = createDocumentRegistry<ReturnType<typeof createCanvasDocument>>()
  const save = vi.fn(async () => ({ kind: 'failed', reason: 'locked', entry: path }) as const)
  function mount(key = path) {
    const own = effectScope()
    const { document: canvas, release } = registry.acquire(key, () => createCanvasDocument({ save, setTimer }))
    const edit = createTextEdit({
      textOf: (id) => canvas.doc.value?.nodes.find((n) => n.id === id)?.text,
      canEdit: () => canvas.canEdit.value,
      hold: canvas.hold,
      setTimer,
      commit: (id, text) => canvas.apply(patch(id, { text }))
    })
    const sync = own.run(() => {
      const leave = useCanvasLeave({ pane, path, usable: () => true, canvas, edit, release })
      return useCanvasSync({ pane, path, canvas, files: shallowRef({}), sendWatched: vi.fn(), leave })
    })!
    sync.start()
    const stop = () => {
      if (!own.active) return
      sync.stop()
      own.stop()
    }
    onTestFinished(stop)
    return {
      canvas,
      edit,
      stop
    }
  }
  let live = mount()
  const first = live.canvas
  function mountAgain() {
    if (how === 'fremd' || how === 'andere Quelle ohne Änderung') {
      live = mount('anderer Bereich')
      live.canvas.receive(state(doc(node('a')), 'h'))
      if (how === 'fremd') live.canvas.apply(patch('a', { x: 10 }))
      expect(live.canvas).not.toBe(first)
    } else {
      live = mount()
      expect(live.canvas).toBe(first)
    }
  }

  function changeBeforeAnswer() {
    if (how === 'Neuaufbau während Frage') {
      live.stop()
      live = mount()
      expect(live.canvas).toBe(first)
    }
    if (how === 'weiter' || how === 'während Frage weiter') live.canvas.apply(patch('a', { x: 42 }))
    if (how === 'Text') {
      live.edit.begin('a')
      live.edit.draft.value = 'neu'
      live.edit.typed()
    }
  }

  function checkRevocation() {
    if (how === 'nach Freigabe zeichnen' || how === 'nach Freigabe tippen') {
      if (how === 'nach Freigabe zeichnen') live.canvas.apply(patch('a', { x: 65 }))
      else {
        live.edit.begin('a')
        live.edit.draft.value = 'später'
        live.edit.typed()
      }
      expect(api.app.answerLeave.mock.calls.map(([reply]) => reply)).toEqual([
        { requestId: 1, allowed: true },
        { requestId: 1, allowed: false }
      ])
    }
  }

  first.receive(state(doc(node('a')), 'h'))
  first.apply(patch('a', { x: 10 }))
  if (how === 'späteres Nein')
    w.editing.addLeaveCheck(
      async () => false,
      () => true,
      'revokes'
    )
  const closing = way === 'Tab' ? w.viewTabs.closeTab(tab) : undefined
  if (!closing) api.emit('app.leaveRequested', 1)
  await settle()
  expect(save).toHaveBeenCalledOnce()
  expect(w.editing.asking).toBeUndefined()
  if (!['ohne', 'Neuaufbau während Frage', 'während Frage weiter'].includes(how)) {
    await w.view.navigate({ type: 'front-tab', tab: other })
    live.stop()
    await settle()
    await w.view.navigate({ type: 'front-tab', tab })
    mountAgain()
  }
  await vi.advanceTimersByTimeAsync(1_000)
  const question = w.editing.asking!
  expect(question.choices.map((c) => c.id)).toEqual(['discard', 'cancel'])
  changeBeforeAnswer()
  question.resolve(how === 'abbrechen' ? 'cancel' : 'discard')
  await settle()
  const result = way === 'Tab' ? await closing : api.app.answerLeave.mock.calls.at(-1)?.[0].allowed
  expect(w.editing.asking).toBeUndefined()
  expect(result).toBe(closes)
  if (closes) {
    checkRevocation()
    if (way === 'Tab') {
      expect(w.viewTabs.paneOfFile(path)).toBeUndefined()
      live.stop()
      await vi.advanceTimersByTimeAsync(1_000)
      expect(registry.peek(path)).toBeUndefined()
    }
  } else {
    expect(w.viewTabs.paneOfFile(path)).toBe(pane)
    if (how === 'andere Quelle ohne Änderung') {
      expect(registry.peek(path)?.dirty.value).toBe(true)
      return
    }
    expect(w.guards.hasUnsaved([pane])).toBe(true)
    const retry = w.viewTabs.closeTab(tab)
    await vi.advanceTimersByTimeAsync(1_000)
    w.editing.asking!.resolve('cancel')
    expect(await retry).toBe(false)
  }
})
