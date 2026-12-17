import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { fakeApi } from '../../../api-module'
import { usePluginStates } from '@src/renderer/src/composables/use-plugin-states'
import { pluginWindowCommands } from '@src/renderer/src/plugins'
import { useViewStore } from '@src/renderer/src/stores/view'

beforeEach(() => {
  fakeApi()
  setActivePinia(createPinia())
})

describe('Renderer-Teile mit dem Schalter der Liste (erweiterungen/07, Q11)', () => {
  it('geht eine Erweiterung aus, schließt ihre offene Seite zum Raster, und ihr Befehl tut nichts mehr', async () => {
    const view = useViewStore()
    // Die Übergänge der Ansicht sind geplant: warten, bis die Seite steht.
    const pageIs = (page: string | undefined) => vi.waitFor(() => expect(view.page).toBe(page))
    const owner = effectScope()
    const commands = owner.run(() => pluginWindowCommands())!
    commands['system-monitor']?.()
    await pageIs('monitor')

    usePluginStates().setEnabled('system-monitor', false)
    await nextTick()
    await pageIs(undefined)
    commands['system-monitor']?.()
    await nextTick()
    expect(view.page).toBeUndefined()

    usePluginStates().setEnabled('system-monitor', true)
    await nextTick()
    commands['system-monitor']?.()
    await pageIs('monitor')
    owner.stop()
  })
})
