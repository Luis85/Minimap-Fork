/** Ticket 122: Meldung beim erneuten Prüfen eines noch für den ersten Auftrag reservierten Anhangs. */
import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { workContexts } from '@src/shared/contract/work-contexts'
import { baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import type { SessionLinks } from '@src/shared/work-contexts/session-links'
import OperationStack from '@src/renderer/src/components/frame/OperationStack.vue'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import {
  attached,
  goal,
  id,
  initial,
  layouts,
  link,
  mounts,
  open,
  rights,
  running,
  sessionId,
  summary
} from './native-chat-context-world'

const revision = 1
const original = { ...link, attached: { revision, digest: attached.digest } }
const renamed = layouts.map((section) => ({ ...section, name: 'Projektziel' }))
const updated = { revision, digest: baseDigest(baseContext([goal], renamed, rights)) }
const use = { session: sessionId, contextId: id, revision, commandId: '1', at: 2 }
const pending: SessionLinks = { links: [original], uses: [{ ...use, outcome: 'pending' }] }
const sent: SessionLinks = { links: [{ ...link, attached: undefined }], uses: [{ ...use, outcome: 'sent' }] }
const message = 'Anhang nicht geändert. Prüfe nach dem laufenden Vorgang, welchen Arbeitsstand der Chat zeigt.'

async function recheck(reply: { reason: 'busy' } | { value: true }, after: SessionLinks) {
  const reserved = 'reason' in reply
  const { wrapper, api, pinia, store, start } = await open([], false, reserved ? running : initial)
  const stack = mountWithApp(OperationStack, { api, pinia }).wrapper
  mounts.push(stack)
  api.workContexts.read.mockResolvedValue({ value: { ...summary, revision, entries: [goal], conflicts: [] } })
  api.workContexts.structure.mockResolvedValue({ value: renamed })
  api.workContexts.sessions.mockResolvedValue({ value: reserved ? pending : { links: [original], uses: [] } })
  await store.load()
  await flushPromises()
  const draft = 'Bitte das neue Projektziel prüfen'
  await wrapper.get('textarea').setValue(draft)
  const button = wrapper.get('.native-work-context .notice button')
  expect(button.text()).toBe('Neu prüfen')
  expect(updated.digest).not.toBe(original.attached.digest)
  api.answer(workContexts.attachSession, () => reply)
  api.workContexts.sessions.mockResolvedValue({ value: after })
  await button.trigger('click')
  await flushPromises()
  expect(api.workContexts.attachSession).toHaveBeenCalledExactlyOnceWith({
    session: sessionId,
    contextId: id,
    origin: false,
    attached: updated
  })
  expect(start).not.toHaveBeenCalled()
  expect(wrapper.get('textarea').element.value).toBe(draft)
  return { wrapper, stack, notices: useNoticesStore(pinia), store }
}

it.each([
  { status: 'noch reserviert', after: pending, label: 'Kontext erneut prüfen' },
  { status: 'bereits abgerechnet', after: sent, label: 'Verwendet · V1' }
])('„Neu prüfen“ meldet die Sperre auch nach dem Nachlesen (Auftrag $status)', async ({ after, label }) => {
  const { wrapper, stack, notices, store } = await recheck({ reason: 'busy' }, after)
  expect(store.links).toEqual(after.links)
  expect(wrapper.get('.native-work-context [role="status"]').text()).toContain(label)
  expect(wrapper.find('.native-work-context .attachment').exists()).toBe(false)
  expect(notices.ofKind('window')).toMatchObject({ kind: 'window', tone: 'error', text: message })
  expect(stack.get('.window-notice p').text()).toBe(message)
})

it('„Neu prüfen“ hängt den umbenannten Abschnitt nach Bestätigung ohne Fehlermeldung an', async () => {
  const { wrapper, stack, notices } = await recheck(
    { value: true },
    { links: [{ ...link, attached: updated }], uses: [] }
  )
  expect(wrapper.get('.native-work-context .preview').text()).toContain('## Projektziel')
  expect(wrapper.get('.send').attributes('aria-label')).toBe('Mit Kontext senden')
  expect(notices.ofKind('window')).toBeUndefined()
  expect(stack.find('.window-notice').exists()).toBe(false)
})
