/** Eine späte Sicherung bringt keinen gelöschten oder ersetzten Chat zurück (remote-control/375). */
import { expect, it, vi } from 'vitest'
import type { NativeEntry } from '@src/main/ports/native-history'
import type { NativeConversation } from '@src/main/sessions/native-conversation'
import { nativeRegister } from '@src/main/sessions/native-registry'
import { sid } from '@tests/fakes/session-id'

const id = sid('b26ed63f-8ae6-4daa-9320-9e234eacb754')
const entryOf = () => ({ conversation: { snapshot: { sessionId: id }, history: [] } }) as unknown as NativeEntry

function setup() {
  const entry = entryOf()
  const save = vi.fn(() => ({ value: true as const }))
  const isClosed = vi.fn(() => false)
  const register = nativeRegister(
    { load: () => ({ value: [entry] }), save, fateOf: () => 'deleted' },
    { restore: (one) => ({ entry: one }) as unknown as NativeConversation, isClosed }
  )
  const all = register.registry()
  if ('reason' in all) throw Error(all.reason)
  return { entry, save, isClosed, register, chats: all.value }
}

it('sichert einen Chat, den es gibt', () => {
  const { entry, save, register } = setup()
  expect(register.write(entry, () => entry)).toEqual({ value: true })
  expect(save).toHaveBeenCalledExactlyOnceWith(entry)
})

it('schreibt einen inzwischen gelöschten nicht mehr und fragt auch nicht nach seinem Inhalt', () => {
  const { entry, save, register, chats } = setup()
  chats.delete(id)
  const content = vi.fn(() => entry)
  expect(register.write(entry, content)).toEqual({ value: true })
  expect(content).not.toHaveBeenCalled()
  expect(save).not.toHaveBeenCalled()
})

it('überschreibt einen ersetzten nicht mit dem Stand von vorher', () => {
  const { entry, save, register, chats } = setup()
  chats.set(id, { entry: entryOf() } as unknown as NativeConversation)
  expect(register.write(entry, () => entry)).toEqual({ value: true })
  expect(save).not.toHaveBeenCalled()
})

it('sichert nach dem Ende der App nichts und sagt es', () => {
  const { entry, save, isClosed, register } = setup()
  isClosed.mockReturnValue(true)
  expect(register.write(entry, () => entry)).toEqual({ reason: 'storage' })
  expect(save).not.toHaveBeenCalled()
})
