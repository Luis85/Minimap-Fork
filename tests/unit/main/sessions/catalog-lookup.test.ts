import { describe, expect, it, vi } from 'vitest'
import { lookupSession, nativeHistory, terminalHistory } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'
import { createSessionRegister } from '@src/main/sessions'

it('liest ausgelagerte und verschachtelte Verläufe nur mit passendem Arbeitsordner', async () => {
  const root = absolutePath('/repo')
  const cwd = absolutePath('/repo/nested')
  const id = sid('old')
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const list = () => ({ revision: 1, sessions: [] })
  const sessions = {
    environmentSessions: async () => [{ id, cwd, status: 'ended' as const, lastActivity: 1, archived: false }],
    cwdInEnvironment: vi.fn(async () => cwd),
    isHiddenSession: async () => false
  }
  const lookup = () => lookupSession(book, { list }, sessions, root, id)
  expect(await lookup()).toMatchObject({ id, place: { environment: root, cwd } })
  const failed = vi.fn()
  const offline = {
    ...sessions,
    environmentSessions: async () => {
      throw Error('offline')
    }
  }
  expect(await lookupSession(book, { list }, offline, root, id, failed)).toMatchObject({
    id,
    place: { environment: root, cwd }
  })
  expect(failed).toHaveBeenCalledWith(Error('offline'))
  expect(book.get(id)).toBeUndefined()
  book.background(id, cwd, cwd)
  expect(await lookup()).toMatchObject({ id, place: { environment: root, cwd }, holder: 'external' })
  expect(book.get(id)?.place.environment).toBe(cwd)
  expect(
    await lookupSession(book, { list }, { ...sessions, cwdInEnvironment: async () => undefined }, root, id)
  ).toBeUndefined()
})

describe('der Verlauf im Katalog', () => {
  const root = absolutePath('/repo')
  const id = sid('chat')
  const entry = { kind: 'message' as const, role: 'user' as const, text: 'Aus der Datei' }
  /** Liest wie der Anbieter erst, wenn die Session zu dieser Umgebung gehört. */
  const sessions = (cwd = absolutePath('/repo/a')) => ({
    cwdInEnvironment: async (at: string) => (at === root ? cwd : undefined),
    sessionHistory: vi.fn(async (_id: unknown, allowed: () => Promise<boolean>) =>
      (await allowed()) ? { value: [entry] } : { reason: 'denied' as const }
    )
  })
  const chat = {
    entry: { conversation: { history: [{ prompt: 'Hallo', events: [{ kind: 'text-delta', text: 'Ja' }] }] } }
  }
  const native = (found: object) => ({ find: () => found }) as unknown as Parameters<typeof nativeHistory>[0]

  it('eines Terminals kommt aus der Datei des Anbieters, eines fremden Ordners ist leer', async () => {
    expect(await terminalHistory(sessions(), root, id)).toEqual([entry])
    expect(await terminalHistory(sessions(), absolutePath('/fremd'), id)).toEqual([])
  })

  it('eines Chats kommt aus Minimap; gehört er nicht hierher, fragt niemand den Anbieter', async () => {
    const read = sessions()
    expect(await nativeHistory(native({ value: chat }), read, root, id)).toMatchObject([
      { text: 'Hallo' },
      { text: 'Ja' }
    ])
    expect(await nativeHistory(native({ reason: 'missing' }), read, root, id)).toEqual([])
    expect(read.sessionHistory).not.toHaveBeenCalled()
  })
})
