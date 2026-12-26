/** Lässt sich eine Erteilung nicht im Journal festhalten, gilt sie nicht, und der Nutzer liest es (agenten-zugriff/45). */
import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { agentAccess } from '@src/shared/contract/agent-access'
import { Failed } from '@src/shared/failure'
import { de } from '@src/shared/i18n/de'
import AccessSettings from '@src/renderer/src/components/agent-access/AccessSettings.vue'
import OperationStack from '@src/renderer/src/components/frame/OperationStack.vue'
import { codex, requestOf } from './access-builders'

it('die Karte bleibt offen und sagt, warum nicht erteilt ist', async () => {
  const api = createFakeApi()
  api.answer(agentAccess.list, () => ({ grants: [], requests: [requestOf()] }))
  api.answer(agentAccess.grant, () => ({ reason: 'not-recorded' }))
  const { wrapper } = mountWithApp(OperationStack, { api })
  await flushPromises()
  await wrapper.get('button.primary').trigger('click')
  await flushPromises()
  expect(wrapper.get('[data-access-request]').text()).toContain(de.agentAccess.notRecorded)
  wrapper.unmount()
})

it('die Einstellungen zeigen die alte Stufe und den Grund', async () => {
  const api = createFakeApi()
  api.answer(agentAccess.preGrants, () => [{ holder: codex, name: 'codex', level: 'see' }])
  api.answer(agentAccess.setPreGrant, () => {
    throw new Failed('not-recorded', de.agentAccess.notRecorded)
  })
  const { wrapper } = mountWithApp(AccessSettings, { api })
  await flushPromises()
  await wrapper.get('select').setValue('control')
  await flushPromises()
  expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('see')
  expect(wrapper.get('.failure').text()).toBe(de.agentAccess.notRecorded)
  wrapper.unmount()
})
