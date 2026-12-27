/** Einstellungen mit Rechten, die sich nicht lesen ließen, sagen im Fenster als Wort, was darum gilt (E133, app-rahmen/133). */
import { flushPromises } from '@vue/test-utils'
import type { Component } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import AccessSettings from '@src/renderer/src/components/agent-access/AccessSettings.vue'
import SettingsDocumentsSection from '@src/renderer/src/components/settings/SettingsDocumentsSection.vue'
import SettingsExtensionsGroup from '@src/renderer/src/components/settings/SettingsExtensionsGroup.vue'
import SettingsMcpServerGroup from '@src/renderer/src/components/settings/SettingsMcpServerGroup.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { absolutePath } from '@src/shared/brands'
import { contract } from '@src/shared/contract'
import type { SettingKey, UnreadableSetting } from '@src/shared/settings'

const HERE = '/projekt'

async function shown(component: Component, unreadable: UnreadableSetting[], language: 'de' | 'en' = 'de') {
  const api = createFakeApi()
  api.answer(contract.settings.standing, () => ({ unreadable, secrets: { moved: true } }))
  const { wrapper } = mountWithApp(component, { api, language })
  useEnvironmentStore().environment = { name: 'projekt', path: absolutePath(HERE) }
  useSettingsStore().follow()
  await flushPromises()
  return { wrapper, api, words: () => wrapper.findAll('.state.error[role=status]').map((one) => one.text()) }
}

describe.each([
  ['extensions', 'mcpServerExtensions'],
  ['inbox', 'mcpServerInbox'],
  ['minimap', 'mcpServerMinimap']
] as const)('Server %s', (server, key) => {
  it('steht als „Server aus“ da, deutsch und englisch, bis der Schalter wieder lesbar ist', async () => {
    const { wrapper, api } = await shown(SettingsMcpServerGroup, [{ key }])
    const state = () => wrapper.get(`[data-server="${server}"] .state`).text()
    expect(state()).toBe('Nicht lesbar · Server aus')
    api.emit('settings.standingChanged', { unreadable: [], secrets: { moved: true } })
    await flushPromises()
    expect(state()).not.toContain('Nicht lesbar')
    const english = await shown(SettingsMcpServerGroup, [{ key }], 'en')
    expect(english.words()).toEqual(['Unreadable · Server off'])
  })
})

it.each<[SettingKey, Component, string]>([
  ['mcpEndpointAutoStart', SettingsMcpServerGroup, 'Nicht lesbar · Startet nicht mit der App'],
  ['pluginSwitches', SettingsExtensionsGroup, 'Nicht lesbar · Eigene Erweiterungen aus'],
  ['markdownImageAccess', SettingsDocumentsSection, 'Nicht lesbar · Kein Host erlaubt'],
  ['agentApiAccess', AccessSettings, 'Nicht lesbar · Nichts vorab erteilt']
])('%s nennt, was gilt', async (key, component, word) => {
  expect((await shown(component, [{ key }])).words()).toEqual([word])
  expect((await shown(component, [])).words()).toEqual([])
})

it('nennt einen Ordner nur in seinem eigenen Fenster', async () => {
  const key = 'agentApiAccess'
  expect((await shown(AccessSettings, [{ key, folder: HERE }])).words()).toHaveLength(1)
  expect((await shown(AccessSettings, [{ key, folder: '/anderer' }])).words()).toEqual([])
})
