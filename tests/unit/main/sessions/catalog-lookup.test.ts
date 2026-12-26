import { expect, it, vi } from 'vitest'
import { lookupSession } from '@src/main/sessions'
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
  expect(book.get(id)).toBeUndefined()
  book.background(id, cwd, cwd)
  expect(await lookup()).toMatchObject({ id, place: { environment: root, cwd }, holder: 'external' })
  expect(book.get(id)?.place.environment).toBe(cwd)
  expect(
    await lookupSession(book, { list }, { ...sessions, cwdInEnvironment: async () => undefined }, root, id)
  ).toBeUndefined()
})
