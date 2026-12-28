/** Die Antwort der offenen Canvas beim Abschalten gilt nur bis zur nächsten Eingabe (oberflaechen-architektur/23). */
import { followPlugins, off, show } from '../plugins/leaving.views.testutil'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef } from 'vue'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { closePaneKindPanes } from '@src/renderer/src/composables/use-closing-pane-kinds'
import { corePlugins } from '@src/shared/plugins'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { single } from '@src/renderer/src/frame/layout'
import { settle } from '../frame/leave-probe.testutil'
import { useViewStore } from '@src/renderer/src/stores/view'

beforeEach(followPlugins)

describe('Was das Abschalten nicht mitnimmt', () => {
  it.each(['save', 'discard'] as const)(
    'auch eine Canvas: Nach „%s“ schließt ihr Feld, nur mit einer neuen Eingabe bleibt es',
    async (choice) => {
      for (const goesOn of [false, true]) {
        await show('a.probe')
        const pane = useViewStore().panes[0]!.id
        const doc = shallowRef<object>({ nodes: ['alt'] })
        const dirty = ref(true)
        const edit = { editing: ref<string>(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
        const canvas = { doc, dirty, flush: async () => ((dirty.value = false), true) }
        const parts = { path: 'a.probe', usable: () => true, canvas, edit, release: () => undefined }
        const leave = effectScope().run(() => useCanvasLeave(parts as never))!
        useLeaveGuardsStore().registerLeaveGuard(pane, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
        const going = off(goesOn ? 2 : 1)
        await vi.waitFor(() => expect(useEditingStore().asking).toBeDefined())
        useEditingStore().asking!.resolve(choice)
        expect(await going).toBe(true)
        if (goesOn) {
          doc.value = { nodes: ['alt', 'neu'] }
          dirty.value = true
        }
        closePaneKindPanes(corePlugins, 'probe', 'Probe')
        expect(useViewStore().panes).toHaveLength(goesOn ? 1 : 0)
      }
    }
  )
})

it('fragt die Canvas des Workspace hinter der Einstellungsseite', async () => {
  const tabs = useViewTabsStore()
  const view = useViewStore()
  const editing = useEditingStore()
  const path = 'entwurf.probe'
  expect(await tabs.openWorkspaceTab('alt', single('p1', { kind: 'file', path }))).toBe(true)
  const pane = tabs.paneOfFile(path)!
  const dirty = ref(true)
  const canvas = { doc: shallowRef({ nodes: ['Eins'] }), dirty, flush: vi.fn(async () => true) }
  const edit = { editing: ref<string>(), draft: ref(''), end: vi.fn(), hasUnsaved: () => false }
  const scope = effectScope()
  try {
    const leave = scope.run(() =>
      useCanvasLeave({ pane, path, usable: () => true, canvas, edit, release: vi.fn() } as never)
    )!
    useLeaveGuardsStore().registerLeaveGuard(pane, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
    expect(await view.navigate({ type: 'page', kind: 'settings' })).toBe(true)
    expect(view.panes).toEqual([])
    expect(tabs.tabPanes.map(({ id }) => id)).toContain(pane)
    const going = off(45)
    await settle()
    const choices = editing.asking?.choices.map(({ id }) => id)
    editing.asking?.resolve('cancel')
    expect(await going).toBe(false)
    expect(choices).toEqual(['save', 'discard', 'cancel'])
    expect(canvas.flush).not.toHaveBeenCalled()
    expect(tabs.paneOfFile(path)).toBe(pane)
    expect(view.page).toBe('settings')
  } finally {
    scope.stop()
  }
})
