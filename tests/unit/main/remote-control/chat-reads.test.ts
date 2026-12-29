/** Welche Chats Ungelesenes haben (remote-control/294): was zählt, wer es liest, und dass jedes Gerät dasselbe sieht. */
import { describe, expect, it, vi } from 'vitest'
import { createChatReads } from '@src/main/device-sessions'
import type { NativeEntry } from '@src/main/ports/native-history'
import { localOwner } from '@src/main/ports/connection'
import { computer, root, route } from './computer'

type Turn = NativeEntry['conversation']['history'][number]
type Event = Turn['events'][number]
const SESSION = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const event = (sequence: number, fields: object) =>
  ({ sessionId: SESSION, runId: 'lauf', sequence, ...fields }) as Event
const text = (sequence: number) => event(sequence, { kind: 'text-delta', text: 'Antwort' })
const question = (sequence: number, more: object = {}) =>
  event(sequence, {
    kind: 'requested',
    request: { requestId: `r${sequence}`, actionId: 'a', kind: 'question', subject: 'Welche?', ...more }
  })
const tool = (sequence: number) =>
  event(sequence, { kind: 'tool', tool: { actionId: 'a', action: 'command', status: 'completed', subject: 'ls' } })

function chat(turns: Event[][], open?: Event[]): Pick<NativeEntry, 'conversation'> {
  const history = turns.map((events, at) => ({
    commandId: `${at}`,
    submittedAt: 200,
    prompt: 'Und?',
    references: [],
    events
  }))
  const pending = (open ?? []).flatMap((one) => (one.kind === 'requested' ? [one.request] : []))
  const sequence = Math.max(0, ...turns.flat().map((one) => one.sequence))
  const snapshot = { sessionId: SESSION, sequence, phase: open ? 'active' : 'free', ...(open && { pending }) }
  return { conversation: { snapshot, history } } as unknown as Pick<NativeEntry, 'conversation'>
}
function reads(since = 100) {
  const known = new Map<string, number>()
  return createChatReads({
    since: () => since,
    of: (id) => known.get(id),
    mark: (id, sequence) => !!known.set(id, sequence),
    forget: (id) => known.delete(id)
  })
}

describe('Ungelesen', () => {
  it.each([
    ['eine Antwort', chat([[text(1)]]), true],
    ['eine Frage des Agenten, während er wartet', chat([[question(1)]], [question(1)]), true],
    ['die eigene Nachricht allein', chat([[]]), false],
    ['laufende Werkzeuge', chat([[tool(1)]], []), false],
    ['was er unterwegs schreibt', chat([[text(1)]], []), false],
    ['eine Rückfrage, die Minimap selbst beantwortet', chat([[question(1, { automatic: true })]]), false],
    ['ein Status ohne Antwort', chat([[event(1, { kind: 'completed' })]]), false]
  ])('%s: %s', (_name, one, unread) => {
    expect(reads().isUnread(one)).toBe(unread)
  })

  it('beginnt mit dieser Fassung: Was vorher da war, gilt als gelesen', () => {
    expect(reads(300).isUnread(chat([[text(1)]]))).toBe(false)
  })

  it('endet mit dem Lesen und kommt mit der nächsten Antwort wieder, nicht mit Werkzeugen oder einer Weckung', () => {
    const own = reads()
    const first = [text(1), tool(2)]
    own.mark(chat([first]), 2)
    expect(own.isUnread(chat([first]))).toBe(false)
    expect(own.isUnread(chat([first, [tool(3)]], []))).toBe(false)
    expect(own.isUnread(chat([first, [tool(3), text(4)]]))).toBe(true)
  })

  it('geht nur bis dahin, wo jemand war, nie zurück und nie über das Ende des Chats', () => {
    const own = reads()
    const both = chat([[text(1)], [text(5)]])
    own.mark(both, 3)
    expect(own.isUnread(both)).toBe(true)
    own.mark(both, 99)
    own.mark(both, 1)
    expect(own.isUnread(both)).toBe(false)
    expect(own.isUnread(chat([[text(1)], [text(5)], [text(6)]]))).toBe(true)
  })

  it('meldet nur, wenn sich für die Liste etwas ändert', () => {
    const own = reads()
    const changed = vi.fn()
    own.onChanged(changed)
    const one = chat([[text(1)]])
    own.mark(one, 0)
    expect(changed).not.toHaveBeenCalled()
    own.mark(one, 1)
    own.mark(one, 1)
    expect(changed).toHaveBeenCalledOnce()
  })
})

// Nach einem Neustart gilt es aus der Datei weiter: `adapters/app-data/chat-reads.test.ts`.
it.each(['App', 'Server ohne Fenster'])('%s: steht an der Zeile, bis ein Gerät das Ende gesehen hat', async (place) => {
  const { chat: phones, sessions, sources, windows } = await computer()
  if (place !== 'App') {
    windows.splice(0)
    Object.assign(sources, { openEnvironments: () => [root], ownerOf: () => localOwner(() => true) })
  }
  const phone = await route(phones)
  const [row] = await phone.rows()
  const [own] = sessions.overview.list(root).sessions
  const all = sessions.relations(root)
  if ('reason' in all) throw Error(all.reason)
  const entry = all.value.find(({ conversation }) => conversation.snapshot.sessionId === own!.id)!
  entry.conversation.history.push({
    ...{ commandId: 'neu', prompt: 'Und?', submittedAt: Number.MAX_SAFE_INTEGER, references: [] },
    events: [{ ...text(1), sessionId: own!.id } as Event]
  })
  const unread = async () => (await phone.rows()).find(({ id }) => id === row!.id)!.unread
  expect(await unread()).toBe(true)
  const sequence = entry.conversation.snapshot.sequence
  expect(await phone.post('/seen', { session: row!.id, sequence: -1 })).toBe(400)
  expect(await phone.post('/seen', { session: crypto.randomUUID(), sequence })).toBe(404)
  expect(await unread()).toBe(true)
  const changed = vi.fn()
  const watching = phones.watch('', changed)
  expect(await phone.post('/seen', { session: row!.id, sequence: Math.max(1, sequence) })).toBe(204)
  expect(changed).toHaveBeenCalledOnce()
  expect(await unread()).toBeUndefined()
  watching.dispose()
})
