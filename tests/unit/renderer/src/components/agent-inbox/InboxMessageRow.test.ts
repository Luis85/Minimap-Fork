import { describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { message, snapshot, uid } from '@tests/fakes/inbox-snapshot'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useExplorerStore } from '@src/renderer/src/stores/explorer'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import InboxMessageRow from '@src/renderer/src/components/agent-inbox/InboxMessageRow.vue'

describe('Nachrichtentext und Verweise', () => {
  it('nennt eine abweichende Priorität als Wort, auch in einer fortgesetzten Folge', () => {
    const head = (priority: 'urgent' | 'normal' | 'low') => {
      const props = { message: message(4, { priority }), profiles: [], continued: true }
      const { wrapper } = mountWithApp(InboxMessageRow, { props })
      const text = wrapper.get('.message-head').text()
      wrapper.unmount()
      return text
    }
    expect(head('urgent')).toContain('Dringend')
    expect(head('low')).toContain('Niedrig')
    expect(head('normal')).not.toContain('Normal')
  })
  it('kopiert Klartext, Markdown und nur den relativen Ablageort und meldet eine Ablehnung', async () => {
    const entry = message(4, { body: 'Bitte **prüfen**' })
    const writeText = vi.fn().mockResolvedValue({ ok: true })
    const { wrapper } = mountWithApp(InboxMessageRow, {
      props: { message: entry, profiles: [] },
      api: { clipboard: { writeText } }
    })
    for (const [name, text] of [
      ['Text kopieren', 'Bitte prüfen'],
      ['Markdown kopieren', entry.body],
      ['Link kopieren', '.minimap/chats/' + entry.threadId + '/' + entry.id + '.md']
    ]) {
      const button = wrapper.findAll('.actions button').find((button) => button.text() === name)!
      await button.trigger('click')
      await flushPromises()
      expect(writeText).toHaveBeenLastCalledWith(text)
    }
    writeText.mockResolvedValueOnce({ ok: false })
    await wrapper.get('.actions button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe('Ziel nicht gefunden')
    writeText.mockRejectedValueOnce(new Error())
    await wrapper.get('.actions button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe('Ziel nicht gefunden')
    wrapper.unmount()
  })
  it('folgt Nachrichten, Epics und lokalen Dateien, aber keinem Pfad nach außen', async () => {
    const entry = message(3, { references: [{ kind: 'epic', id: 'planung' }] })
    entry.body =
      '[Ursprung](.minimap/chats/' +
      entry.threadId +
      '/' +
      uid(1) +
      '.md) [Plan](epic:planung) [Text](docs/plan.md) [Außen](../privat.md)'
    const { wrapper, pinia } = mountWithApp(InboxMessageRow, { props: { message: entry, profiles: [] } })
    const file = vi.spyOn(useViewOpenStore(pinia), 'showFile').mockResolvedValue(true)
    const reveal = vi.spyOn(useExplorerStore(pinia), 'reveal').mockImplementation(() => {})
    const epic = vi.spyOn(useWorkflowNavigationStore(pinia), 'showEpic').mockImplementation(() => {})
    const links = wrapper.findAll('.message-body a')
    expect(links).toHaveLength(4)
    for (const link of links) await link.trigger('click')
    await flushPromises()
    expect(wrapper.emitted('jump')).toEqual([[uid(1)]])
    expect(epic).toHaveBeenCalledWith('planung')
    expect(file).toHaveBeenCalledExactlyOnceWith('docs/plan.md', undefined)
    expect(reveal).toHaveBeenCalledExactlyOnceWith('docs/plan.md')
    expect(wrapper.get('[role=status]').text()).toBe('Ziel nicht gefunden')
    wrapper.unmount()
  })
})

it('erreicht lokale Ziele mit Enter und prüft den dekodierten Pfad vor dem Öffnen', async () => {
  const body = '[Plan](B%C3%BCro%20A.md#Gr%C3%B6%C3%9Fe) [Zeile](src/x.ts#L4-L8) [Ausweg](%2e%2e/weg) [Fehler](%C3)'
  const { wrapper, pinia } = mountWithApp(InboxMessageRow, { props: { message: message(3, { body }), profiles: [] } })
  const file = vi.spyOn(useViewOpenStore(pinia), 'showFile').mockResolvedValue(true)
  vi.spyOn(useExplorerStore(pinia), 'reveal').mockImplementation(() => {})
  await flushPromises()
  const links = wrapper.findAll('.message-body a[role=link]')
  expect(links).toHaveLength(4)
  for (const link of links) {
    expect(link.attributes('tabindex')).toBe('0')
    await link.trigger('keydown', { key: 'Enter' })
  }
  expect(file.mock.calls).toEqual([
    ['Büro A.md', { line: 1, heading: 'Größe' }],
    ['src/x.ts', { line: 4, endLine: 8 }]
  ])
  expect(wrapper.get('[role=status]').text()).toBe('Ziel nicht gefunden')
  wrapper.unmount()
})

it('öffnet ein Artefakt des Chats, springt nur zu bekannten Nachrichten und versteht datei:zeile', async () => {
  const entry = message(3)
  const chat = '.minimap/chats/' + entry.threadId + '/'
  const plan = chat + 'artifacts/plan.md'
  entry.references = [{ kind: 'artifact', path: plan }]
  entry.body = `[Plan](${plan}) [Zeile](src/x.ts:12) [Da](${chat}${uid(1)}.md) [Weg](${chat}${uid(9)}.md) [Kopf](${chat}thread.md) [Stelle](src/x.ts:4-8)`
  const { wrapper, pinia } = mountWithApp(InboxMessageRow, { props: { message: entry, profiles: [] } })
  useInboxStore(pinia).snapshot = snapshot([message(1), entry])
  const file = vi.spyOn(useViewOpenStore(pinia), 'showFile').mockResolvedValue(true)
  vi.spyOn(useExplorerStore(pinia), 'reveal').mockImplementation(() => {})
  const links = wrapper.findAll('.message-body a')
  for (const link of links.slice(0, 3)) await link.trigger('click')
  expect(file.mock.calls).toEqual([
    [plan, undefined],
    ['src/x.ts', { line: 12, endLine: 12 }]
  ])
  expect(wrapper.emitted('jump')).toEqual([[uid(1)]])
  expect(wrapper.find('[role=status]').exists()).toBe(false)
  for (const link of links.slice(4)) await link.trigger('click')
  expect(file.mock.calls.slice(2)).toEqual([
    [chat + 'thread.md', undefined],
    ['src/x.ts', { line: 4, endLine: 8 }]
  ])
  await links[3]!.trigger('click')
  expect(wrapper.emitted('jump')).toHaveLength(1)
  expect(wrapper.get('[role=status]').text()).toBe('Ziel nicht gefunden')
  wrapper.unmount()
})
