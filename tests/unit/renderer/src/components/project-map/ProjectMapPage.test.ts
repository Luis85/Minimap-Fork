import { flushPromises } from '@vue/test-utils'
import { expect, it, vi, onTestFinished } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import ProjectMapPage from '@src/renderer/src/components/project-map/ProjectMapPage.vue'
import { projectMap } from '@src/shared/contract/project-map'
import { studio } from '@src/shared/contract/studio'
import { emptyModel } from '@src/shared/studio/product-model'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useMapPreferences } from '@src/renderer/src/stores/project-map-navigation'
import type { MapData } from '@src/shared/project-map'
import { featureInfo } from '@src/shared/workflow/markdown'

function sample(): MapData {
  const spec = featureInfo('design-studio', '---\nstudio: "studio:assignTarget"\n---\n# Design Studio')
  return {
    folded: {},
    nodes: [
      {
        id: 'feature:design-studio',
        stage: 'feature',
        path: 'design-studio',
        ideas: [],
        title: spec.title,
        studio: spec.studio
      },
      { id: 'feature:other', stage: 'feature', path: 'other', ideas: [], title: 'Andere', studio: 'missing:link' }
    ]
  }
}
async function setup() {
  const api = createFakeApi()
  const calls = vi.fn(() => JSON.stringify({ model: emptyModel(), active: null, expected: null }))
  api.answer(projectMap.show, () => sample())
  api.answer(projectMap.hide, () => undefined)
  api.answer(studio.model, calls)
  const { wrapper } = mountWithApp(ProjectMapPage, { api, props: {} })
  onTestFinished(() => wrapper.unmount())
  const env = useEnvironmentStore()
  env.environment = { path: '/a', name: 'A' }
  await flushPromises()
  return { wrapper, api, calls, env }
}

it('öffnet dieselbe Studio-Definition ohne Schreibbefehl und kehrt zum gewählten Feature zurück', async () => {
  const { wrapper, calls } = await setup()
  await wrapper.get('[data-id="feature:design-studio"]').trigger('click')
  await wrapper.get('.map-details .button:not(.primary)').trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  expect(wrapper.get('[data-entry]').attributes('data-entry')).toBe('studio:assignTarget')
  expect(calls).toHaveBeenCalledTimes(1)
  expect(calls).toHaveBeenCalledWith({ environment: '/a', command: JSON.stringify({ action: 'load' }) })
  await wrapper.get('.product .heading button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[data-id="feature:design-studio"]').attributes('aria-pressed')).toBe('true')
  expect(calls).toHaveBeenCalledTimes(1)
})

it('erfindet bei einer unbekannten Kennung keine Standardregel und trennt die Auswahl beim Projektwechsel', async () => {
  const { wrapper, env } = await setup()
  await wrapper.get('[data-id="feature:other"]').trigger('click')
  await wrapper.get('.map-details .button:not(.primary)').trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  expect(wrapper.find('[data-entry]').exists()).toBe(false)
  expect(wrapper.get('.library').text()).toContain('Modul fehlt')
  env.environment = { path: '/b', name: 'B' }
  await flushPromises()
  expect(wrapper.find('.product').exists()).toBe(false)
  expect(wrapper.find('.map-details').exists()).toBe(false)
})

it('merkt Liste, Übersicht und Zeitgrenze je Ordner und verwirft ungültige Werte', async () => {
  await setup()
  let folder = '/a'
  const state = useMapPreferences(() => folder)
  state.list.value = true
  state.overview.value = false
  state.days.value = 12
  state.days.value = -1
  expect(state.days.value).toBe(12)
  folder = '/b'
  const other = useMapPreferences(() => folder)
  expect([other.list.value, other.overview.value, other.days.value]).toEqual([false, true, 30])
  folder = '/a'
  const restored = useMapPreferences(() => folder)
  expect([restored.list.value, restored.overview.value, restored.days.value]).toEqual([true, false, 12])
})
