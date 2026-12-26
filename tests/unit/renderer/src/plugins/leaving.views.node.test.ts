/**
 * Ansichten mit `leave` vor dem Abschalten ihrer Erweiterung (oberflaechen-architektur/23, Entscheidung 125), dazu die
 * offene Canvas: „Speichern, Verwerfen, Abbrechen“ wie bisher, und gewirkt wird erst nach allen Antworten.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { draftView } from '../frame/leave-probe.testutil'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'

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

let api: FakeApi
let a: ReturnType<typeof draftView>
let other: ReturnType<typeof draftView>
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  a = draftView('probe.a')
  other = draftView('andere.a')
  usePluginRegisterStore().connectViews(() => [
    { id: 'probe', slots: {} as never, capabilities: {}, views: [a.view] },
    { id: 'andere', slots: {} as never, capabilities: {}, views: [other.view] }
  ])
  const scope = effectScope()
  scope.run(() => useAnswerPluginLeaving())
  return () => scope.stop()
})

/** Der Hauptprozess fragt vor dem Abschalten; zurück kommt, ob das Fenster zustimmt. */
async function off(requestId: number): Promise<boolean> {
  api.emit('app.pluginLeaving', { requestId, plugin: 'probe' })
  let allowed: boolean | undefined
  await vi.waitFor(() => {
    allowed = api.app.answerPluginLeaving.mock.calls.find(([answer]) => answer.requestId === requestId)?.[0].allowed
    expect(allowed).toBeDefined()
  })
  return allowed!
}

const openPage = (kind: string) => useViewStore().navigate({ type: 'page', kind: kind as never })

describe('Ansichten mit `leave` vor dem Abschalten', () => {
  it('auch in einem Tab dahinter wird gefragt, mit eigenem Anlass; Bleiben lässt sie an', async () => {
    await openPage('probe.a')
    await useViewTabsStore().keepTab(useViewTabsStore().frontTab!.id)
    a.write()
    await openPage('andere.a')
    other.write()
    a.respond = async () => 'stay'
    expect(await off(1)).toBe(false)
    expect(a.calls).toEqual([{ contents: [{}], why: { kind: 'extension-off' } }])
    expect(api.app.focusWindow).toHaveBeenCalled()
    expect([a.has(), other.calls.length]).toEqual([true, 0])
    a.respond = async (contents) => contents.map(a.discard)
    expect(await off(2)).toBe(true)
    expect([a.has(), useViewStore().page]).toEqual([false, 'andere.a'])
  })

  it('von ihrer eigenen Seite geht das Fenster nach der Zustimmung schon weg; später fragt nichts mehr', async () => {
    await openPage('probe.a')
    a.write()
    expect(await off(1)).toBe(true)
    expect(useViewStore().view).toEqual({ kind: 'grid' })
  })

  it('ohne Ungespeichertes fragt nichts, und das Fenster bleibt, wo es ist', async () => {
    await openPage('probe.a')
    expect(await off(1)).toBe(true)
    expect(a.calls).toEqual([])
    expect(api.app.focusWindow).not.toHaveBeenCalled()
    expect(useViewStore().page).toBe('probe.a')
  })

  it('wirft `leave`, bleibt die Erweiterung an', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await openPage('probe.a')
    a.write()
    a.respond = () => Promise.reject(new Error('kaputt'))
    expect(await off(1)).toBe(false)
    expect(a.has()).toBe(true)
    report.mockRestore()
  })
})

describe('Die offene Canvas vor dem Abschalten', () => {
  /** Ein Feld mit `a.probe`; `choice` ist die Antwort auf „Speichern, Verwerfen, Abbrechen“. */
  async function canvas(choice: 'save' | 'discard' | 'cancel') {
    const view = useViewStore()
    await view.navigate({ type: 'show', content: { kind: 'file', path: 'a.probe' } })
    const save = vi.fn(async () => true)
    const finish = vi.fn()
    const decision = { save: { save }, discard: { finish }, cancel: undefined }[choice]
    const guards = useLeaveGuardsStore()
    guards.registerLeaveGuard(
      view.panes[0]!.id,
      async () => true,
      () => true,
      async () => decision
    )
    return { save, finish, guards }
  }

  it.each([
    ['save', true, 1, 0],
    ['discard', true, 0, 1],
    ['cancel', false, 0, 0]
  ] as const)('%s: aus darf sie %s', async (choice, allowed, saves, discards) => {
    const { save, finish } = await canvas(choice)
    expect(await off(1)).toBe(allowed)
    expect([save.mock.calls.length, finish.mock.calls.length]).toEqual([saves, discards])
  })

  it('Verwerfen wirkt erst, wenn auch die Ansichten zugestimmt haben', async () => {
    await openPage('probe.a')
    await useViewTabsStore().keepTab(useViewTabsStore().frontTab!.id)
    a.write()
    await useViewTabsStore().newWorkspaceTab()
    const { finish } = await canvas('discard')
    a.respond = async () => 'stay'
    expect(await off(1)).toBe(false)
    a.respond = async () => [{ save: async () => false }]
    expect(await off(2)).toBe(false)
    expect(finish).not.toHaveBeenCalled()
    a.respond = async (contents) => contents.map(a.save)
    expect(await off(3)).toBe(true)
    expect(finish).toHaveBeenCalledOnce()
  })
})
