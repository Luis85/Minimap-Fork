/** Zeichnen auf der Whiteboard-Seite, während ein anderer Tab schließt (oberflaechen-architektur/23). */
import { expect, it, vi } from 'vitest'
import { ref, shallowRef } from 'vue'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { single } from '@src/renderer/src/frame/layout'
import { duringLeave, edited, isOpen } from '../stores/leave-meanwhile.testutil'
import { choose, scope, w } from '../stores/old-guards.leave.testutil'
import { file, page } from '../stores/view.leave.testutil'

duringLeave(() => {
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
})
