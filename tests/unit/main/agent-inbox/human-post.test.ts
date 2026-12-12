import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { postFromInbox } from '@src/main/agent-inbox/human-post'
import { message, snapshot, uid } from './delivery-fixture'

const context = absolutePath('/worktree')
const root = absolutePath('/main')
const sender = 'agent:architekt'
const parent = message(7, { from: sender, to: ['human:owner'], kind: 'status', correlationId: uid(4) })
const threadId = parent.threadId
const key = uid(905)
const input = {
  to: [sender],
  body: 'Bitte prüfen',
  kind: 'question' as const,
  expectsResponse: true,
  references: [],
  idempotencyKey: key
}

function fixture() {
  const data = snapshot([parent])
  const thread = data.threads[0]!
  thread.schemaVersion = 2
  const writer = { create: vi.fn(), send: vi.fn().mockResolvedValue({ ok: true, id: uid(5) }) }
  const coordinator = {
    resolve: vi.fn().mockResolvedValue({ value: { root, context, id: 'inbox-1', checkout: null } }),
    publish: vi.fn().mockResolvedValue({ ok: true, threadId, messageId: uid(5) })
  }
  const live = vi.fn().mockReturnValue(true)
  const post = (
    patch: Partial<{ threadId: string; replyTo: string; mode: 'addressed'; idempotencyKey: string; to: string[] }>
  ) => postFromInbox({ context, writer, coordinator, snapshot: data, live }, { ...input, mode: 'addressed', ...patch })
  return { post, coordinator, writer, live, thread, data }
}
describe('Veröffentlichung aus dem Desktop', () => {
  it('bindet Autor und Wiederholungsschlüssel der ersten Nachricht an den gemeinsamen Stamm', async () => {
    const { post, coordinator, writer } = fixture()
    expect(await post({})).toEqual({ ok: true, id: threadId })
    expect(coordinator.publish).toHaveBeenCalledWith(
      context,
      expect.objectContaining({ actor: 'human:owner', inboxId: 'inbox-1', idempotencyKey: key }),
      expect.any(Function)
    )
    expect(writer.create).not.toHaveBeenCalled()
  })
  it('verknüpft eine explizite Antwort und verweigert ein fremdes Ziel', async () => {
    const { post, coordinator } = fixture()
    expect(await post({ threadId, replyTo: parent.id })).toEqual({ ok: true, id: uid(5) })
    expect(coordinator.publish).toHaveBeenCalledWith(
      context,
      expect.objectContaining({ threadId, replyTo: parent.id, correlationId: uid(4) }),
      expect.any(Function)
    )
    expect(await post({ threadId, replyTo: uid(9) })).toEqual({ reason: 'invalid-fields' })
    expect(coordinator.publish).toHaveBeenCalledTimes(1)
  })
  it('lässt Postfächer zu und stoppt bei Fensterwechsel ohne Rückfall auf V1', async () => {
    const { post, coordinator, writer, live, data } = fixture()
    data.profiles[0]!.provider = 'mailbox'
    data.profiles[0]!.activation = 'disabled'
    expect(await post({})).toEqual({ ok: true, id: threadId })
    live.mockReturnValue(false)
    expect(await post({})).toEqual({ reason: 'unavailable' })
    expect(coordinator.publish).toHaveBeenCalledTimes(1)
    expect(writer.create).not.toHaveBeenCalled()
  })
  it('erhält bestehende V1-Unterhaltungen und schützt das Archiv', async () => {
    const { post, coordinator, thread, writer } = fixture()
    delete thread.schemaVersion
    expect(await post({ threadId })).toEqual({ ok: true, id: uid(5) })
    thread.lifecycle = 'archived'
    expect(await post({ threadId })).toEqual({ reason: 'archived' })
    expect(coordinator.publish).not.toHaveBeenCalled()
    expect(writer.send).toHaveBeenCalledTimes(1)
  })
})
