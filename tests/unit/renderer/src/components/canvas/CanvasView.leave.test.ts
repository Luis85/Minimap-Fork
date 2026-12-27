/** Eine in der Dateivorschau bearbeitete Canvas bleibt beim Fensterschluss geschützt (oberflaechen-architektur/23). */
import { flushPromises } from '@vue/test-utils'
import { defineComponent, effectScope, h } from 'vue'
import { it, expect, onTestFinished, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import CanvasView from '@src/renderer/src/components/canvas/CanvasView.vue'
import CanvasTextBody from '@src/renderer/src/components/canvas/CanvasTextBody.vue'
import { useCanvasContext } from '@src/renderer/src/composables/use-canvas-context'
import WhiteboardEditor from '@src/renderer/src/components/whiteboards/WhiteboardEditor.vue'
import { useWhiteboardEditorStore } from '@src/renderer/src/stores/whiteboard-editor'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import LayoutArea from '@src/renderer/src/components/frame/LayoutArea.vue'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useCanvasDocumentsStore } from '@src/renderer/src/stores/canvas-documents'
import { node } from '../../composables/use-canvas-document.testutil'
import { TEXT, HASH, press, useCanvasView, written } from './CanvasView.testutil'
import { text } from '../preview/file-preview.testutil'

vi.mock(
  '@src/renderer/src/preview/renderer',
  async () => (await import('../preview/file-preview-worker.testutil')).rendererMock
)
const flow = await vi.hoisted(async () => (await import('./xyflow-stub.testutil')).flowState())
vi.mock('@xyflow/vue', async () => (await import('./xyflow-stub.testutil')).xyflowModule(flow))
useCanvasView(flow)

it('fragt auch nach einer Karte, deren Tab dahinter steht und deren Verschiebung nicht auf die Platte kam', async () => {
  const path = 'projekt.canvas'
  const { wrapper, api } = mountWithApp(LayoutArea, {
    props: { sessions: [] },
    stubs: { EdgeDropZones: true },
    attach: true
  })
  const scope = effectScope()
  try {
    const editing = useEditingStore()
    const tabs = useViewTabsStore()
    scope.run(() => editing.follow())
    api.canvas.save.mockResolvedValue({ kind: 'failed', reason: 'locked', entry: path })
    await tabs.openInNewTab({ content: { kind: 'file', path } })
    const original = tabs.frontTab!.id
    const pane = tabs.paneOfFile(path)!
    await flushPromises()
    api.emit('preview.update', { slot: pane, path, preview: text(TEXT, HASH) })
    await vi.waitFor(() => expect(api.canvas.show).toHaveBeenCalledWith({ slot: pane, path }))
    api.emit('canvas.update', { slot: pane, path, state: { kind: 'text', text: TEXT, hash: HASH } })
    await flushPromises()
    flow.selectedNodes.value = [{ id: 'a' }]
    await flushPromises()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    press('ArrowRight')
    await flushPromises()
    await tabs.openInNewTab({ content: { kind: 'file', path: 'neu.txt' } })
    await flushPromises()
    expect(tabs.mountedTabs.some((tab) => tab.id === original)).toBe(false)
    expect(tabs.paneOfFile(path)).toBe(pane)
    expect(api.canvas.show).toHaveBeenCalledWith({ slot: pane })
    await vi.advanceTimersByTimeAsync(1_000)
    expect(api.canvas.save).toHaveBeenCalled()

    api.emit('app.leaveRequested', 61)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(api.app.answerLeave).not.toHaveBeenCalled()
    expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 61 })
    editing.asking!.resolve('cancel')
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 61, allowed: false })
    const { document, release } = useCanvasDocumentsStore().acquire({ scope: 'project', path })
    expect(document.doc.value?.nodes[0]?.x).toBe(10)
    expect(document.dirty.value).toBe(true)
    release({ unsaved: true })
  } finally {
    scope.stop()
    wrapper.unmount()
    vi.useRealTimers()
  }
})

/** In der Fläche liegt die erste Karte mit ihrem echten Textfeld. */
const textSurface = defineComponent({
  setup() {
    const { edit } = useCanvasContext()
    const first = node('a', { text: 'Eins' })
    return () =>
      h('div', { class: 'vue-flow' }, [
        h('button', { class: 'begin-text', onClick: () => edit.begin(first.id) }, 'Bearbeiten'),
        h(CanvasTextBody, { node: first, measured: true })
      ])
  }
})

async function openPreview(path: string) {
  const { wrapper, api, pinia } = mountWithApp(LayoutArea, {
    props: { sessions: [] },
    stubs: { EdgeDropZones: true, VueFlow: textSurface },
    attach: true
  })
  const scope = effectScope()
  const editing = useEditingStore()
  const tabs = useViewTabsStore()
  scope.run(() => editing.follow())
  api.app.answerUnsaved.mockImplementation(() => undefined as never)
  api.canvas.save.mockResolvedValue({ kind: 'failed', reason: 'locked', entry: path })
  await tabs.openInNewTab({ content: { kind: 'file', path } })
  const original = tabs.frontTab!.id
  const pane = tabs.paneOfFile(path)!
  const show = async (valid = true) => {
    await flushPromises()
    api.emit('preview.update', { slot: pane, path, preview: text(TEXT, HASH) })
    await vi.waitFor(() => expect(api.canvas.show.mock.lastCall?.[0]).toMatchObject({ slot: pane, path }))
    if (valid) api.emit('canvas.update', { slot: pane, path, state: { kind: 'text', text: TEXT, hash: HASH } })
    await flushPromises()
  }
  await show()
  return { wrapper, api, pinia, scope, editing, tabs, pane, original, show }
}

async function textTab(board: boolean) {
  const path = board ? 'geteilt.canvas' : 'allein.canvas'
  const { wrapper, api, pinia, scope, editing, tabs, pane, original, show } = await openPreview(path)
  const library = board && mountWithApp(CanvasView, { props: { path, scope: 'project', active: false }, api, pinia })
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(async () => {
    scope.stop()
    wrapper.unmount()
    if (library) library.wrapper.unmount()
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(1_000)
  })
  await wrapper.get('button.begin-text').trigger('click')
  const field = wrapper.get<HTMLTextAreaElement>('textarea.text-field')
  expect(field.element.value).toBe('Eins')
  await field.setValue('Nutzertext')
  api.emit('canvas.update', { slot: pane, path, state: { kind: 'text', text: '{', hash: 'unvollständig' } })
  await flushPromises()
  expect(field.element.readOnly).toBe(true)
  expect(field.element.value).toBe('Nutzertext')
  await field.trigger('blur')
  expect(await tabs.openInNewTab({ content: { kind: 'file', path: 'neu.txt' } })).toBe(true)
  await flushPromises()
  expect(tabs.mountedTabs.some((tab) => tab.id === original)).toBe(false)
  expect(api.canvas.show.mock.lastCall).toEqual([{ slot: pane }])
  api.emit('app.unsavedQuestion', 60)
  expect(api.app.answerUnsaved).toHaveBeenCalledWith({ requestId: 60, unsaved: true })
  expect(await useCanvasDocumentsStore().settle({ scope: 'project', path })).toBe(false)
  expect(await tabs.showTab(original)).toBe(true)
  expect(api.canvas.save).not.toHaveBeenCalled()
  return { api, editing, show, path, pinia }
}

it.each([false, true])(
  'schützt den Text bei kurz ungültiger Datei und Neuaufbau, Bibliothek offen %s',
  async (board) => {
    const { api, editing, show } = await textTab(board)
    await show()
    api.emit('app.leaveRequested', 61)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(written(api).nodes[0]?.['text']).toBe('Nutzertext')
    expect(api.app.answerLeave).not.toHaveBeenCalled()
    expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 61 })
    editing.asking!.resolve('cancel')
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 61, allowed: false })

    api.canvas.save.mockClear().mockResolvedValue({ kind: 'saved', hash: 'neu' })
    api.emit('app.leaveRequested', 62)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(api.canvas.save).toHaveBeenCalledOnce()
    expect(written(api).nodes[0]?.['text']).toBe('Nutzertext')
    expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 62, allowed: true })
  }
)

it('fragt beide Ansichten nur einmal und widerruft bei einer später übernommenen Eingabe', async () => {
  const { api, editing, show } = await textTab(true)
  await show(false)
  api.emit('app.leaveRequested', 63)
  await flushPromises()
  expect(api.canvas.save).not.toHaveBeenCalled()
  editing.asking!.resolve('discard')
  await flushPromises()
  expect(editing.asking).toBeUndefined()
  expect(api.app.answerLeave.mock.calls).toEqual([[{ requestId: 63, allowed: true }]])
  api.emit('app.unsavedQuestion', 64)
  expect(api.app.answerUnsaved).toHaveBeenCalledWith({ requestId: 64, unsaved: true })
  await show()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(api.app.answerLeave.mock.calls).toEqual([
    [{ requestId: 63, allowed: true }],
    [{ requestId: 63, allowed: false }]
  ])
  expect(written(api).nodes[0]?.['text']).toBe('Nutzertext')
  api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
  api.emit('app.leaveRequested', 65)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 65, allowed: true })
})

it('hält vorgemerkten Projekttext vom gleichnamigen persönlichen Board fern', async () => {
  const { api, path, pinia, show } = await textTab(false)
  const personal = mountWithApp(CanvasView, {
    props: { path, scope: 'personal', active: true },
    api,
    pinia,
    stubs: { VueFlow: textSurface }
  })
  api.emit('whiteboardLibrary.update', { scope: 'personal', path, state: { kind: 'text', text: TEXT, hash: HASH } })
  await flushPromises()
  await personal.wrapper.get('button.begin-text').trigger('click')
  expect(personal.wrapper.get<HTMLTextAreaElement>('textarea.text-field').element.value).toBe('Eins')
  personal.wrapper.unmount()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(api.whiteboardLibrary.save).not.toHaveBeenCalled()
  expect(api.canvas.save).not.toHaveBeenCalled()
  api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
  await show()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(api.canvas.save).toHaveBeenCalledOnce()
  expect(written(api).nodes[0]?.['text']).toBe('Nutzertext')
})

it.each(['Tab', 'Bibliothek'])(
  'verwirft nach einem Abbruch nur die eigene vorgemerkte Eingabe im Bereich %s',
  async (where) => {
    const path = where + '.canvas'
    const { wrapper, api, pinia, scope, editing, tabs, pane, original } = await openPreview(path)
    const inTab = where === 'Tab'
    const board = { scope: 'project', path, name: 'Plan' } as const
    const mountBoard = async () => {
      const { wrapper } = mountWithApp(WhiteboardEditor, {
        api,
        pinia,
        props: { board },
        stubs: { VueFlow: textSurface },
        attach: true
      })
      await vi.waitFor(() =>
        expect(api.whiteboardLibrary.show.mock.lastCall?.[0]).toMatchObject({ scope: 'project', path })
      )
      await flushPromises()
      return wrapper
    }
    let library = await mountBoard()
    api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const actor = inTab ? wrapper : library
      await actor.get('button.begin-text').trigger('click')
      const field = actor.get<HTMLTextAreaElement>('textarea.text-field')
      await field.setValue('Verworfen')
      api.emit('canvas.update', { slot: pane, path, state: { kind: 'text', text: '{', hash: 'unvollständig' } })
      await flushPromises()
      expect(field.element.readOnly).toBe(true)
      await field.trigger('blur')
      if (inTab) {
        expect(useLeaveGuardsStore().pageGuarded()).toBe(false)
        library.unmount()
        library = await mountBoard()
        expect(useLeaveGuardsStore().pageGuarded()).toBe(false)
      }
      for (const choice of ['cancel', 'discard']) {
        const closing = inTab ? tabs.closeTab(original) : useWhiteboardEditorStore().leave()
        await vi.advanceTimersByTimeAsync(1_000)
        expect(editing.asking!.choices.map((one) => one.id)).toEqual(['discard', 'cancel'])
        editing.asking!.resolve(choice)
        await flushPromises()
        expect(editing.asking).toBeUndefined()
        expect(await closing).toBe(choice === 'discard')
      }
      if (!inTab) library.unmount()
      await flushPromises()
      const state = { kind: 'text', text: TEXT, hash: HASH } as const
      if (inTab) api.emit('whiteboardLibrary.update', { scope: 'project', path, state })
      else api.emit('canvas.update', { slot: pane, path, state })
      await vi.advanceTimersByTimeAsync(1_000)
      const remaining = inTab ? library : wrapper
      await remaining.get('button.begin-text').trigger('click')
      expect(remaining.get<HTMLTextAreaElement>('textarea.text-field').element.value).toBe('Eins')
      expect(api.canvas.save).not.toHaveBeenCalled()
    } finally {
      scope.stop()
      if (inTab) library.unmount()
      wrapper.unmount()
      await vi.advanceTimersByTimeAsync(1_000)
    }
  }
)

it('lässt den Tab nach einer Kollision offen und schreibt den wiederhergestellten Text auf dem Fremdstand', async () => {
  const path = 'konflikt.canvas'
  const { wrapper, api, scope, editing, tabs, pane, original } = await openPreview(path)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    await wrapper.get('button.begin-text').trigger('click')
    const field = wrapper.get<HTMLTextAreaElement>('textarea.text-field')
    await field.setValue('Mein Text')
    await field.trigger('blur')
    api.canvas.save
      .mockResolvedValueOnce({
        kind: 'changed',
        state: { kind: 'text', text: TEXT.replace('Eins', 'Extern'), hash: 'extern' }
      })
      .mockResolvedValue({ kind: 'saved', hash: 'fertig' })
    const closing = tabs.closeTab(original)
    await vi.advanceTimersByTimeAsync(1_000)
    await flushPromises()
    expect(editing.asking!.choices.map((one) => one.id)).toEqual(['discard', 'cancel'])
    editing.asking!.resolve('cancel')
    expect(await closing).toBe(false)
    expect(tabs.paneOfFile(path)).toBe(pane)
    expect(await useCanvasDocumentsStore().settle({ scope: 'project', path })).toBe(false)
    expect(api.canvas.save).toHaveBeenCalledOnce()
    await wrapper.get('.is-overwritten button').trigger('click')
    await vi.advanceTimersByTimeAsync(1_000)
    expect(await tabs.closeTab(original)).toBe(true)
    expect(api.canvas.save).toHaveBeenCalledTimes(2)
    expect(api.canvas.save.mock.lastCall?.[0].baseHash).toBe('extern')
    expect(written(api).nodes[0]?.['text']).toBe('Mein Text')
  } finally {
    scope.stop()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(1_000)
    vi.useRealTimers()
  }
})
