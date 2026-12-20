import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { agentAccess } from '@src/shared/contract/agent-access'
import AccessStatus from '@src/renderer/src/components/agent-access/AccessStatus.vue'
import { codex, grantOf, requestOf, reviewer } from './access-builders'

it('ohne Zugriff und ohne Anfrage steht nichts da; die Ansicht eigener Agenten zählt nicht', async () => {
  const api = createFakeApi()
  api.answer(agentAccess.list, () => ({ grants: [grantOf({ holder: reviewer, level: 'view' })], requests: [] }))
  const { wrapper } = mountWithApp(AccessStatus, { api })
  await flushPromises()
  expect(wrapper.find('[data-access-status]').exists()).toBe(false)
  wrapper.unmount()
})

it('nennt als Wort, wer steuert, „+n“, die Anfrage ohne Farbe davor, und die Liste mit Beenden', async () => {
  const api = createFakeApi()
  api.answer(agentAccess.list, () => ({
    grants: [
      grantOf({ name: 'codex', level: 'view' }),
      grantOf({ holder: reviewer, name: 'reviewer', level: 'control' })
    ],
    requests: [requestOf({ name: 'gemini' })]
  }))
  const revoke = vi.fn(() => undefined)
  const revokeAll = vi.fn(() => undefined)
  api.answer(agentAccess.revoke, revoke)
  api.answer(agentAccess.revokeAll, revokeAll)
  const { wrapper } = mountWithApp(AccessStatus, { api })
  await flushPromises()
  expect(wrapper.get('.asking').text()).toBe('gemini fragt an')
  expect(wrapper.get('.word').text()).toBe('reviewer steuert+1')
  expect(wrapper.get('.word').attributes('popovertarget')).toBeTruthy()
  const rows = wrapper.findAll('[data-access-list] li')
  expect(rows.map((row) => row.get('.access-word').text())).toEqual(['reviewer steuert', 'codex liest mit'])
  await rows[1]!.get('button').trigger('click')
  await flushPromises()
  expect(revoke).toHaveBeenCalledWith({ holder: codex })
  await wrapper.get('header button').trigger('click')
  await flushPromises()
  expect(revokeAll).toHaveBeenCalled()
  wrapper.unmount()
})
