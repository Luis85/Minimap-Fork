import { flushPromises } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import * as v from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { inboxSnapshotSchema } from '@src/shared/agent-inbox/model'
import InboxJobs from '@src/renderer/src/components/agent-inbox/InboxJobs.vue'

const deliveryId = '76419070-e997-42a8-88e2-f06c5ff374c4'
const threadId = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const messageId = 'f5163bae-6909-43bd-bcd1-b8d667981722'
const createdAt = '2026-12-11T08:13:00Z'
const recipient = 'agent:reviewer'
const fingerprint = 'a'.repeat(64)
const from = 'human:owner'
const row = { deliveryId, threadId, messageId, recipient, fingerprint, revision: 1, state: 'queued' }

function show(state = 'queued') {
  const change = vi.fn().mockResolvedValue({ value: { ...row, state: 'declined', revision: 3 } })
  const list = vi.fn().mockResolvedValue({ value: [{ ...row, state }] })
  const { wrapper, pinia } = mountWithApp(InboxJobs, { api: { inboxJobs: { change, list } } })
  useInboxStore(pinia).snapshot = v.parse(inboxSnapshotSchema, {
    baseline: 1,
    revision: 1,
    diagnostics: [],
    profiles: [],
    threads: [
      {
        id: threadId,
        createdAt,
        title: 'Prüfung',
        createdBy: from,
        participants: [from, recipient],
        body: '',
        messages: [
          {
            id: messageId,
            threadId,
            createdAt,
            kind: 'assignment',
            from,
            to: [recipient],
            body: 'Zusammenfassung prüfen',
            expectsResponse: true,
            correlationId: messageId,
            fingerprint,
            isNew: true,
            schemaVersion: 2
          }
        ]
      }
    ]
  })
  return { wrapper, change }
}

it('öffnet die Auftragsdetails und verlangt einen Grund vor der Ablehnung', async () => {
  const { wrapper, change } = show()
  await flushPromises()
  await wrapper.get('tbody button').trigger('click')
  await wrapper.get('dialog select').setValue('decline')
  expect(wrapper.get('[data-apply]').attributes('disabled')).toBeDefined()
  await wrapper.get('dialog textarea').setValue('Kein Zugriff')
  await wrapper.get('[data-apply]').trigger('click')
  await flushPromises()
  expect(change).toHaveBeenCalledWith({ deliveryId, revision: 1, action: { kind: 'decline', note: 'Kein Zugriff' } })
  expect(wrapper.text()).toContain('Abgelehnt')
  wrapper.unmount()
})

it('löst den unklaren Ausgang nur mit begründeter Bestätigung auf', async () => {
  const { wrapper, change } = show('uncertain')
  await flushPromises()
  await wrapper.get('tbody button').trigger('click')
  expect(wrapper.find('dialog select').exists()).toBe(false)
  await wrapper.get('dialog textarea').setValue('Ausführung beendet')
  expect(wrapper.get('[data-apply]').attributes('disabled')).toBeDefined()
  await wrapper.get('dialog input[type=checkbox]').setValue(true)
  await wrapper.get('[data-apply]').trigger('click')
  await flushPromises()
  expect(change).toHaveBeenCalledWith({
    deliveryId,
    revision: 1,
    action: { kind: 'resolve', confirmed: true, note: 'Ausführung beendet' }
  })
  wrapper.unmount()
})
it('behält bei unklarem Ausgang den Sprung zum Ursprung', async () => {
  const { wrapper } = show('uncertain')
  await flushPromises()
  await wrapper.get('tbody button').trigger('click')
  expect(wrapper.get('[data-apply]').attributes('disabled')).toBeDefined()
  await wrapper.get('[data-origin]').trigger('click')
  expect(wrapper.emitted('open')).toEqual([[threadId, messageId]])
  wrapper.unmount()
})
