/** Die Antwort der offenen Canvas beim Abschalten gilt nur bis zur nächsten Eingabe (oberflaechen-architektur/23). */
import { followPlugins, off, show } from '../plugins/leaving.views.testutil'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef } from 'vue'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { closePaneKindPanes } from '@src/renderer/src/composables/use-closing-pane-kinds'
import { corePlugins } from '@src/shared/plugins'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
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
