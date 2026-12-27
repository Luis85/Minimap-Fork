/** Die Probe stellt Ansichten und den alten Wächter des Felds nebeneinander (oberflaechen-architektur/23). */
import { createPinia, setActivePinia } from 'pinia'
import { expect, vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { draftView, fileView } from '../frame/leave-probe.testutil'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewStore } from '@src/renderer/src/stores/view'

vi.mock('@src/shared/plugins', async () => {
  const { definePlugin } = await import('@src/shared/plugins/define')
  const probe = definePlugin({
    id: 'probe',
    contract: {},
    messages: { de: {}, en: {} },
    settings: {},
    menuCommands: {},
    pages: { tafel: {} },
    paneKinds: { probe: { files: ['.probe'] } }
  })
  return { corePlugins: [probe] }
})

export let api: FakeApi
export let a: ReturnType<typeof draftView>
export let other: ReturnType<typeof draftView>
export let files: ReturnType<typeof fileView>

export function followPlugins() {
  api = fakeApi()
  setActivePinia(createPinia())
  a = draftView('probe.a')
  other = draftView('andere.a')
  files = fileView('probe.files', '.probe')
  usePluginRegisterStore().connectViews(() => [
    { id: 'probe', slots: {} as never, capabilities: {}, views: [a.view] },
    { id: 'andere', slots: {} as never, capabilities: {}, views: [other.view] }
  ])
  const scope = effectScope()
  scope.run(() => useAnswerPluginLeaving())
  return () => scope.stop()
}

export const show = (path: string) => useViewStore().navigate({ type: 'show', content: { kind: 'file', path } })

/** Der Hauptprozess fragt vor dem Abschalten; zurück kommt, ob das Fenster zustimmt. */
export async function off(requestId: number): Promise<boolean> {
  api.emit('app.pluginLeaving', { requestId, plugin: 'probe' })
  let allowed: boolean | undefined
  await vi.waitFor(() => {
    allowed = api.app.answerPluginLeaving.mock.calls.find(([answer]) => answer.requestId === requestId)?.[0].allowed
    expect(allowed).toBeDefined()
  })
  return allowed!
}
