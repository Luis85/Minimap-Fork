import { createPinia } from 'pinia'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultDeliverySettings, type Delivery, type DeliverySnapshot } from '@src/shared/agent-inbox/delivery'
import type { InboxMessage, InboxSnapshot } from '@src/shared/agent-inbox/model'
import InboxAttentionLinks from '@src/renderer/src/components/agent-inbox/InboxAttentionLinks.vue'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxAttentionStore } from '@src/renderer/src/stores/inbox-attention'
import InboxDeliverySettings from '@src/renderer/src/components/agent-inbox/InboxDeliverySettings.vue'
import InboxLiveDelivery from '@src/renderer/src/components/agent-inbox/InboxLiveDelivery.vue'
import InboxMessageDeliveries from '@src/renderer/src/components/agent-inbox/InboxMessageDeliveries.vue'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'
import { mountWithApp } from '@tests/unit/mount'

const threadId = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const messageId = 'f5163bae-6909-43bd-bcd1-b8d667981722'
const recipientId = '76419070-e997-42a8-88e2-f06c5ff374c4'
const at = Date.parse('2026-12-11T08:13:00Z')
const message: InboxMessage = {
  id: messageId,
  threadId,
  from: 'human:owner',
  to: ['agent:reviewer'],
  kind: 'message',
  createdAt: new Date(at).toISOString(),
  correlationId: messageId,
  body: 'Bitte prüfen',
  expectsResponse: true,
  references: [],
  replyTo: null,
  fingerprint: 'digest',
  isNew: true
}
const thread: InboxSnapshot['threads'][number] = {
  id: threadId,
  title: 'Probe',
  createdAt: message.createdAt,
  createdBy: 'human:owner',
  participants: ['human:owner', 'agent:reviewer'],
  mode: 'addressed',
  lifecycle: 'open',
  references: [],
  body: '',
  messages: [message]
}
const row: Delivery = {
  id: recipientId,
  threadId,
  messageId,
  recipient: 'reviewer',
  status: 'failed',
  reason: 'rate-limited',
  attempt: 1,
  updatedAt: at
}
const snapshot: DeliverySnapshot = {
  revision: 1,
  deliveries: [row],
  settings: defaultDeliverySettings,
  pausedThreads: [],
  authStatus: 'signed-in',
  journalAvailable: true
}
let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

describe('Zustellungen in der Inbox', () => {
  const cases: [Delivery['status'], Delivery['reason'], boolean, string[]][] = [
    ['running', undefined, true, ['Stoppen']],
    ['running', 'claimed', true, []],
    ['awaiting_approval', 'manual', true, ['Ausführen']],
    ['failed', 'failed', true, []],
    ['uncertain', 'unclear', true, []],
    ['queued', undefined, false, ['Abbrechen']],
    ['awaiting_approval', 'permission-contact-unavailable', false, ['Abbrechen']],
    ['awaiting_approval', 'manual', false, ['Ausführen', 'Abbrechen']],
    ['blocked', 'provider-unavailable', false, ['Erneut ausführen', 'Abbrechen']],
    ['blocked', 'cycle', false, ['Abbrechen']],
    ['uncertain', 'unclear', false, ['Erneut ausführen', 'Abbrechen']],
    ['completed', undefined, false, []],
    ['canceled', undefined, false, []]
  ]
  it.each(cases)(
    'zeigt nur zulässige Aktionen für %s (%s, koordiniert: %s)',
    async (status, reason, coordinated, expected) => {
      const { wrapper, pinia } = mountWithApp(InboxMessageDeliveries, { props: { message } })
      mounted = wrapper
      useInboxDelivery(pinia).snapshot = { ...snapshot, deliveries: [{ ...row, status, reason, coordinated }] }
      await flushPromises()
      await wrapper.get('.delivery-button').trigger('click')
      expect(wrapper.findAll('tbody button').map((b) => b.text())).toEqual(expected)
    }
  )
  it('unterscheidet Fragen, Freigaben, Grenzen und Fehler und öffnet die konkrete Zustellung', async () => {
    const { wrapper, pinia } = mountWithApp(InboxAttentionLinks)
    mounted = wrapper
    useInboxStore(pinia).snapshot = {
      baseline: 1,
      revision: 1,
      diagnostics: [],
      profiles: [],
      threads: [
        { ...thread, messages: [{ ...message, kind: 'question', to: ['human:owner'], from: 'agent:reviewer' }] }
      ]
    }
    const attention = useInboxAttentionStore(pinia)
    const visit = vi.spyOn(attention, 'visit').mockResolvedValue(undefined)
    useInboxDelivery(pinia).snapshot = {
      ...snapshot,
      deliveries: [
        { ...row, id: 'confirm', status: 'awaiting_approval', reason: 'permission-contact-unavailable' },
        { ...row, id: 'manual', status: 'awaiting_approval', reason: 'manual' },
        { ...row, id: 'blocked', status: 'blocked', reason: 'activation-limit' },
        { ...row, id: 'failed' },
        { ...row, id: 'uncertain', status: 'uncertain', reason: 'unclear' }
      ]
    }
    await flushPromises()
    expect(wrapper.findAll('.status-word').map((item) => item.text())).toEqual([
      'braucht dich',
      'Freigabe nötig',
      'wartet auf Freigabe',
      'angehalten',
      'gescheitert',
      'unklar'
    ])
    await wrapper.findAll('button').at(-1)!.trigger('click')
    expect(visit).toHaveBeenCalledWith(expect.objectContaining({ id: 'delivery:uncertain', threadId, messageId }))
  })
  it('zeigt Fehler und wiederholt nur die gewählte Zustellung', async () => {
    const { wrapper, pinia, api } = mountWithApp(InboxMessageDeliveries, {
      props: { message },
      api: { inbox: { controlDelivery: vi.fn().mockResolvedValue({ ok: true }) } }
    })
    mounted = wrapper
    const store = useInboxDelivery(pinia)
    store.snapshot = snapshot
    await flushPromises()
    expect(wrapper.get('.delivery-button').text()).toContain('gescheitert')
    await wrapper.get('.delivery-button').trigger('click')
    expect(wrapper.get('tbody tr').text()).toContain('Rate limit')
    const retry = wrapper.findAll('tbody button').find((button) => button.text() === 'Erneut ausführen')!
    await retry.trigger('click')
    expect(api.inbox.controlDelivery).toHaveBeenLastCalledWith({ id: recipientId, action: 'retry' })
    store.snapshot = { ...snapshot, deliveries: [{ ...row, status: 'running', reason: undefined }] }
    await flushPromises()
    await wrapper.get('tbody button').trigger('click')
    await flushPromises()
    expect(api.inbox.controlDelivery).toHaveBeenLastCalledWith({ id: recipientId, action: 'stop' })
    expect(wrapper.get('tbody button').attributes('disabled')).toBeDefined()
    expect(wrapper.get('tbody button').text()).toBe('Stoppt …')
  })

  it('zeigt nur den Ausführungszustand und die erreichte Grenze ohne Teilantwort', async () => {
    const { wrapper, pinia } = mountWithApp(InboxLiveDelivery, { props: { thread } })
    mounted = wrapper
    const store = useInboxDelivery(pinia)
    const update = (text: string) => {
      store.snapshot = { ...snapshot, deliveries: [{ ...row, status: 'running', text }] }
    }
    update('Erster Teil')
    await flushPromises()
    const article = wrapper.get('.live-answer').element
    expect(wrapper.get('.live-answer').text()).toContain('in Arbeit')
    update('Erster Teil und zweiter Teil')
    await flushPromises()
    expect(wrapper.get('.live-answer').element).toBe(article)
    expect(wrapper.get('.live-answer').text()).not.toContain('Erster Teil')
    store.snapshot = {
      ...snapshot,
      deliveries: [{ ...row, status: 'blocked', reason: 'activation-limit' }],
      chains: [{ correlationId: messageId, activations: 8, minutes: 2, delegations: 1 }]
    }
    await flushPromises()
    expect(wrapper.get('.chain-stop').text()).toContain('angehalten')
    expect(wrapper.get('.chain-stop').text()).toContain('8 von 8')
  })

  it('zeigt die erreichte Zeitgrenze auch bei unklarem Ausgang ohne wartende Zustellung', async () => {
    const { wrapper, pinia } = mountWithApp(InboxLiveDelivery, { props: { thread } })
    mounted = wrapper
    useInboxDelivery(pinia).snapshot = {
      ...snapshot,
      deliveries: [{ ...row, status: 'uncertain', reason: 'chain-timeout' }]
    }
    await flushPromises()
    expect(wrapper.get('.chain-stop').text()).toContain('angehalten')
  })

  it('prüft optionale Grenzen und speichert das Abschalten getrennt von unveränderten Werten', async () => {
    const pinia = createPinia()
    const settings = { ...defaultDeliverySettings, hourly: 12, perAgent: 4, queue: 0 }
    useInboxDelivery(pinia).snapshot = { ...snapshot, settings }
    const { wrapper, api } = mountWithApp(InboxDeliverySettings, {
      pinia,
      api: {
        inbox: {
          deliveryProvider: vi.fn().mockResolvedValue({ authStatus: 'signed-in' }),
          configureDelivery: vi.fn().mockResolvedValue({ ok: true })
        }
      }
    })
    mounted = wrapper
    const hourly = wrapper.get<HTMLInputElement>('input[name="hourly"]')
    expect(hourly.element.value).toBe('12')
    await hourly.setValue(0)
    const active = wrapper.get('input[name="activeChains"]')
    await active.setValue(10001)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(api.inbox.configureDelivery).not.toHaveBeenCalled()
    await active.setValue(3)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.inbox.configureDelivery).toHaveBeenCalledExactlyOnceWith({
      settings: { ...settings, hourly: 0, activeChains: 3 }
    })
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
  it('prüft den Provider beim Öffnen und speichert Pause und Grenzen erst mit Übernehmen', async () => {
    const { wrapper, api } = mountWithApp(InboxDeliverySettings, {
      api: {
        inbox: {
          deliveryProvider: vi.fn().mockResolvedValue({ authStatus: 'signed-out', version: '2.1.345' }),
          configureDelivery: vi.fn().mockResolvedValue({ ok: true })
        }
      }
    })
    mounted = wrapper
    await flushPromises()
    expect(api.inbox.deliveryProvider).toHaveBeenCalledTimes(1)
    expect(wrapper.get('.provider').text()).toContain('nicht angemeldet')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    for (const key of ['hourly', 'perAgent', 'activeChains', 'queue']) {
      expect(wrapper.get<HTMLInputElement>('input[name="' + key + '"]').element.value).toBe('0')
    }
    await wrapper.get('input[name="concurrent"]').setValue(3)
    expect(api.inbox.configureDelivery).not.toHaveBeenCalled()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.inbox.configureDelivery).toHaveBeenCalledWith({
      settings: { ...defaultDeliverySettings, concurrent: 3, paused: true }
    })
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
