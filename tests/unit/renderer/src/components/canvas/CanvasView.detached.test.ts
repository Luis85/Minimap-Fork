/** Eine Canvas außerhalb beider gezeichneter Tabs, mit echter Texteingabe und Rückfrage (oberflaechen-architektur/23). */
import { flushPromises } from '@vue/test-utils'
import { defineComponent, effectScope, h } from 'vue'
import { expect, it, onTestFinished, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { corePlugins } from '@src/shared/plugins'
import LayoutArea from '@src/renderer/src/components/frame/LayoutArea.vue'
import CanvasTextBody from '@src/renderer/src/components/canvas/CanvasTextBody.vue'
import CanvasView from '@src/renderer/src/components/canvas/CanvasView.vue'
import { useCanvasContext } from '@src/renderer/src/composables/use-canvas-context'
import { closePaneKindPanes } from '@src/renderer/src/composables/use-closing-pane-kinds'
import { single } from '@src/renderer/src/frame/layout'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { useCanvasDocumentsStore } from '@src/renderer/src/stores/canvas-documents'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { node } from '../../composables/use-canvas-document.testutil'
import { text } from '../preview/file-preview.testutil'
import { HASH, TEXT, useCanvasView, written } from './CanvasView.testutil'

vi.mock(
  '@src/renderer/src/preview/renderer',
  async () => (await import('../preview/file-preview-worker.testutil')).rendererMock
)
const flow = await vi.hoisted(async () => (await import('./xyflow-stub.testutil')).flowState())
vi.mock('@xyflow/vue', async () => (await import('./xyflow-stub.testutil')).xyflowModule(flow))
useCanvasView(flow)

// Nur die Zeichenfläche ersetzen. Die Karte hat das Textfeld der App.
const surface = defineComponent({
  setup() {
    const { edit } = useCanvasContext()
    const card = node('a', { text: 'Eins' })
    return () =>
      h(
        'div',
        {
          class: 'vue-flow',
          onDblclick: (event: MouseEvent) => {
            event.stopPropagation()
            edit.begin('a')
          }
        },
        [h(CanvasTextBody, { node: card, measured: true })]
      )
  }
})

const path = 'entwurf.canvas'
const source = { scope: 'project', path } as const
const tick = () => vi.advanceTimersByTimeAsync(1_000)

async function behindSettings(invalid = false) {
  const { wrapper, api } = mountWithApp(LayoutArea, {
    props: { sessions: [] },
    stubs: { EdgeDropZones: true, VueFlow: surface },
    attach: true
  })
  const scope = effectScope()
  const editing = useEditingStore()
  const tabs = useViewTabsStore()
  const docs = useCanvasDocumentsStore()
  const guards = useLeaveGuardsStore()
  scope.run(() => {
    editing.follow()
    useAnswerPluginLeaving()
  })
  onTestFinished(async () => {
    scope.stop()
    wrapper.unmount()
    if (vi.isFakeTimers()) await tick()
  })
  api.app.answerUnsaved.mockImplementation(() => undefined as never)
  api.canvas.save.mockResolvedValue({ kind: 'failed', reason: 'locked', entry: path })
  await tabs.openWorkspaceTab('A', single('p1', { kind: 'file', path }))
  const tab = tabs.frontTab!.id
  const pane = tabs.paneOfFile(path)!
  await flushPromises()
  api.emit('preview.update', { slot: pane, path, preview: text(TEXT, HASH) })
  await vi.waitFor(() => expect(api.canvas.show).toHaveBeenCalledWith({ slot: pane, path }))
  api.emit('canvas.update', { slot: pane, path, state: { kind: 'text', hash: HASH, text: TEXT } })
  await flushPromises()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await wrapper.get('.vue-flow').trigger('dblclick')
  await wrapper.get('textarea.text-field').setValue('Mein Text')
  if (invalid) api.emit('canvas.update', { slot: pane, path, state: { kind: 'text', hash: 'unfertig', text: '{' } })
  expect(await tabs.openWorkspaceTab('B', single('p2'))).toBe(true)
  expect(await useViewStore().navigate({ type: 'page', kind: 'settings' })).toBe(true)
  await flushPromises()
  await tick()
  expect(useViewStore().page).toBe('settings')
  expect(tabs.mountedTabs.map(({ id }) => id)).not.toContain(tab)
  expect(wrapper.findComponent(CanvasView).exists()).toBe(false)
  expect(api.canvas.show.mock.lastCall).toEqual([{ slot: pane }])
  expect(api.listeners('canvas.update')).toBe(0)
  expect(tabs.paneOfFile(path)).toBe(pane)
  expect(editing.asking).toBeUndefined()
  expect(guards.hasGuardedUnsaved(pane)).toBe(true)
  const { document, release } = docs.acquire(source)
  release({ unsaved: true })
  return { api, editing, tabs, pane, tab, document, guards, docs }
}

it.each(['save', 'discard', 'cancel'])('Abschalten der Canvas hinter den Einstellungen mit „%s“', async (choice) => {
  const { api, editing, tabs, pane, document, guards, docs } = await behindSettings()
  expect(written(api).nodes[0]?.['text']).toBe('Mein Text')
  api.canvas.save.mockClear().mockResolvedValue({ kind: 'saved', hash: 'gesichert' })
  api.emit('app.pluginLeaving', { plugin: 'canvas', requestId: 7 })
  await flushPromises()
  expect(api.canvas.save).not.toHaveBeenCalled()
  expect(editing.asking?.choices.map(({ id }) => id)).toEqual(['save', 'discard', 'cancel'])
  editing.asking!.resolve(choice)
  await flushPromises()
  expect(api.app.answerPluginLeaving.mock.calls).toEqual([[{ requestId: 7, allowed: choice !== 'cancel' }]])
  expect(editing.asking).toBeUndefined()
  expect(api.canvas.save).toHaveBeenCalledTimes(choice === 'save' ? 1 : 0)
  if (choice === 'save') expect(written(api).nodes[0]?.['text']).toBe('Mein Text')
  if (choice !== 'cancel') closePaneKindPanes(corePlugins, 'canvas', 'Canvas')
  expect(tabs.paneOfFile(path)).toBe(choice === 'cancel' ? pane : undefined)
  expect(guards.hasGuardedUnsaved(pane)).toBe(choice === 'cancel')
  const next = docs.acquire(source)
  expect(next.document === document).toBe(choice === 'cancel')
  if (choice === 'cancel') expect(next.document.doc.value?.nodes[0]?.text).toBe('Mein Text')
  next.release({ unsaved: true })
})

it('schützt vorgemerkten Text beim Schließen des hinteren Workspace bis zum bestätigten Verwerfen', async () => {
  const { api, editing, tabs, pane, tab, document, docs } = await behindSettings(true)
  for (const choice of ['cancel', 'discard']) {
    const closing = tabs.closeTab(tab)
    await tick()
    expect(editing.asking?.choices.map(({ id }) => id)).toEqual(['discard', 'cancel'])
    expect(document.textDrafts.pending.value).toMatchObject([{ pane, text: 'Mein Text' }])
    editing.asking!.resolve(choice)
    expect(await closing).toBe(choice === 'discard')
  }
  expect(document.textDrafts.pending.value).toEqual([])
  expect(tabs.paneOfFile(path)).toBeUndefined()
  expect(api.canvas.save).not.toHaveBeenCalled()
  expect(await docs.settle(source)).toBe(true)
  api.emit('app.unsavedQuestion', 8)
  expect(api.app.answerUnsaved).toHaveBeenCalledWith({ requestId: 8, unsaved: false })
})
