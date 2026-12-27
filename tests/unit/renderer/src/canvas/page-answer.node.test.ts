/** Neue Eingaben auf der Whiteboard-Seite beim Abschalten und beim Seitenwechsel (oberflaechen-architektur/23). */
import { effectScope, ref, shallowRef } from 'vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { settle } from '../frame/leave-probe.testutil'
import { api, guard, openPage, w } from '../stores/page-answer.testutil'
import { page } from '../stores/view.leave.testutil'

beforeEach(openPage)

it('lehnt das Abschalten bei neuer Eingabe nach der Seitenantwort ab', async () => {
  const scope = effectScope()
  try {
    scope.run(() => useAnswerPluginLeaving())
    const first = guard()
    api.emit('app.pluginLeaving', { requestId: 7, plugin: 'canvas' })
    await settle()
    expect(first.ask).toHaveBeenCalledOnce()
    first.yes()
    first.draft.state = 'neu'
    await settle()
    expect(api.app.answerPluginLeaving.mock.calls).toEqual([[{ requestId: 7, allowed: false }]])
    expect(w.view.page).toBe('whiteboards')
  } finally {
    scope.stop()
  }
})

it('lässt eine spätere Zeichnung auf dem bereits gesicherten Whiteboard stehen', async () => {
  vi.stubGlobal('window', new EventTarget())
  const scope = effectScope()
  const doc = shallowRef({ nodes: ['alt'] })
  const dirty = ref(true)
  const canvas = { doc, dirty, receive: vi.fn(), flush: vi.fn(async () => ((dirty.value = false), true)) }
  const edit = { editing: ref<string>(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
  const parts = { path: 'p.canvas', usable: () => true, canvas, edit, release: vi.fn() }
  try {
    const sync = scope.run(() => {
      const leave = useCanvasLeave(parts as never)
      const board = { path: parts.path, canvas, files: shallowRef({}), sendWatched: vi.fn(), leave }
      return useWhiteboardSync({ scope: 'project', ...board })
    })!
    sync.start()
    const second = guard()
    const moving = w.view.navigate(page('archive'))
    await settle()
    expect(dirty.value).toBe(false)
    expect(second.ask).toHaveBeenCalledOnce()
    doc.value = { nodes: ['neu'] }
    dirty.value = true
    second.yes()
    expect(await moving).toBe(false)
    expect(w.view.page).toBe('whiteboards')
    expect(canvas.flush).toHaveBeenCalledOnce()
    sync.stop()
  } finally {
    scope.stop()
    vi.unstubAllGlobals()
  }
})
