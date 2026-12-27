/** Eine in der Dateivorschau bearbeitete Canvas bleibt beim Fensterschluss geschützt (oberflaechen-architektur/23). */
import { flushPromises } from '@vue/test-utils'
import { effectScope } from 'vue'
import { it, expect, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import LayoutArea from '@src/renderer/src/components/frame/LayoutArea.vue'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useCanvasDocumentsStore } from '@src/renderer/src/stores/canvas-documents'
import { TEXT, HASH, press, useCanvasView } from './CanvasView.testutil'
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
