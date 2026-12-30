import { expect, it, vi } from 'vitest'
import { native } from '@src/shared/contract/native'
import { setup } from './native-harness'

it('merkt sich, bis wohin ein Fenster einen Chat gesehen hat, nur im eigenen Projekt (remote-control/294)', async () => {
  const { a, other, sources, open, call, send } = setup('complete')
  const draft = await open()
  await call(native.start, draft, a)
  const mark = vi.spyOn(sources.reads, 'mark')
  const seen = { sessionId: draft.sessionId, sequence: 3 }

  send(native.seen, seen, other)
  expect(mark).not.toHaveBeenCalled()
  send(native.seen, seen, a)
  expect(mark).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      conversation: expect.objectContaining({ snapshot: expect.objectContaining({ sessionId: draft.sessionId }) })
    }),
    3
  )
})
