import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { message, snapshot } from '@tests/fakes/inbox-snapshot'
import InboxRoleNotice from '@src/renderer/src/components/agent-inbox/InboxRoleNotice.vue'
import InboxRoleReview from '@src/renderer/src/components/agent-inbox/InboxRoleReview.vue'

it('zeigt die geprüfte und die neue Rolle vor der ausdrücklichen Entscheidung über offene Aufträge', async () => {
  const token = 'c'.repeat(64)
  const profile = {
    id: 'review',
    name: 'Review',
    provider: 'mailbox',
    activation: 'disabled',
    capabilityProfile: 'read-only',
    allowedTargets: ['human:owner'],
    body: 'Bisher'
  }
  const reviewRoles = vi
    .fn()
    .mockResolvedValueOnce({
      value: [
        {
          token,
          before: { profile, fingerprint: token },
          after: {
            fingerprint: token,
            profile: { ...profile, provider: 'claude-code', activation: 'addressed', body: 'Neu' }
          }
        }
      ]
    })
    .mockResolvedValue({ value: [] })
  const { wrapper } = mountWithApp(InboxRoleReview, { api: { inbox: { reviewRoles } } })
  await flushPromises()
  expect(wrapper.text()).toContain('Bisher')
  expect(wrapper.text()).toContain('Neu')
  expect(wrapper.get('[data-accept-role]').attributes('disabled')).toBeDefined()
  await wrapper.get('input').setValue(true)
  await wrapper.get('[data-accept-role]').trigger('click')
  await flushPromises()
  expect(reviewRoles).toHaveBeenLastCalledWith({ decision: { id: 'review', token, includeOpen: true } })
  expect(wrapper.find('[data-accept-role]').exists()).toBe(false)
  wrapper.unmount()
})

it('führt von der Inbox zur Rollenprüfung, ohne den Agenten zu aktivieren', async () => {
  const model = snapshot([message(1)])
  const reviewRoles = vi
    .fn()
    .mockResolvedValue({
      value: [{ token: 'a'.repeat(64), after: { fingerprint: 'a'.repeat(64), profile: model.profiles[0] } }]
    })
  const { wrapper, pinia } = mountWithApp(InboxRoleNotice, { api: { inbox: { reviewRoles } } })
  const store = useInboxStore(pinia)
  store.snapshot = model
  await flushPromises()
  expect(wrapper.get('[data-review-roles]').text()).toBe('Rollen prüfen')
  await wrapper.get('[data-review-roles]').trigger('click')
  expect(wrapper.emitted('review')).toHaveLength(1)
  store.snapshot = snapshot([message(1), message(2)])
  await flushPromises()
  expect(reviewRoles).toHaveBeenCalledOnce()
  expect(reviewRoles).toHaveBeenCalledWith({})
  wrapper.unmount()
})
