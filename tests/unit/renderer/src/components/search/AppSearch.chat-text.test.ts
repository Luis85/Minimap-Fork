/**
 * Der Reiter „Text“ findet Nachrichten der Inbox-Chats (suche/08): neben ripgrep, Öffnen an der Nachricht.
 * Gefunden vom Index der Inbox im Hauptprozess (suche/10); hier antwortet die Fake-API wie er.
 */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import type { InboxSnapshot } from '@src/shared/agent-inbox/model'
import { contract } from '@src/shared/contract'
import { absolutePath } from '@src/shared/brands'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp } from '@tests/unit/mount'
import { lineMatch } from '@tests/fakes/text-search'
import AppSearch from '@src/renderer/src/components/search/AppSearch.vue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxChatOpenStore } from '@src/renderer/src/stores/inbox-chat-open'
import { useStartupStore } from '@src/renderer/src/stores/startup'

const threadId = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const messageId = 'f5163bae-6909-43bd-bcd1-b8d667981722'
const message = {
  id: messageId,
  threadId,
  createdAt: '2026-12-11T11:04:00Z',
  from: 'human:owner',
  to: ['human:owner'],
  kind: 'message',
  replyTo: null,
  correlationId: messageId,
  expectsResponse: false,
  references: [],
  body: 'Die Projektübergabe ist fertig.'
} as const
const chats = {
  revision: 1,
  baseline: 1,
  threads: [
    {
      id: threadId,
      title: 'Projektübergabe',
      createdAt: '2026-12-11T11:00:00Z',
      createdBy: 'human:owner',
      participants: ['human:owner'],
      lifecycle: 'archived',
      mode: 'addressed',
      references: [],
      body: '',
      messages: [message]
    }
  ],
  profiles: [],
  diagnostics: []
} as unknown as InboxSnapshot

function mountText() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useEnvironmentStore().environment = { name: 'Minimap', path: absolutePath('/repo') }
  useStartupStore().claude = { state: 'ok' }
  useInboxStore().snapshot = chats
  useDialogsStore().openAppSearch('text')
  const api = fakeApi()
  api.answer(contract.inbox.search, ({ query }) =>
    query === 'fertig'
      ? [{ threadId, messageId, excerpt: 'Die Projektübergabe ist fertig. Projektübergabe human:owner' }]
      : []
  )
  const mounted = mountWithApp(AppSearch, { attach: true, pinia, props: { tab: 'text' }, api })
  return { ...mounted, field: mounted.wrapper.get('input').element as HTMLInputElement }
}

type Mounted = ReturnType<typeof mountText>

/** Tippt und wartet, bis die Suche im Hauptprozess gestartet ist; gibt ihre Nummer. */
async function search({ wrapper, api }: Mounted, query: string): Promise<number> {
  await wrapper.get('input').setValue(query)
  await vi.waitFor(() => expect(api.search.textStart).toHaveBeenCalledWith({ searchId: expect.any(Number), query }), {
    timeout: 5_000
  })
  return api.search.textStart.mock.calls.at(-1)![0].searchId
}

const heads = ({ wrapper }: Mounted) => wrapper.findAll('.group-head.file .head-name').map((head) => head.text())

describe('Reiter „Text“: Nachrichten der Chats (suche/08)', () => {
  it('zeigt die Nachricht unter ihrem Chat vor den Dateien und zählt beide', async () => {
    const mounted = mountText()
    const searchId = await search(mounted, 'fertig')
    mounted.api.emit('search.text', {
      searchId,
      matches: [lineMatch('docs/plan.md', 3, 'Plan fertig', 'fertig')],
      done: true,
      truncated: false
    })
    await vi.waitFor(() => expect(heads(mounted)).toEqual(['Projektübergabe', 'plan.md']), {
      timeout: 5_000
    })
    const chat = mounted.wrapper.get('[role="option"].line')
    expect(chat.get('.snippet').text()).toBe('Du: Die Projektübergabe ist fertig.')
    expect(chat.get('.snippet mark').text()).toBe('fertig')
    expect(chat.classes()).toContain('faded')
    expect(chat.get('.visually-hidden').text()).toBe('Nachricht 1')
    expect(mounted.wrapper.get('.group-head.file .folder').text()).toBe('archiviert')
    expect(mounted.wrapper.get('.hint').text()).toBe('2 Fundstellen in 1 Datei und 1 Chat')
  })

  it('Enter öffnet den Chat an der Nachricht, auch archiviert', async () => {
    const mounted = mountText()
    const openChat = vi.spyOn(useInboxChatOpenStore(), 'openChat').mockResolvedValue(true)
    const searchId = await search(mounted, 'fertig')
    mounted.api.emit('search.text', { searchId, matches: [], done: true, truncated: false })
    await vi.waitFor(() => expect(mounted.wrapper.get('.hint').text()).toBe('1 Fundstelle in 1 Chat'), {
      timeout: 5_000
    })
    expect(heads(mounted)).toEqual(['Projektübergabe'])
    mounted.field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(openChat).toHaveBeenCalledExactlyOnceWith(threadId, messageId)
  })

  it('fällt ripgrep aus, steht der Fehler unter den Treffern der Chats', async () => {
    const mounted = mountText()
    const searchId = await search(mounted, 'fertig')
    mounted.api.emit('search.text', { searchId, matches: [], done: true, truncated: false, failure: 'rg-missing' })
    await vi.waitFor(
      () =>
        expect(mounted.wrapper.find('.hint.failure[role="alert"]').text()).toBe(
          'Die Textsuche ist ausgefallen: ripgrep fehlt.'
        ),
      { timeout: 5_000 }
    )
    await vi.waitFor(() => expect(heads(mounted)).toEqual(['Projektübergabe']), { timeout: 5_000 })
  })
})
