import { expect, it, vi } from 'vitest'
import { createSessionRegister } from '@src/main/sessions'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/projekt')
const input = { place: { environment: root, cwd: root }, provider: 'claude', kind: 'native', holder: 'core' } as const
const turn = { ...input, origin: { automatic: true, singleTurn: 'review' } } as const

function setup() {
  const { appData } = memoryAppData()
  const file = storedFile(appData, APP_FILES.sessionRegister)
  const open = () => createSessionRegister(file, { error: vi.fn() }, () => 1_000)
  return { open, update: vi.spyOn(file, 'update'), book: open() }
}

it('schließt beim Neustart nur abgebrochene Einzelturns und behält bestätigte Enden', () => {
  const { book, open, update } = setup()
  const running = book.start(turn).id
  const unclear = book.start(turn).id
  const finished = book.start(turn).id
  const chat = book.start(input).id
  for (const id of [running, chat]) book.change(id, { lifecycle: 'live', activity: 'running' })
  book.change(unclear, { lifecycle: 'unclear' })
  book.finish(finished, 'exited')
  book.shutdown()

  const next = open()
  for (const id of [running, unclear])
    expect(next.get(id)).toMatchObject({ lifecycle: 'ended', activity: 'free', reason: 'connection-lost' })
  expect(next.get(finished)?.reason).toBe('exited')
  expect(next.get(chat)?.lifecycle).toBe('unclear')
  next.shutdown()
  update.mockClear()
  const again = open()
  expect(again.get(running)?.reason).toBe('connection-lost')
  again.shutdown()
  expect(update).not.toHaveBeenCalled()
})

it('begrenzt auch 600 offene Einzelturns nach Neustart dauerhaft auf die letzten 100', () => {
  const { book, open, update } = setup()
  const ids = Array.from({ length: 600 }, () => book.start(turn).id)
  book.shutdown()
  const next = open()
  expect(next.snapshot().records.map((row) => row.id)).toEqual(ids.slice(-100))
  next.shutdown()
  update.mockClear()
  const again = open()
  expect(again.snapshot().records).toEqual(next.snapshot().records)
  again.shutdown()
  expect(update).not.toHaveBeenCalled()
})

it('lässt allen 500 Gesprächen Platz und bestimmt die Altersgrenze allein aus ihnen', () => {
  const { book, open } = setup()
  const conversations = Array.from({ length: 499 }, () => book.start(input).id)
  for (const id of conversations) book.finish(id, 'closed')
  for (let i = 0; i < 150; i++) book.finish(book.start(turn).id, 'exited')
  book.shutdown()
  const id = sid('aelteres-gespraech')
  book.project(root, { id, cwd: root, lastActivity: 1, archived: false, status: 'ended' })
  book.shutdown()
  for (const current of [book, open()]) {
    const { records } = current.snapshot()
    expect(records.filter((row) => row.origin.singleTurn)).toHaveLength(100)
    expect(records.filter((row) => !row.origin.singleTurn)).toHaveLength(500)
    expect(current.get(id)?.lifecycle).toBe('ended')
  }
})

it('überschreibt beim Aufräumen kein inzwischen bestätigtes Ende eines anderen Kerns', () => {
  const { book, open } = setup()
  const { id } = book.start(turn)
  book.shutdown()
  const next = open()
  book.finish(id, 'exited')
  book.shutdown()
  next.shutdown()
  expect(open().get(id)?.reason).toBe('exited')
})
