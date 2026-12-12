import { afterEach, describe, it, expect, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxDraftStore } from '@src/renderer/src/stores/inbox-drafts'
import InboxComposer from '@src/renderer/src/components/agent-inbox/InboxComposer.vue'
import InboxNewChat from '@src/renderer/src/components/agent-inbox/InboxNewChat.vue'
import { snapshot, message } from '../../../../main/agent-inbox/delivery-fixture'

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  vi.useRealTimers()
})

describe('Nachrichten veröffentlichen', () => {
  it('beginnt mit dem Text und adressiert ein externes Postfach ohne Aktivierung', async () => {
    const data = snapshot([message(1)])
    data.profiles[0]!.provider = 'mailbox'
    data.profiles[0]!.activation = 'disabled'
    const { wrapper, pinia, api } = mountWithApp(InboxNewChat, {
      props: { recipient: 'agent:architekt' },
      api: {
        inbox: {
          chatDraft: vi.fn().mockResolvedValue(null),
          createChat: vi.fn().mockResolvedValue({ reason: 'failed' }),
          saveChatDraft: vi.fn().mockResolvedValue({ ok: true })
        }
      }
    })
    mounted = wrapper
    useInboxStore(pinia).snapshot = data
    await flushPromises()
    expect(wrapper.find('input,textarea,select').element.tagName).toBe('TEXTAREA')
    expect(wrapper.get('.activation').text()).toContain('Nur Postfach')
    await wrapper.get('textarea').setValue('Bitte gegenlesen')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.inbox.createChat).toHaveBeenCalledWith(
      expect.objectContaining({ to: ['agent:architekt'], body: 'Bitte gegenlesen' })
    )
    expect(wrapper.get('textarea').element.value).toBe('Bitte gegenlesen')
  })
  it('sichert den Entwurf nach 500 ms und wiederholt bei Schreibfehlern denselben Schlüssel', async () => {
    const data = snapshot([message(1, { from: 'agent:tester', to: ['human:owner'], kind: 'status' })])
    const thread = data.threads[0]!
    const { wrapper, pinia, api } = mountWithApp(InboxComposer, {
      props: { thread },
      api: {
        inbox: {
          chatDraft: vi.fn().mockResolvedValue(null),
          sendMessage: vi
            .fn()
            .mockResolvedValueOnce({ reason: 'failed' })
            .mockResolvedValue({ ok: true, id: message(2).id }),
          saveChatDraft: vi.fn().mockResolvedValue({ ok: true })
        }
      }
    })
    mounted = wrapper
    useInboxStore(pinia).snapshot = data
    await flushPromises()
    vi.useFakeTimers()
    await wrapper.get('textarea').setValue('Erste Zeile\nZweite Zeile')
    await vi.advanceTimersByTimeAsync(500)
    expect(api.inbox.saveChatDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        draft: expect.objectContaining({ to: ['agent:tester'], body: 'Erste Zeile\nZweite Zeile' })
      })
    )
    vi.useRealTimers()
    await wrapper.get('textarea').trigger('keydown.enter', { ctrlKey: true })
    await flushPromises()
    const drafts = useInboxDraftStore(pinia)
    expect(drafts.values.get(thread.id)?.body).toContain('Erste Zeile')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const calls = vi.mocked(api.inbox.sendMessage).mock.calls
    expect(calls).toHaveLength(2)
    expect(calls[0]?.[0].idempotencyKey).toBeTruthy()
    expect(calls[1]?.[0].idempotencyKey).toBe(calls[0]?.[0].idempotencyKey)
    expect(drafts.values.get(thread.id)).toBeNull()
  })
})
