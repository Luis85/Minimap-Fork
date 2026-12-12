import { expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountWithApp } from '@tests/unit/mount'
import { snapshot, message, uid } from '@tests/fakes/inbox-snapshot'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'
import InboxDeliveryLimits from '@src/renderer/src/components/agent-inbox/InboxDeliveryLimits.vue'

it('warnt vor der Grenze und springt zur zugehörigen Nachricht in einem anderen Thread', async () => {
  const [thread] = snapshot([message(1)]).threads
  if (!thread) throw new Error('Unterhaltung fehlt')
  const { wrapper, pinia } = mountWithApp(InboxDeliveryLimits, { props: { thread } })
  const delivery = useInboxDelivery(pinia)
  const correlationId = uid(1)
  delivery.snapshot = {
    ...delivery.snapshot,
    chains: [{ correlationId, activations: 7, delegations: 0, minutes: 12 }],
    deliveries: [
      {
        id: uid(4),
        threadId: uid(2),
        messageId: uid(3),
        recipient: 'bauer',
        attempt: 1,
        status: 'completed',
        updatedAt: 100,
        correlationId
      },
      {
        id: uid(5),
        threadId: thread.id,
        messageId: uid(1),
        recipient: 'bauer',
        attempt: 1,
        status: 'completed',
        updatedAt: 70,
        correlationId
      }
    ]
  }
  await nextTick()
  expect(wrapper.text()).toContain('Grenze bald erreicht')
  await wrapper.get('[data-chain-message]').trigger('click')
  expect(wrapper.emitted('open')).toEqual([[uid(2), uid(3)]])
  const change = vi.spyOn(delivery, 'manage').mockResolvedValue({ ok: true })
  await wrapper.get('[data-chain-pause]').trigger('click')
  expect(change).toHaveBeenCalledWith({ action: 'pause', correlationId })
  wrapper.unmount()
})
