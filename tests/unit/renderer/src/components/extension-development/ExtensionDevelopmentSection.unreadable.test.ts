/** Ein unlesbares Register von Erteilungen steht im Fenster als Wort (E136, app-rahmen/143). */
import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import ExtensionDevelopmentSection from '@src/renderer/src/components/extension-development/ExtensionDevelopmentSection.vue'
import { contract } from '@src/shared/contract'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

it('Werkzeuge der Erweiterungen', async () => {
  const api = createFakeApi()
  api.answer(contract.extensionDevelopment.state, () => ({ here: true, grantsUnreadable: true }))
  const { wrapper } = mountWithApp(ExtensionDevelopmentSection, { api })
  await flushPromises()
  expect(wrapper.get('[role=status]').text()).toBe(
    'Freigaben der Werkzeuge nicht lesbar. Keine Session darf sie benutzen.'
  )
  wrapper.unmount()
})
