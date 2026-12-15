import { it, expect, vi } from 'vitest'
import { memoryAppData } from '@tests/fakes/app-data'
import { uid } from '@tests/fakes/inbox-snapshot'
import { reviewLinks } from '@src/main/agent-inbox/review-links'
const path = '.scratch/a/issues/01-test.md'
const question = { path, recipient: 'agent:tester', body: 'Bitte prüfen', requestId: uid(4) }
it('verknüpft erst beim ausdrücklichen Senden und nutzt nach Neustart dieselbe Inbox-ID', async () => {
  const { appData } = memoryAppData()
  const post = vi.fn(async () => ({ ok: true as const, id: uid(9) }))
  const links = () => reviewLinks(appData, uid(1))
  expect(links().read(path)).toBeUndefined()
  expect(post).not.toHaveBeenCalled()
  expect(await links().send(question, uid(2), post)).toEqual({ ok: true, id: uid(9) })
  expect(post).toHaveBeenCalledWith(
    expect.objectContaining({ idempotencyKey: uid(2), body: question.body, to: [question.recipient] })
  )
  expect(links().read(path)?.chatId).toBe(uid(9))
  expect(reviewLinks(appData, uid(3)).read(path)).toBeUndefined()
  expect(links().read('anderes Ticket')).toBeUndefined()
  await links().send({ ...question, requestId: uid(5) }, uid(2), post)
  expect(post).toHaveBeenLastCalledWith(expect.objectContaining({ threadId: uid(9), idempotencyKey: uid(5) }))
})
it('wiederholt nach Antwortverlust nur denselben Auftrag mit demselben Schlüssel', async () => {
  const { appData } = memoryAppData()
  const links = reviewLinks(appData, uid(1))
  const post = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue({ ok: true, id: uid(8) })
  expect(await links.send(question, uid(2), post)).toHaveProperty('reason')
  expect(links.read(path)?.chatId).toBeUndefined()
  expect(await links.send({ ...question, body: 'Änderung' }, uid(2), post)).toHaveProperty('reason')
  expect(await links.send(question, uid(2), post)).toEqual({ ok: true, id: uid(8) })
  expect(post).toHaveBeenCalledTimes(2)
  expect(post.mock.calls[0]).toEqual(post.mock.calls[1])
})
