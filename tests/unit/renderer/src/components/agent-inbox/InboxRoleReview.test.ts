import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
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
          before: { profile },
          after: { profile: { ...profile, provider: 'claude-code', activation: 'addressed', body: 'Neu' } }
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
