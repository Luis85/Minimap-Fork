import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { InboxMessage, InboxSnapshot } from '@src/shared/agent-inbox/model'
import InboxView from '@src/renderer/src/components/agent-inbox/InboxView.vue'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxChatOpenStore, type ChatOpenRequest } from '@src/renderer/src/stores/inbox-chat-open'
import { mountWithApp } from '@tests/unit/mount'

const open = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const archived = '90d5db45-9f4f-4f2e-bdac-ed944b8aeeb3'
const createdAt = '2026-12-11T11:00:00Z'

const note = (id: string, threadId: string, body: string): InboxMessage => ({
  id,
  threadId,
  from: 'human:owner',
  to: [],
  kind: 'message',
  createdAt,
  correlationId: id,
  replyTo: null,
  expectsResponse: false,
  references: [],
  body,
  fingerprint: id,
  isNew: false
})

const thread = (id: string, title: string, lifecycle: 'open' | 'archived', messages: InboxMessage[]) => ({
  id,
  title,
  createdAt,
  createdBy: 'human:owner',
  participants: ['human:owner'],
  lifecycle,
  mode: 'addressed' as const,
  references: [],
  body: '',
  messages
})

const later = '5d0f4a52-4a8e-4d55-9a5e-0c7b8f1f2a11'
const snapshot: InboxSnapshot = {
  revision: 1,
  baseline: 1,
  threads: [
    thread(open, 'Offener Chat', 'open', [note('0b6c3f0e-9a55-4a7d-8f43-2a0f6f7c1d01', open, 'Erste')]),
    thread(archived, 'Alter Chat', 'archived', [
      note('1b6c3f0e-9a55-4a7d-8f43-2a0f6f7c1d02', archived, 'Anfang'),
      note(later, archived, 'Die gesuchte Stelle')
    ])
  ],
  profiles: [],
  diagnostics: []
}

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

async function show(before?: ChatOpenRequest, search = vi.fn().mockResolvedValue([])) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (before) useInboxChatOpenStore(pinia).request = before
  const { wrapper } = mountWithApp(InboxView, {
    api: {
      inbox: { list: vi.fn().mockResolvedValue(snapshot), search },
      inboxExchange: { run: vi.fn().mockResolvedValue({ state: 'templates', items: [] }) }
    },
    attach: true,
    pinia
  })
  mounted = wrapper
  useInboxStore(pinia).follow()
  await flushPromises()
  return { wrapper, chats: useInboxChatOpenStore(pinia) }
}

// Das Archiv steht in V2 nicht unter den drei Knöpfen, sondern als eigener Filter unter dem Suchfeld.
const pressed = (wrapper: VueWrapper): string => wrapper.get('.filters').text()

describe('Inbox: Chat von außerhalb öffnen (suche/03, suche/08)', () => {
  it('wählt einen archivierten Chat im Archiv und springt an die Nachricht, die Bitte ist erledigt', async () => {
    const { wrapper, chats } = await show()
    chats.request = { threadId: archived, messageId: later }
    await flushPromises()
    expect(wrapper.get('.conversation').attributes('aria-label')).toBe('Alter Chat')
    expect(pressed(wrapper)).toContain('Archiv')
    expect(document.activeElement?.getAttribute('data-inbox-message')).toBe(later)
    expect(chats.request).toBeUndefined()
  })

  it('Filter, Suche und Label der Inbox weichen nur, wenn sie den Chat verbergen', async () => {
    const search = vi.fn().mockResolvedValue([{ threadId: open, excerpt: 'Erste' }])
    const { wrapper, chats } = await show(undefined, search)
    chats.request = { threadId: archived }
    await flushPromises()
    expect(pressed(wrapper)).toContain('Archiv')
    const input = () => wrapper.get<HTMLInputElement>('input[type="search"]')
    await input().setValue('Erste')
    await flushPromises()
    chats.request = { threadId: open }
    await flushPromises()
    expect(wrapper.get('.conversation').attributes('aria-label')).toBe('Offener Chat')
    expect(input().element.value).toBe('Erste')

    search.mockResolvedValue([])
    await input().setValue('Nichts')
    await flushPromises()
    chats.request = { threadId: archived }
    await flushPromises()
    expect(wrapper.get('.conversation').attributes('aria-label')).toBe('Alter Chat')
    expect(input().element.value).toBe('')
    expect(pressed(wrapper)).toContain('Archiv')
  })

  it('wie aus der Suche: Die Bitte steht schon, bevor die Inbox aufgeht; sie wählt Chat und Nachricht', async () => {
    const { wrapper, chats } = await show({ threadId: archived, messageId: later })
    expect(wrapper.get('.conversation').attributes('aria-label')).toBe('Alter Chat')
    expect(document.activeElement?.getAttribute('data-inbox-message')).toBe(later)
    expect(chats.request).toBeUndefined()
  })

  it('eine Bitte um einen Chat, den es in der geladenen Inbox nicht gibt, verfällt und greift nicht später', async () => {
    const gone = '0b8f4a52-4a8e-4d55-9a5e-0c7b8f1f2a99'
    const { chats } = await show({ threadId: gone })
    expect(chats.request).toBeUndefined()
  })
})
