/** Die alten Wächter einer Canvas im Feld und auf der Whiteboard-Seite (oberflaechen-architektur/23). */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, shallowRef } from 'vue'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { single } from '@src/renderer/src/frame/layout'
import { settle, slowSave } from '../frame/leave-probe.testutil'
import {
  answers,
  api,
  besideFile,
  choose,
  closeFront,
  followWindow,
  scope,
  w
} from '../stores/old-guards.leave.testutil'
import { file, page } from '../stores/view.leave.testutil'

beforeEach(() => followWindow(false))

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
