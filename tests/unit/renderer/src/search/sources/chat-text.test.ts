import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { messagesFor } from '@src/shared/i18n'
import { TEXT_SEARCH_LIMITS } from '@src/shared/text-search'
import type { SearchHit } from '@src/renderer/src/search/app-search'
import {
  CHAT_SLICE,
  chatTextSource,
  type ChatTextData,
  type ChatTextThread
} from '@src/renderer/src/search/sources/chat-text'
import { TEXT_DELAY_MS } from '@src/renderer/src/search/sources/text'

const de = messagesFor('de')

const message = (id: string, from: string, body: string, references: ChatTextThread['references'] = []) => ({
  id,
  from,
  body,
  references
})

const thread = (id: string, fields: Partial<ChatTextThread> = {}): ChatTextThread => ({
  id,
  title: `Chat ${id}`,
  participants: ['human:owner', 'agent:waechter'],
  lifecycle: 'open',
  references: [],
  messages: [],
  ...fields
})

function source(threads: readonly ChatTextThread[], fields: Partial<ChatTextData> = {}) {
  const open = vi.fn()
  const data: ChatTextData = {
    messages: de,
    threads,
    profiles: [{ id: 'waechter', name: 'Wächter', description: '', provider: 'claude-code' } as never],
    referenceText: (reference) => (reference.kind === 'epic' ? reference.id : reference.path),
    ...fields
  }
  return { open, chats: chatTextSource({ read: () => data, open }) }
}

/** Sucht und lässt die Pause und alle Scheiben verstreichen. */
async function searched(
  chats: ReturnType<typeof source>['chats'],
  query: string,
  signal = new AbortController().signal,
  progress?: { partial: (hits: readonly SearchHit[]) => void; failed: () => void }
): Promise<SearchHit[]> {
  const found = chats.search(query, signal, progress) as Promise<SearchHit[]>
  await vi.runAllTimersAsync()
  return found
}

const text = (hit: SearchHit) => hit.parts.map(({ text: piece }) => piece).join('')
const marked = (hit: SearchHit) => hit.parts.filter(({ match }) => match).map(({ text: piece }) => piece)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('Chats im Reiter „Text“ (suche/08)', () => {
  it('fragt unter zwei Zeichen nicht und erst nach einer kurzen Pause', async () => {
    const { chats } = source([thread('a', { messages: [message('m1', 'agent:waechter', 'Polarlicht')] })])
    expect(await chats.search('p', new AbortController().signal)).toEqual([])
    const found = chats.search('po', new AbortController().signal) as Promise<SearchHit[]>
    let done = false
    void found.then(() => (done = true))
    await vi.advanceTimersByTimeAsync(TEXT_DELAY_MS - 1)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(await found).toHaveLength(1)
  })

  it('findet Text einer Nachricht, Groß/klein egal, als feste Zeichenkette; Zeile: Absender und Ausschnitt', async () => {
    const { chats } = source([
      thread('a', {
        title: 'Wetter',
        messages: [
          message('m1', 'human:owner', 'Guten Morgen'),
          message('m2', 'agent:waechter', 'Erste Zeile\nHeute gibt es POLARLICHT (a.b) und Polarlicht')
        ]
      })
    ])
    const [hit, ...rest] = await searched(chats, 'polarlicht')
    expect(rest).toEqual([])
    expect(hit).toMatchObject({
      source: 'chat-text',
      icon: 'chat',
      line: 2,
      place: { kind: 'chat', threadId: 'a', messageId: 'm2' }
    })
    expect(text(hit!)).toBe('Wächter: Heute gibt es POLARLICHT (a.b) und Polarlicht')
    expect(marked(hit!)).toEqual(['POLARLICHT', 'Polarlicht'])
    expect(hit!.beside).toBeFalsy()
    // Sonderzeichen sind Text, kein Muster.
    expect((await searched(chats, '(a.b)')).map(marked)).toEqual([['(a.b)']])
    expect(await searched(chats, 'a.c')).toEqual([])
  })

  it('findet nach Absender: die erste Zeile der Nachricht, der Name markiert', async () => {
    const { chats } = source([
      thread('a', {
        messages: [message('m1', 'agent:waechter', '\nBericht fertig'), message('m2', 'human:owner', 'Danke')]
      })
    ])
    const hits = await searched(chats, 'wächter')
    expect(hits.map(text)).toEqual(['Wächter: Bericht fertig'])
    expect(hits.map(marked)).toEqual([['Wächter']])
  })

  it('findet nach Referenz, auch der des Chats an seiner ersten Nachricht', async () => {
    const { chats } = source([
      thread('a', {
        references: [{ kind: 'epic', id: 'nordlicht' }],
        messages: [
          message('m1', 'human:owner', 'Los'),
          message('m2', 'agent:waechter', 'Siehe Ticket', [{ kind: 'ticket', path: '.scratch/suche/issues/08-x.md' }])
        ]
      })
    ])
    expect((await searched(chats, 'nordlicht')).map(text)).toEqual(['Du: nordlicht'])
    const [ticket] = await searched(chats, 'suche/issues')
    expect(ticket).toMatchObject({ line: 2 })
    expect(marked(ticket!)).toEqual(['suche/issues'])
  })

  it('gruppiert je Chat: Titel, Symbol, rechts die Agenten; archivierte hinten, gekennzeichnet und zurückgenommen', async () => {
    const { chats } = source([
      thread('alt', { title: 'Alt', lifecycle: 'archived', messages: [message('m1', 'human:owner', 'Polarlicht')] }),
      thread('neu', { title: 'Neu', messages: [message('m2', 'human:owner', 'Polarlicht')] })
    ])
    const hits = await searched(chats, 'polar')
    expect(hits.map(({ group }) => group)).toEqual([
      { key: 'chat:neu', parts: [{ text: 'Neu', match: false }], icon: 'chat', context: 'Wächter' },
      { key: 'chat:alt', parts: [{ text: 'Alt', match: false }], icon: 'chat', context: 'Wächter · archiviert' }
    ])
    expect(hits.map(({ faded }) => !!faded)).toEqual([false, true])
  })

  it('kappt je Chat wie je Datei und gesamt', async () => {
    const many = (id: string, count: number) =>
      thread(id, {
        messages: Array.from({ length: count }, (_, index) => message(`${id}-${index}`, 'human:owner', 'Polarlicht'))
      })
    const { chats } = source([many('a', 8), many('b', 2)])
    const hits = await searched(chats, 'polar')
    expect(hits.filter(({ group }) => group?.key === 'chat:a')).toHaveLength(TEXT_SEARCH_LIMITS.perFile)
    expect(hits).toHaveLength(TEXT_SEARCH_LIMITS.perFile + 2)

    const crowd = Array.from({ length: TEXT_SEARCH_LIMITS.total / TEXT_SEARCH_LIMITS.perFile + 3 }, (_, index) =>
      many(`c${index}`, TEXT_SEARCH_LIMITS.perFile)
    )
    const all = source(crowd).chats.search('polar', new AbortController().signal) as Promise<SearchHit[]>
    await vi.runAllTimersAsync()
    expect(await all).toHaveLength(TEXT_SEARCH_LIMITS.total)
  })

  it('kürzt lange Zeilen hinter der Fundstelle', async () => {
    const long = `${'x'.repeat(50)} Polarlicht ${'y'.repeat(1_000)}`
    const { chats } = source([thread('a', { messages: [message('m1', 'human:owner', long)] })])
    const [hit] = await searched(chats, 'polar')
    expect(text(hit!).length).toBeLessThan(TEXT_SEARCH_LIMITS.lineLength + 20)
    expect(text(hit!).startsWith('Du: …')).toBe(true)
  })

  it('sucht in Scheiben, meldet Treffer gestreamt und hört bei neuer Eingabe auf', async () => {
    const threads = Array.from({ length: CHAT_SLICE * 2 + 1 }, (_, index) =>
      thread(`t${index}`, { messages: [message(`m${index}`, 'human:owner', 'Polarlicht')] })
    )
    const { chats } = source(threads)
    const all = vi.fn()
    expect(
      await searched(chats, 'polar', new AbortController().signal, { partial: all, failed: vi.fn() })
    ).toHaveLength(threads.length)
    expect(all.mock.calls.map(([hits]) => hits.length)).toEqual([CHAT_SLICE, CHAT_SLICE * 2, threads.length])

    // Nach der ersten Scheibe kommt eine neue Eingabe: Die Quelle sucht nicht weiter.
    const controller = new AbortController()
    const partial = vi.fn(() => controller.abort())
    expect(await searched(chats, 'polar', controller.signal, { partial, failed: vi.fn() })).toEqual([])
    expect(partial).toHaveBeenCalledOnce()
  })

  it('Enter öffnet den Chat an der Nachricht', async () => {
    const { chats, open } = source([
      thread('a', { lifecycle: 'archived', messages: [message('m1', 'human:owner', 'Polarlicht')] })
    ])
    const [hit] = await searched(chats, 'polar')
    chats.open(hit!, 'beside')
    expect(open).toHaveBeenCalledExactlyOnceWith('a', 'm1')
    chats.open({ ...hit!, place: undefined }, 'here')
    chats.open({ ...hit!, place: { kind: 'file', path: 'a.md', line: 1, column: 1 } }, 'here')
    expect(open).toHaveBeenCalledOnce()
  })
})
