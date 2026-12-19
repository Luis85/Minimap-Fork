import { createPinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultDeliverySettings, type DeliverySnapshot } from '@src/shared/agent-inbox/delivery'
import InboxExecutionSettings from '@src/renderer/src/components/agent-inbox/InboxExecutionSettings.vue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'
import { mountWithApp } from '@tests/unit/mount'

const snapshot: DeliverySnapshot = {
  revision: 1,
  deliveries: [],
  settings: defaultDeliverySettings,
  pausedThreads: [],
  authStatus: 'signed-in',
  journalAvailable: true
}
let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

function show() {
  const pinia = createPinia()
  useInboxDelivery(pinia).snapshot = snapshot
  const result = mountWithApp(InboxExecutionSettings, {
    pinia,
    api: {
      inbox: {
        configureDelivery: vi.fn().mockResolvedValue({ ok: true }),
        manageChain: vi.fn().mockResolvedValue({ ok: true })
      }
    }
  })
  mounted = result.wrapper
  return result
}

// Seit app-rahmen/87 nicht mehr in den Einstellungen; die Kopfzeile der Inbox baut app-rahmen/88.
it('Pausieren schreibt die Einstellungen mit umgekehrter Pause und lässt die Grenzen, wie sie sind', async () => {
  const { wrapper, api } = show()
  expect(wrapper.text()).not.toContain('Grenzen')
  await wrapper
    .findAll('button')
    .find((button) => button.text() === 'Pausieren')!
    .trigger('click')
  await flushPromises()
  expect(api.inbox.configureDelivery).toHaveBeenCalledExactlyOnceWith({
    settings: { ...defaultDeliverySettings, paused: true }
  })
})

it('der Notstopp fragt erst nach und wirkt nur nach Bestätigung', async () => {
  const { wrapper, api, pinia } = show()
  const confirm = vi.spyOn(useDialogsStore(pinia), 'confirm').mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const stop = wrapper.findAll('button').find((button) => button.text() === 'Notstopp in allen Ordnern')!
  await stop.trigger('click')
  await flushPromises()
  expect(api.inbox.manageChain).not.toHaveBeenCalled()
  await stop.trigger('click')
  await flushPromises()
  expect(confirm).toHaveBeenCalledTimes(2)
  expect(api.inbox.manageChain).toHaveBeenCalledExactlyOnceWith({ action: 'emergency' })
})
