/** Codeblöcke und Nachrichten am Handy kopieren, auch während der Agent weiterarbeitet (remote-control/205). */
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import ChatMessage from '@src/renderer/src/phone/components/chat/ChatMessage.vue'
import InboxThread from '@src/renderer/src/phone/components/inbox/InboxThread.vue'
import type { RemoteView } from '@src/shared/remote'
import type { HistoryEntry } from '@src/shared/session'
import { fakeComputer } from './fake-computer'
import { narrow, open, pairedPage, settle } from './phone-page'

const agent = (text: string): HistoryEntry => ({ kind: 'message', role: 'assistant', text })
const user = (text: string): HistoryEntry => ({ kind: 'message', role: 'user', text })
const read: HistoryEntry = { kind: 'tool', name: 'Read', subagent: false, target: 'src/a.ts' }
const code = 'if (a) {\n  b()\n}\n'
const fence = '```ts\n' + code + '```'

let computer: ReturnType<typeof fakeComputer>
let write: MockInstance<(text: string) => Promise<void>>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
  write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})
async function chat(entries: HistoryEntry[], view: Partial<RemoteView> = {}): Promise<VueWrapper> {
  computer.add({ id: 'chat', title: 'Chat' }, { writable: true, ...view })
  computer.histories.set('chat', entries)
  const page = await pairedPage()
  await open(page)
  return page
}
const whole = (page: VueWrapper) => page.findAll('button[aria-label="Text kopieren"]')
const blocks = (page: VueWrapper) => page.findAll('.chat-code-copy button')
async function tap(button: DOMWrapper<Element> | undefined): Promise<string | undefined> {
  write.mockClear()
  await button!.trigger('click')
  await settle()
  return write.mock.lastCall?.[0]
}

it('kopiert Code und Text einer Zwischenantwort, während der Agent weiterarbeitet', async () => {
  const page = await chat([user('Los\n  geht’s'), agent('Zuerst **so**:\n\n' + fence), read], { status: 'running' })
  expect(blocks(page)).toHaveLength(1)
  expect(await tap(blocks(page)[0])).toBe(code)
  const [own, answer] = whole(page)
  expect(await tap(own)).toBe('Los\n  geht’s')
  expect(await tap(answer)).toBe('Zuerst **so**:\n\n' + fence)
})

it('kopiert die jüngste Antwort, während eine Anfrage offen ist', async () => {
  const page = await chat([user('Los'), agent(fence)], { status: 'needs-you', waitingFor: 'permission prompt' })
  expect(blocks(page)).toHaveLength(1)
  expect(await tap(whole(page)[1])).toBe(fence)
})

it('bietet an einer wachsenden Antwort nur die Blöcke an, hinter denen es weitergeht', async () => {
  const page = await chat([user('Los'), agent('Erst\n\n' + fence.slice(0, -5))], { status: 'running' })
  const grow = async (text: string): Promise<void> => {
    computer.histories.set('chat', [user('Los'), agent(text)])
    computer.changed()
    await settle()
  }
  expect(blocks(page)).toHaveLength(0)
  expect(whole(page)).toHaveLength(1)
  await grow('Erst\n\n' + fence + '\n\nDann\n\n```\nhal')
  expect(blocks(page)).toHaveLength(1)
  expect(await tap(blocks(page)[0])).toBe(code)
  computer.views.get('chat')!.status = 'free'
  await grow('Erst\n\n' + fence + '\n\nDann\n\n```\nhalb\n```')
  expect(blocks(page)).toHaveLength(2)
})

it('sagt sichtbar, wenn der Browser das Kopieren nicht zulässt', async () => {
  write.mockRejectedValue(new DOMException('nein', 'NotAllowedError'))
  const page = await chat([user('Los'), agent(fence), read, agent('Fertig')])
  await tap(whole(page)[1])
  expect(page.get('.body .beside .failed').text()).toBe('Kopieren fehlgeschlagen')
  await tap(blocks(page)[0])
  expect(page.get('.chat-code-copy .failed').text()).toBe('Kopieren fehlgeschlagen')
  expect(page.text()).not.toContain('Kopiert')
})

it('kopiert auch Nachrichten der Inbox und die Beschreibung eines Pull Requests', async () => {
  const messages = { id: 'm', from: 'Reviewer', agoMs: 1_000, body: fence }
  computer.inbox.add('copy', { messages: [messages] })
  const inbox = mount(InboxThread, {
    props: { chat: computer.inbox.chats.get('copy')!, allowed: false, resumes: false, locked: false, option: '' }
  })
  await settle()
  expect(inbox.findAll('.chat-code-copy button, button[aria-label="Text kopieren"]')).toHaveLength(2)
  const message = mount(ChatMessage, { props: { author: 'Beschreibung', text: fence } })
  await settle()
  expect(message.findAll('.chat-code-copy button, button[aria-label="Text kopieren"]')).toHaveLength(2)
})
