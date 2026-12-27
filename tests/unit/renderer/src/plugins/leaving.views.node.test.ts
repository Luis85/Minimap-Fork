/**
 * Ansichten mit `leave` vor dem Abschalten ihrer Erweiterung (oberflaechen-architektur/23, Entscheidung 125), dazu die
 * offene Canvas: „Speichern, Verwerfen, Abbrechen“ wie bisher, und gewirkt wird erst nach allen Antworten.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { closePaneKindPanes } from '@src/renderer/src/composables/use-closing-pane-kinds'
import { corePlugins } from '@src/shared/plugins'
import { draftView, fileView, settle, slowSave } from '../frame/leave-probe.testutil'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { useEditingStore } from '@src/renderer/src/stores/editing'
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
let files: ReturnType<typeof fileView>
beforeEach(() => {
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

describe('Was das Abschalten nicht mitnimmt', () => {
  const show = (path: string) => useViewStore().navigate({ type: 'show', content: { kind: 'file', path } })

  it('steht ihre Seite in einem festen Tab, schließt nur er: Ein fremder Entwurf im losen Tab bleibt', async () => {
    await openPage('probe.a')
    await useViewTabsStore().keepTab(useViewTabsStore().frontTab!.id)
    a.write()
    const kept = useViewTabsStore().frontTab!.id
    await openPage('andere.a')
    other.write()
    await useViewTabsStore().showTab(kept)
    a.respond = async (contents) => contents.map(a.save)
    expect(await off(1)).toBe(true)
    expect(useViewTabsStore().tabs.list.map(({ view }) => view.kind)).toEqual(['andere.a'])
    expect([other.has(), other.calls.length]).toEqual([true, 0])
  })

  it('ebenso mit einem alten Seitenwächter', async () => {
    await openPage('tafel')
    await useViewTabsStore().keepTab(useViewTabsStore().frontTab!.id)
    const kept = useViewTabsStore().frontTab!.id
    await openPage('andere.a')
    other.write()
    await useViewTabsStore().showTab(kept)
    useLeaveGuardsStore().guardPage(
      async () => true,
      () => true
    )
    expect(await off(1)).toBe(true)
    expect(useViewTabsStore().tabs.list.map(({ view }) => view.kind)).toEqual(['andere.a'])
  })

  it('ein fester Tab mit altem Seitenwächter bleibt wie bisher, wenn im losen nichts verloren geht', async () => {
    await openPage('tafel')
    await useViewTabsStore().keepTab(useViewTabsStore().frontTab!.id)
    const kept = useViewTabsStore().frontTab!.id
    await openPage('andere.a')
    await useViewTabsStore().showTab(kept)
    useLeaveGuardsStore().guardPage(
      async () => true,
      () => true
    )
    expect(await off(1)).toBe(true)
    expect(useViewTabsStore().tabs.list.map(({ kind, view }) => [kind, view.kind])).toEqual([
      ['kept', 'tafel'],
      ['loose', 'grid']
    ])
    expect(useViewStore().view.kind).toBe('grid')
  })

  it('steht nach der Antwort ihrer Seite schon eine andere vorn, bleibt die stehen', async () => {
    await openPage('tafel')
    let answer = (_allowed: boolean): void => undefined
    const unguard = useLeaveGuardsStore().guardPage(
      () => new Promise((resolve) => (answer = resolve)),
      () => true
    )
    const going = off(1)
    await settle()
    unguard()
    await openPage('andere.a')
    answer(true)
    expect(await going).toBe(true)
    expect(useViewStore().page).toBe('andere.a')
  })

  it('läuft die Erweiterung in diesem Fenster nicht, etwa mit einem anderen Ordner, steht nichts entgegen', async () => {
    api.emit('app.pluginLeaving', { requestId: 7, plugin: 'ordner-erweiterung' })
    await settle()
    expect(api.app.answerPluginLeaving).toHaveBeenCalledWith({ requestId: 7, allowed: true })
  })

  /** Die Seite sichert auf Wunsch des Tests; daneben steht ein Feld mit Wächter, das noch nichts zu sichern hat. */
  async function savingBeside() {
    await openPage('probe.a')
    await useViewTabsStore().keepTab(useViewTabsStore().frontTab!.id)
    a.write()
    const slow = slowSave(() => a.discard({}).finish!())
    a.respond = async () => [slow.decision]
    await show('a.probe')
    return slow
  }

  it('ein Feld, das erst beim Sichern der Ansicht ungespeichert wird, hält sie an', async () => {
    const slow = await savingBeside()
    let dirty = false
    useLeaveGuardsStore().registerLeaveGuard(
      useViewStore().panes[0]!.id,
      async () => true,
      () => dirty
    )
    const going = off(1)
    await settle()
    dirty = true
    slow.done()
    expect(await going).toBe(false)
  })

  it('auch die Antwort einer Canvas gilt nur dem Stand, zu dem gefragt wurde', async () => {
    const slow = await savingBeside()
    let same = true
    const finish = vi.fn()
    useLeaveGuardsStore().registerLeaveGuard(
      useViewStore().panes[0]!.id,
      async () => true,
      () => true,
      async () => ({ finish, holds: () => same })
    )
    const going = off(1)
    await settle()
    same = false
    slow.done()
    expect(await going).toBe(false)
    expect(finish).not.toHaveBeenCalled()
  })

  it('eine Seite, deren alter Wächter erst beim Sichern etwas zu schützen hat, hält sie an', async () => {
    const slow = await savingBeside()
    await openPage('tafel')
    let dirty = false
    useLeaveGuardsStore().guardPage(
      () => undefined,
      () => dirty
    )
    const going = off(1)
    await settle()
    dirty = true
    slow.done()
    expect(await going).toBe(false)
  })

  it('eine Rücknahme vor dem Wirken lässt sie an', async () => {
    const slow = await savingBeside()
    const going = off(1)
    await settle()
    a.hold().revoke()
    slow.done()
    expect(await going).toBe(false)
  })

  it('ging sie beim Sichern schon aus, etwa aus einem anderen Fenster, gilt die Frage nicht mehr', async () => {
    const slow = await savingBeside()
    const going = off(1)
    await settle()
    usePluginRegisterStore().setEnabled('probe', false)
    slow.done()
    expect(await going).toBe(false)
  })

  it('zwei Abläufe zugleich ergeben eine Frage nach der anderen', async () => {
    await openPage('probe.a')
    a.write()
    const reply = a.held()
    const leavingPage = useViewStore().navigate({ type: 'page', kind: 'archive' as never })
    const going = off(1)
    await settle()
    expect(a.calls).toHaveLength(1)
    reply([a.discard({})])
    expect([await leavingPage, await going]).toEqual([true, true])
    expect(a.calls).toHaveLength(1)
  })

  it('eine Eingabe nach der Zustimmung: Das Feld bleibt offen, die übrigen schließen', async () => {
    usePluginRegisterStore().connectViews(() => [
      { id: 'probe', slots: {} as never, capabilities: {}, views: [files.view] }
    ])
    await show('a.probe')
    await useViewStore().navigate({
      type: 'split',
      edge: 'right',
      content: { kind: 'file', path: 'b.probe' }
    })
    files.write({ path: 'a.probe' })
    files.respond = async (contents) => contents.map(files.discard)
    expect(await off(1)).toBe(true)
    files.write({ path: 'a.probe' })
    // Aus: Die Datei zeigt jetzt eine andere Ansicht, der Entwurf gehört weiter ihrer.
    usePluginRegisterStore().setEnabled('probe', false)
    closePaneKindPanes(corePlugins, 'probe', 'Probe')
    expect(useViewStore().panes.flatMap(({ content }) => content ?? [])).toEqual([{ kind: 'file', path: 'a.probe' }])
    files.discard({ path: 'a.probe' }).finish!()
    closePaneKindPanes(corePlugins, 'probe', 'Probe')
    expect(useViewStore().panes.flatMap(({ content }) => content ?? [])).toEqual([])
  })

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
