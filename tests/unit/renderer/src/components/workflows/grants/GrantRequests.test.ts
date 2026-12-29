/** Bitten um Freigabe am Rechner (checks/11): Der Mensch sieht Rechte und Änderungen und entscheidet genau darüber. */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import GrantRequests from '@src/renderer/src/components/workflows/grants/GrantRequests.vue'
import type { GrantRequest } from '@src/shared/workflows/grant-requests'
import type { FakeApiOverrides } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { grantRequest } from '@tests/support/grant-request'

type Decide = NonNullable<NonNullable<FakeApiOverrides['workflowRuns']>['decide']>

async function view(...requests: GrantRequest[]) {
  const state = { requests }
  let changed: (change: { part: 'requests' }) => void = () => {}
  const decide = vi.fn<Decide>(async () => {
    state.requests = []
    return { ok: true }
  })
  const { wrapper } = mountWithApp(GrantRequests, {
    attach: true,
    api: {
      workflowRuns: {
        requests: async () => ({ requests: state.requests }),
        decide,
        onChanged: (listener) => {
          changed = listener as typeof changed
          return () => {}
        }
      }
    }
  })
  await flushPromises()
  const open = async () => {
    await wrapper.get('[data-request] button').trigger('click')
    await flushPromises()
  }
  /** Der Hauptprozess meldet neue Bitten. */
  const now = async (...next: GrantRequest[]) => {
    state.requests = next
    changed({ part: 'requests' })
    await flushPromises()
  }
  const choose = async (decision: 'grant' | 'decline') => {
    await wrapper.get(`[data-decision=${decision}]`).trigger('click')
    await flushPromises()
  }
  const locked = () => wrapper.get('[data-decision=grant]').attributes('disabled') !== undefined
  return { wrapper, decide, open, now, choose, locked }
}

it('zeigt ohne Bitte nichts und sonst, wer wofür bittet', async () => {
  const { wrapper, now } = await view()
  expect(wrapper.find('.requests').exists()).toBe(false)
  await now(grantRequest())
  expect(wrapper.get('[data-request]').text()).toMatch(/Lint.*Codex bittet um Freigabe.*Ich prüfe meinen Fix\./)
})

it('nennt vor der Entscheidung die Rechte und nur, was sich seit der Freigabe änderte', async () => {
  const { wrapper, open, choose, decide } = await view(grantRequest())
  await open()
  const text = wrapper.get('dialog').text()
  expect(text).toContain('pruefen/lint.mjs')
  expect(text).toContain('Vollzugriff')
  expect(text).toContain('Läuft mit deinen Rechten')
  expect(text).toContain('Geändert seit deiner Freigabe vom 3. Dezember')
  expect(wrapper.get('[data-source]').text()).toMatch(/alt[\s\S]*neu/)
  expect(decide).not.toHaveBeenCalled()
  await choose('grant')
  expect(decide).toHaveBeenCalledExactlyOnceWith({ request: 'bitte', seen: 'stand-1', decision: 'grant' })
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(wrapper.find('.requests').exists()).toBe(false)
})

it('sagt, wo Inhalt fehlt, und zeigt nichts davon', async () => {
  const { wrapper, open } = await view(
    grantRequest({
      sources: [
        { path: 'geheim.mjs', withheld: true },
        { path: 'lang.mjs', after: 'viel\n', cut: true }
      ]
    })
  )
  await open()
  expect(wrapper.get('[data-source="geheim.mjs"]').text()).toContain('Sieht nach Zugangsdaten aus.')
  expect(wrapper.get('[data-source="lang.mjs"]').text()).toContain('Zu lang.')
})

it('gibt einen neuen Stand erst frei, wenn der Mensch ihn sah', async () => {
  const { wrapper, open, now, choose, decide, locked } = await view(grantRequest())
  await open()
  await now(grantRequest({ seen: 'stand-2', sources: [{ path: 'pruefen/lint.mjs', after: 'ganz anders\n' }] }))
  expect(wrapper.get('[role=alert]').text()).toContain('Der Inhalt hat sich geändert.')
  expect(wrapper.get('[data-source]').text()).not.toContain('ganz anders')
  expect(locked()).toBe(true)
  await wrapper.get('[data-action=show-current]').trigger('click')
  expect(wrapper.get('[data-source]').text()).toContain('ganz anders')
  await choose('grant')
  expect(decide).toHaveBeenCalledExactlyOnceWith({ request: 'bitte', seen: 'stand-2', decision: 'grant' })
})

it('lässt eine verfallene Bitte nicht mehr entscheiden', async () => {
  const { wrapper, open, now, locked } = await view(grantRequest())
  await open()
  await now()
  expect(wrapper.get('[role=alert]').text()).toContain('nicht mehr offen')
  expect(locked()).toBe(true)
})

it('bleibt offen und sagt es, wenn das Speichern scheitert', async () => {
  const { wrapper, open, choose, decide } = await view(grantRequest())
  decide.mockResolvedValueOnce({ reason: 'unavailable' })
  await open()
  await choose('decline')
  expect(wrapper.get('dialog [role=alert]').text()).toContain('Nicht gespeichert.')
  await choose('decline')
  expect(decide).toHaveBeenLastCalledWith({ request: 'bitte', seen: 'stand-1', decision: 'decline' })
  expect(wrapper.find('dialog').exists()).toBe(false)
})
