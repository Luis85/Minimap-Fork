/**
 * „Verwerfen“ an der Canvas beim Wechsel des Workspace und beim Abschalten (oberflaechen-architektur/23): Es gilt dem
 * Stand, zu dem gefragt wurde. Bricht ein späterer Schritt ab und der Nutzer zeichnet weiter, wird wieder geschrieben.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useEditingStore } from '@src/renderer/src/stores/editing'

beforeEach(() => {
  fakeApi()
  setActivePinia(createPinia())
})

async function discarded() {
  const doc = shallowRef<object>({ nodes: [] })
  const flush = vi.fn(async () => true)
  const edit = { editing: ref<string>(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
  const release = vi.fn()
  vi.spyOn(useEditingStore(), 'askUnsaved').mockResolvedValue('discard')
  const leave = effectScope().run(() =>
    useCanvasLeave({
      path: 'plan.canvas',
      usable: () => true,
      canvas: { doc, dirty: ref(true), flush } as never,
      edit: edit as never,
      release
    })
  )!
  return { doc, edit, flush, release, leave, decision: (await leave.prepareLeave())! }
}
type Canvas = Awaited<ReturnType<typeof discarded>>
const goOn = [
  ['gezeichnet', ({ doc }: Canvas) => (doc.value = { nodes: ['neu'] })],
  ['ein Textfeld geöffnet', ({ edit }: Canvas) => (edit.editing.value = 'n1')],
  ['darin getippt', ({ edit }: Canvas) => (edit.draft.value = 'neu')]
] as const

describe('„Verwerfen“ an der Canvas', () => {
  it('verwirft beim Schließen, was da stand, ohne zu schreiben', async () => {
    const { decision, flush, release, leave } = await discarded()
    expect(decision.holds!()).toBe(true)
    decision.finish!()
    leave.close()
    expect(flush).not.toHaveBeenCalled()
    expect(release).toHaveBeenCalledWith({ unsaved: true, discard: true })
  })

  it.each(goOn)('nach der Antwort %s: Sie gilt nicht mehr', async (_what, change) => {
    const canvas = await discarded()
    change(canvas)
    expect(canvas.decision.holds!()).toBe(false)
  })

  it.each(goOn)('nach dem Verwerfen weiter %s: Das Neue wird geschrieben', async (_what, change) => {
    const canvas = await discarded()
    canvas.decision.finish!()
    change(canvas)
    canvas.leave.close()
    await vi.waitFor(() => expect(canvas.release).toHaveBeenCalled())
    expect(canvas.flush).toHaveBeenCalled()
    expect(canvas.release).toHaveBeenCalledWith({ unsaved: false, discard: false })
  })
})
