/** Die Rückfrage vor dem Abschalten gilt auch der aktuellen Seite einer mitendenden Erweiterung. */
import { createPinia, disposePinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { fakeApi, useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { settle } from '../frame/leave-probe.testutil'

vi.mock('@src/shared/plugins', async () => {
  const { definePlugin } = await import('@src/shared/plugins/define')
  const common = { messages: { de: {}, en: {} }, settings: {}, menuCommands: {} }
  return {
    corePlugins: [
      definePlugin({ ...common, id: 'grundlage', pages: {} }),
      definePlugin({ ...common, id: 'darstellung', uses: ['grundlage'], pages: { whiteboards: {} } }),
      definePlugin({ ...common, id: 'unbeteiligt', pages: { studio: {} } })
    ]
  }
})

beforeEach(() => {
  useFakeApi(createFakeApi())
  const pinia = createPinia()
  setActivePinia(pinia)
  const scope = effectScope()
  scope.run(() => {
    useSettingsStore().follow()
    useAnswerPluginLeaving()
  })
  return () => {
    scope.stop()
    disposePinia(pinia)
    setActivePinia(undefined)
  }
})

const ask = (plugin: string) => fakeApi().emit('app.pluginLeaving', { plugin, requestId: 1, step: { kind: 'ask' } })
const save = (plugin: string) =>
  fakeApi().emit('app.pluginLeaving', { plugin, requestId: 2, step: { kind: 'save', first: 1 } })
const end = (plugin: string, kind: 'finish' | 'abort') =>
  fakeApi().emit('app.pluginLeaving', { plugin, requestId: 1, step: { kind, first: 1 } })
const answers = () => fakeApi().app.answerPluginLeaving.mock.calls.map(([answer]) => answer)
const waiting = { requestId: 1, allowed: false, phase: 'waiting' }
const prepared = { requestId: 1, allowed: true, phase: 'prepared' }
const saved = { requestId: 2, allowed: true }

/** Die Seite hält ihren Entwurf, bis die Wahl „Verwerfen“ ausgeführt wird. */
async function openDraft(page: 'whiteboards' | 'studio', choice: 'discard' | 'cancel') {
  const view = useViewStore()
  await view.navigate({ type: 'page', kind: page })
  const draft = ref<string | undefined>('Entwurf')
  const finish = vi.fn(() => void (draft.value = undefined))
  const prepare = vi.fn(async () => (choice === 'discard' ? { finish } : undefined))
  useLeaveGuardsStore().guardPage(
    async () => false,
    () => draft.value !== undefined && { state: draft.value },
    prepare
  )
  return { view, draft, prepare, finish }
}

it.each(['darstellung', 'grundlage'])(
  'die Seite wird beim Abschalten von %s gefragt und verwirft erst bei der Freigabe',
  async (plugin) => {
    const { view, draft, prepare, finish } = await openDraft('whiteboards', 'discard')
    const register = usePluginRegisterStore()

    ask(plugin)
    await settle()
    expect(prepare).toHaveBeenCalledExactlyOnceWith({ kind: 'grid' })
    expect(answers()).toEqual([waiting, prepared])
    expect(view.page).toBe('whiteboards')
    expect(draft.value).toBe('Entwurf')
    expect(register.running).toEqual(new Set(['grundlage', 'darstellung', 'unbeteiligt']))

    save(plugin)
    await settle()
    expect(answers()).toEqual([waiting, prepared, saved])
    expect(view.page).toBe('whiteboards')
    expect(draft.value).toBe('Entwurf')
    expect(finish).not.toHaveBeenCalled()
    expect(register.running).toEqual(new Set(['grundlage', 'darstellung', 'unbeteiligt']))

    end(plugin, 'finish')
    await settle()
    expect(finish).toHaveBeenCalledOnce()
    expect(draft.value).toBeUndefined()
    expect(view.view).toEqual({ kind: 'grid' })

    fakeApi().emit('settings.changed', { key: 'pluginSwitches', value: { [plugin]: 'off' } })
    expect(register.states.get(plugin)).toEqual({ state: 'off' })
    expect(register.running.has('darstellung')).toBe(false)
    expect(register.running.has('unbeteiligt')).toBe(true)
  }
)

it('Abbrechen auf der mitendenden Seite verweigert das Abschalten der Grundlage', async () => {
  const { view, draft, prepare, finish } = await openDraft('whiteboards', 'cancel')

  ask('grundlage')
  await settle()

  expect(prepare).toHaveBeenCalledExactlyOnceWith({ kind: 'grid' })
  expect(answers()).toEqual([waiting, { requestId: 1, allowed: false }])
  expect(finish).not.toHaveBeenCalled()
  expect(view.page).toBe('whiteboards')
  expect(draft.value).toBe('Entwurf')
  expect(usePluginRegisterStore().running).toEqual(new Set(['grundlage', 'darstellung', 'unbeteiligt']))
})

it('bricht die Runde nach dem Ja ab, bleiben Seite und Entwurf erhalten', async () => {
  const { view, draft, finish } = await openDraft('whiteboards', 'discard')
  ask('grundlage')
  await settle()
  save('grundlage')
  await settle()
  expect(answers()).toEqual([waiting, prepared, saved])

  end('grundlage', 'abort')
  end('grundlage', 'finish')
  await settle()

  expect(finish).not.toHaveBeenCalled()
  expect(view.page).toBe('whiteboards')
  expect(draft.value).toBe('Entwurf')
  expect(usePluginRegisterStore().running).toEqual(new Set(['grundlage', 'darstellung', 'unbeteiligt']))
})

it('eine unbeteiligte Seite hält das Abschalten trotz Entwurf nicht auf', async () => {
  const { view, draft, prepare } = await openDraft('studio', 'cancel')
  ask('grundlage')
  await settle()
  expect(answers()).toEqual([prepared])

  save('grundlage')
  await settle()
  expect(answers()).toEqual([prepared, saved])
  end('grundlage', 'finish')
  await settle()

  expect(prepare).not.toHaveBeenCalled()
  expect(fakeApi().app.focusWindow).not.toHaveBeenCalled()
  expect(view.page).toBe('studio')
  expect(draft.value).toBe('Entwurf')
})
