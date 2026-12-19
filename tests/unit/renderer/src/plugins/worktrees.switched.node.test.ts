/**
 * Die Beiträge der Worktrees folgen dem Schalter der Liste (erweiterungen/08); aus `switched-slots.node.test.ts`
 * hierher gezogen, damit der Kern ohne die Worktrees übersetzt (Probe „Entfernen“, erweiterungen/22).
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { fakeApi } from '../../../api-module'
import { usePluginStates } from '@src/renderer/src/composables/use-plugin-states'
import { useRibbonLayout } from '@src/renderer/src/composables/use-ribbon-layout'
import { providePluginSlots } from '@src/renderer/src/plugins'
import { useCapabilitiesStore } from '@src/renderer/src/stores/capabilities'
import { usePluginSlotsStore } from '@src/renderer/src/stores/plugin-slots'

beforeEach(() => {
  fakeApi()
  setActivePinia(createPinia())
})

describe('Worktrees mit dem Schalter der Liste (erweiterungen/08, nur die Verwaltung)', () => {
  it('abgeschaltet sind Liste, Zähler, Suche, Rückfragen, Hinweise am Ticket und Ansicht weg, ohne Neustart', async () => {
    providePluginSlots()
    const slots = usePluginSlotsStore()
    const filled = () => ({
      lists: slots.sidebarLists.map(([area]) => area).includes('worktrees'),
      counts: Object.keys(slots.counts).includes('worktrees'),
      sources: slots.searchSources.length,
      dialogs: slots.dialogs.length,
      hints: slots.ticketHints.length,
      // Die Ansicht kommt über die Fähigkeit `worktree-view` (erweiterungen/26).
      view: useCapabilitiesStore().get('worktree-view') !== undefined
    })
    const on = { lists: true, counts: true, sources: 2, dialogs: 1, hints: 1, view: true }
    expect(filled()).toEqual(on)

    usePluginStates().setEnabled('worktrees', false)
    await nextTick()
    expect(filled()).toEqual({ lists: false, counts: false, sources: 1, dialogs: 0, hints: 0, view: false })

    usePluginStates().setEnabled('worktrees', true)
    await nextTick()
    expect(filled()).toEqual(on)
  })

  it('der Ribbon-Bereich Worktrees steht abgeschaltet nicht im Ribbon', async () => {
    const layout = useRibbonLayout()
    expect(layout.order.value).toContain('worktrees')
    usePluginStates().setEnabled('worktrees', false)
    await nextTick()
    expect(layout.visible.value).not.toContain('worktrees')
  })
})
