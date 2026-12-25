import { afterEach, it, expect, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { message, snapshot, uid } from '@tests/fakes/inbox-snapshot'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxAgents } from '@src/renderer/src/stores/inbox-agents'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'
import type { AgentOverview, AgentWork } from '@src/shared/contract/minimap-agents'
import InboxThreadList from '@src/renderer/src/components/agent-inbox/InboxThreadList.vue'
import InboxView from '@src/renderer/src/components/agent-inbox/InboxView.vue'

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})
async function show(data: ReturnType<typeof snapshot>) {
  const result = mountWithApp(InboxView, {
    attach: true,
    api: {
      inbox: { list: vi.fn().mockResolvedValue(data) },
      inboxJobs: { list: vi.fn().mockResolvedValue({ value: [] }) }
    }
  })
  mounted = result.wrapper
  useInboxStore(result.pinia).follow()
  await flushPromises()
  return result
}
it('wechselt per Pfeiltasten die Unterhaltung und mit j und k zwischen offenen Fragen', async () => {
  const question = { from: 'agent:tester', to: ['human:owner'] }
  const { wrapper } = await show(
    snapshot([message(1, question), message(2, question), message(3, { threadId: uid(4) })])
  )
  const key = async (key: string) => {
    await wrapper.get('.inbox').trigger('keydown', { key })
    await flushPromises()
  }
  const active = () => wrapper.get('.chat-item[aria-current]').attributes('data-row')
  const clickAll = wrapper.findAll('.filter-options button').find((b) => b.text().startsWith('Alle'))!
  await clickAll.trigger('click')
  const first = active()
  await key('ArrowDown')
  const second = active()
  expect(second).not.toBe(first)
  await key('ArrowDown')
  expect(active()).toBe(second)
  await key('ArrowUp')
  expect(active()).toBe(first)
  await key('j')
  expect(wrapper.get('.filter-options [aria-pressed=true]').text()).toContain('Braucht dich')
  expect(document.activeElement).toBe(wrapper.get('[data-inbox-message="' + uid(1) + '"]').element)
  await key('j')
  expect(document.activeElement).toBe(wrapper.get('[data-inbox-message="' + uid(2) + '"]').element)
  await key('k')
  expect(document.activeElement).toBe(wrapper.get('[data-inbox-message="' + uid(1) + '"]').element)
  await wrapper.get('.inbox').trigger('keydown', { key: 'f', ctrlKey: true })
  await flushPromises()
  expect(document.activeElement).toBe(wrapper.get('.search').element)
})
it('zeigt einen Chat, in dem Minimap denkt, links unter „In Arbeit“ (AGENT-16)', async () => {
  const item = message(1, { to: ['agent:assistant'], kind: 'message', expectsResponse: false })
  const { wrapper, pinia } = await show(snapshot([item]))
  await wrapper
    .findAll('.filter-options button')
    .find((b) => b.text().startsWith('Alle'))!
    .trigger('click')
  const group = () => wrapper.get('.chat-list .group-label').text()
  expect(group()).toBe('Weitere Unterhaltungen')
  useInboxAgents(pinia).agents = [
    {
      id: 'assistant',
      name: 'Minimap',
      status: 'thinking',
      brain: true,
      work: [{ chat: item.threadId, message: item.id, state: 'running' }]
    }
  ]
  await flushPromises()
  expect(group()).toBe('In Arbeit')
})
it('nennt in der Zeile des Chats den Stand von Minimap, mit dem Vorrang der Zustellungen (AGENT-32)', async () => {
  const asked = { to: ['agent:assistant'], kind: 'message', expectsResponse: false } as const
  const [first, second] = [message(1, asked), message(2, asked)]
  const { wrapper, pinia } = await show(snapshot([first, second]))
  await wrapper
    .findAll('.filter-options button')
    .find((b) => b.text().startsWith('Alle'))!
    .trigger('click')
  const agent = { id: 'assistant', name: 'Minimap', status: 'waiting', brain: true } as const
  const word = async (patch: Partial<AgentOverview>) => {
    useInboxAgents(pinia).agents = [{ ...agent, ...patch }]
    await flushPromises()
    const status = wrapper.find('.chat-item .facts .delivery-status')
    return status.exists() ? status.text() : undefined
  }
  const work = (...states: AgentWork['state'][]) =>
    states.map((state, index) => ({ chat: first.threadId, message: [first, second][index]!.id, state }))
  expect(await word({})).toBeUndefined()
  expect(await word({ work: work('queued') })).toBe('wartet')
  expect(await word({ work: work('running', 'queued') })).toBe('in Arbeit')
  expect(await word({ work: work('failed', 'running') })).toBe('gescheitert')
  expect(await word({ work: work('canceled') })).toBeUndefined()
  expect(await word({ status: 'halted', halted: 'delivery-journal-unavailable' })).toBe('angehalten')

  // Eine Zustellung im selben Chat und der Agent haben eine gemeinsame Reihenfolge.
  const delivery = useInboxDelivery(pinia)
  const sent = { id: uid(6), threadId: first.threadId, messageId: first.id, recipient: 'tester', attempt: 0 }
  const deliver = (status: 'failed' | 'queued') => {
    delivery.snapshot = { ...delivery.snapshot, deliveries: [{ ...sent, status, updatedAt: 123 }] }
  }
  deliver('queued')
  expect(await word({ work: work('running') })).toBe('in Arbeit')
  deliver('failed')
  expect(await word({ work: work('running') })).toBe('gescheitert')
})
it('liest für die Zeilen eines langen Chats jede Nachricht nur wenige Male (AGENT-32, AGENT-18)', async () => {
  let reads = 0
  const asked = { to: ['agent:assistant'], kind: 'message', expectsResponse: false } as const
  const data = snapshot(Array.from({ length: 600 }, (_, index) => message(index + 1, asked)))
  const thread = data.threads[0]!
  const messages = thread.messages.map(({ from, ...rest }) =>
    Object.defineProperty(rest, 'from', { get: () => ((reads += 1), from) })
  ) as typeof thread.messages
  const latest = messages.at(-1)!
  const rows = messages.slice(0, 100).map((hit) => ({
    ...{ thread: { ...thread, messages }, latest, unread: 0, questions: 0, invalid: false },
    ...{ key: 'hit:' + hit.id, target: hit.id, excerpt: 'Treffer' }
  }))
  for (const row of rows) row.thread = rows[0]!.thread
  const none = { all: [], archive: [], unread: [], needs: [], running: [], failed: [], halted: [], later: [] }
  const { wrapper, pinia } = mountWithApp(InboxThreadList, {
    props: {
      ...{ rows, profiles: [], lists: none, selectedId: undefined, diagnostics: [] },
      ...{ filter: 'all', search: 'treffer' }
    } as never
  })
  mounted = wrapper
  await flushPromises()
  const work = [{ chat: thread.id, message: messages[5]!.id, state: 'running' as const }]
  reads = 0
  useInboxAgents(pinia).agents = [{ id: 'assistant', name: 'Minimap', status: 'thinking', brain: true, work }]
  await flushPromises()
  expect(wrapper.findAll('.facts .delivery-status')).toHaveLength(100)
  // Hundert Treffer in einem Chat: seine Nachrichten einmal, nicht je Zeile; dazu die Vorschau jeder Zeile.
  expect(reads).toBeLessThan(5 * messages.length)
})
it.each([1, 2] as const)(
  'springt aus den Aufträgen zur Nachricht und zeigt nur bei V1 die alte Zustellung (V%i)',
  async (version) => {
    const item = message(5, { kind: 'assignment', schemaVersion: version === 2 ? 2 : undefined })
    const { wrapper, pinia } = await show(snapshot([item]))
    const delivery = useInboxDelivery(pinia)
    delivery.snapshot = {
      ...delivery.snapshot,
      deliveries: [
        {
          id: uid(6),
          threadId: item.threadId,
          messageId: item.id,
          status: 'queued',
          recipient: 'architekt',
          attempt: 0,
          updatedAt: 123,
          coordinated: version === 2
        }
      ]
    }
    await wrapper.get('[data-inbox-tab=jobs]').trigger('click')
    await flushPromises()
    await wrapper.get('.jobs tbody button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-inbox-tab=messages]').attributes('aria-current')).toBe('page')
    expect(wrapper.get('.message-body').text()).toBe(item.body)
    expect(wrapper.find('.inbox-delivery-dialog').exists()).toBe(version === 1)
  }
)
