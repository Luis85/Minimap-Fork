/** Die Canvas der Bibliothek beantwortet das Abschalten, bevor sie etwas schreibt oder verwirft. */
import { beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import { effectScope, shallowRef } from 'vue'
import { deferred } from '@tests/support/deferred'
import { single } from '@src/renderer/src/frame/layout'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { file, page } from '../stores/view.leave.testutil'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useCanvasText } from '@src/renderer/src/composables/use-canvas-text'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { useNavigationGuards } from '@src/renderer/src/stores/leave-guards'
import { doc, node, setup } from '../composables/use-canvas-document.testutil'
import { settle, typedFile } from '../frame/leave-probe.testutil'
import { api, openPage, w } from '../stores/page-answer.testutil'

beforeEach(openPage)

function board() {
  vi.stubGlobal('window', new EventTarget())
  const scope = effectScope()
  const release = vi.fn()
  const { canvas, calls, written } = setup(doc(node('a')))
  const path = 'plan.canvas'
  const mounted = scope.run(() => {
    const edit = useCanvasText(canvas, () => () => undefined)
    const leave = useCanvasLeave({ path, usable: () => true, canvas, edit, release })
    const sync = useWhiteboardSync({
      scope: 'project',
      path,
      canvas,
      files: shallowRef({}),
      sendWatched: vi.fn(),
      leave
    })
    return { sync, edit }
  })
  if (!mounted) throw new Error('Das Board wurde nicht aufgebaut')
  const { sync, edit } = mounted
  sync.start()
  const stop = () => {
    if (!scope.active) return
    sync.stop()
    scope.stop()
  }
  onTestFinished(() => {
    stop()
    vi.unstubAllGlobals()
  })
  function type(text: string) {
    edit.begin('a')
    edit.draft.value = text
    edit.typed()
  }
  return { calls, written, stop, release, edit, type, canvas }
}

const prepare = () => useNavigationGuards().preparePageOff({ kind: 'grid' })

it('fragt vor dem Schreiben und wartet mit dem Speichern auf die übrigen Antworten', async () => {
  const b = board()
  b.type('Entwurf')
  const pending = prepare()
  await settle()
  expect(b.calls).toEqual([])
  expect(w.editing.asking?.choices.map(({ id }) => id)).toEqual(['save', 'discard', 'cancel'])
  w.editing.asking?.resolve('save')
  const [answer] = (await pending) ?? []
  expect(b.calls).toEqual([])
  expect(b.edit.draft.value).toBe('Entwurf')
  expect(await answer?.save?.()).toBe(true)
  expect(b.written(0).nodes[0]?.text).toBe('Entwurf')
  expect(answer?.holds?.()).toBe(true)
  b.type('Später')
  expect(answer?.holds?.()).toBe(false)
})

function waitingBoard() {
  const b = board()
  b.type('Vorgemerkt')
  b.canvas.receive({ kind: 'text', hash: 'kaputt', text: '{' })
  b.edit.end()
  expect(b.canvas.textDrafts.pending.value[0]?.text).toBe('Vorgemerkt')
  return b
}

it('lässt einen nicht schreibbaren Text nach „Speichern“ angemeldet', async () => {
  const b = waitingBoard()
  const pending = prepare()
  await settle()
  w.editing.asking?.resolve('save')
  const [answer] = (await pending) ?? []
  expect(await answer?.save?.()).toBe(false)
  expect(answer?.holds?.()).toBe(false)
  expect(w.guards.pageGuarded()).toBe(true)
  expect(b.canvas.textDrafts.pending.value[0]?.text).toBe('Vorgemerkt')
  expect(b.calls).toEqual([])
})

it('behält den vorgemerkten Text nach „Verwerfen“, wenn ein weiterer Wächter abbricht', async () => {
  const b = waitingBoard()
  const later = vi.fn(async () => false)
  const off = w.guards.guardPage(later, () => true)
  const pending = prepare()
  await settle()
  w.editing.asking?.resolve('discard')
  expect(await pending).toBeUndefined()
  expect(later).toHaveBeenCalledOnce()
  off()
  expect(w.guards.pageGuarded()).toBe(true)
  const again = prepare()
  await settle()
  expect(w.editing.asking?.choices.map(({ id }) => id)).toEqual(['save', 'discard', 'cancel'])
  w.editing.asking?.resolve('discard')
  const [answer] = (await again) ?? []
  expect(answer?.holds?.()).toBe(true)
  expect(w.guards.pageGuarded()).toBe(true)
  answer?.finish?.()
  b.stop()
  expect(b.canvas.textDrafts.pending.value).toEqual([])
  expect(b.release).toHaveBeenCalledWith({ unsaved: true, discard: true })
  expect(b.calls).toEqual([])
})

it('fragt nur bei einer Änderung und lässt den Text nach „Abbrechen“ beim Seitenwechsel still sichern', async () => {
  const b = board()
  expect(prepare()).toBeUndefined()
  b.type('Mein Text')
  const pending = prepare()
  await settle()
  w.editing.asking?.resolve('cancel')
  expect(await pending).toBeUndefined()
  expect(b.calls).toEqual([])
  expect(b.edit.hasUnsaved()).toBe(true)
  expect(await w.guards.confirmPage({ kind: 'grid' })).toBe(true)
  expect(b.written(0).nodes[0]?.text).toBe('Mein Text')
  expect(prepare()).toBeUndefined()
})

it('bezieht „Verwerfen“ auch bei weiterhin ungesichertem Text nur auf die bestätigte Eingabe', async () => {
  const b = board()
  b.type('Mein Text')
  const pending = prepare()
  await settle()
  w.editing.asking?.resolve('discard')
  const [answer] = (await pending) ?? []
  expect(answer?.of).toEqual(w.guards.pageUnsaved())
  expect(answer?.holds?.()).toBe(true)
  b.type('Weitergeschrieben')
  expect(answer?.holds?.()).toBe(false)
  expect(await w.guards.confirmPage({ kind: 'grid' })).toBe(true)
  expect(b.written(0).nodes[0]?.text).toBe('Weitergeschrieben')
})

it.each([false, true])(
  'übernimmt beim Abschalten kein vorläufiges Verwerfen eines Workspace-Wechsels (Datei geschrieben %s)',
  async (saved) => {
    w.offer()
    const scope = effectScope()
    scope.run(() => useAnswerPluginLeaving())
    onTestFinished(() => scope.stop())
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    const saving = deferred<boolean>()
    const { guard } = typedFile('a.md', 'Eins')
    const save = vi.fn(async () => (await saving.promise) && guard.autoSave())
    w.editing.register(w.view.panes[0]!.id, { ...guard, autoSave: save })
    await w.view.navigate(page('whiteboards'))
    const b = waitingBoard()
    const went = w.view.switchWorkspace(single('neu', file('z.md')))
    await w.answer('discard')
    await w.answer('save')
    await settle()
    expect(save).toHaveBeenCalledOnce()
    api.emit('app.pluginLeaving', { plugin: 'canvas', requestId: 7 })
    await settle()
    expect(api.app.answerPluginLeaving).toHaveBeenCalledWith({ requestId: 7, allowed: false })
    saving.resolve(saved)
    expect(await went).toBe(saved)
    if (saved) {
      expect(w.view.page).toBeUndefined()
      b.stop()
      expect(b.canvas.textDrafts.pending.value).toEqual([])
      return
    }
    expect(w.view.page).toBe('whiteboards')
    expect(w.guards.pageGuarded()).toBe(true)
    expect(b.canvas.textDrafts.pending.value[0]?.text).toBe('Vorgemerkt')
    // Ein neuer Versuch gehört wieder der Bibliothek.
    const again = prepare()
    await w.answer('cancel')
    expect(await again).toBeUndefined()
  }
)
