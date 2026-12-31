import { expect, it, vi } from 'vitest'
import { createSessionRegister } from '@src/main/sessions'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { asObject } from '@src/shared/util/as-object'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/projekt')
const input = { place: { environment: root, cwd: root }, provider: 'claude', kind: 'native', holder: 'core' } as const
const turn = { ...input, origin: { automatic: true, singleTurn: 'review' } } as const

function setup() {
  const { appData } = memoryAppData()
  const file = storedFile(appData, APP_FILES.sessionRegister)
  const open = () => createSessionRegister(file, { error: vi.fn() }, () => 1_000)
  return { open, file, update: vi.spyOn(file, 'update'), book: open() }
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

/** Eine beendete Session, wie sie nur eine Liste des Anbieters nennt. */
const listed = (id: string, lastActivity: number) =>
  ({ id: sid(id), cwd: root, lastActivity, archived: false, status: 'ended' }) as const

it('behält 600 eigene Chats und von 600 gefundenen die 500 jüngsten, auch nach einem Neustart', () => {
  const { book, open } = setup()
  const native = Array.from({ length: 300 }, (_, i) => book.start({ ...input, own: true, createdAt: i }).id)
  const terminal = Array.from({ length: 300 }, (_, i) => sid('eigen-' + i))
  for (const id of terminal) book.background(id, root, root)
  for (const id of [...native, ...terminal]) book.finish(id, 'closed')
  book.shutdown()
  for (let i = 0; i < 600; i++) book.project(absolutePath('/anderes'), { ...listed('fremd-' + i, 1_000 + i) })
  book.shutdown()
  for (const current of [book, open()]) {
    const { records } = current.snapshot()
    expect(records.filter((row) => row.own).map((row) => row.id)).toEqual([...native, ...terminal])
    const found = records.filter((row) => row.own === false).map((row) => row.id)
    expect(found.toSorted()).toEqual(Array.from({ length: 500 }, (_, i) => sid('fremd-' + (i + 100))).toSorted())
  }
})

it('behält alte Zeilen, bei denen niemand weiß, wer sie startete; gefundene verdrängen sie nicht', () => {
  const { book, open } = setup()
  const old = Array.from({ length: 520 }, (_, i) => {
    const id = sid('alt-' + i)
    book.start({ ...input, kind: 'terminal', holder: 'external', handle: id, createdAt: 1 })
    book.finish(id, 'exited')
    return id
  })
  for (let i = 0; i < 510; i++) book.project(root, listed('neu-' + i, 1_000 + i))
  book.shutdown()
  const next = open()
  expect(old.filter((id) => !next.get(id))).toEqual([])
  expect(next.get(old[0]!)).not.toHaveProperty('own')
  expect(next.snapshot().records).toHaveLength(520 + 500)
})

it('begrenzt beendete Shells wie bisher; was ohne Klick startete, bleibt, auch wenn die Liste es zuerst nannte', () => {
  const { book, open } = setup()
  const automatic = sid('ohne-klick')
  book.project(root, { ...listed('ohne-klick', 1), automatic: true })
  const shell = { ...input, kind: 'shell', provider: 'bash' } as const
  const shells = Array.from({ length: 501 }, () => book.start(shell).id)
  for (const id of shells) book.finish(id, 'exited')
  book.shutdown()
  const next = open()
  expect(next.get(automatic)?.own).toBe(false)
  expect(next.snapshot().records.filter((row) => row.kind === 'shell')).toHaveLength(500)
})

it('nimmt einen alten nativen Chat wieder auf, den eine frühere Fassung hinauswarf', () => {
  const { book } = setup()
  for (let i = 0; i < 500; i++) book.project(root, listed('fremd-' + i, 1_000 + i))
  book.shutdown()
  book.project(root, { ...listed('eigener', 1), kind: 'native' })
  book.project(root, listed('fremder', 1))
  expect(book.get(sid('eigener'))?.own).toBe(true)
  expect(book.get(sid('fremder'))).toBeUndefined()
})

it('liest, was eine ältere Fassung übrig ließ, die das Feld nur bewahrt', () => {
  const { book, open, file } = setup()
  const ids = Array.from({ length: 501 }, () => book.start({ ...input, own: true }).id)
  for (const id of ids) book.finish(id, 'closed')
  book.shutdown()
  // Die alte Regel: Die 500 jüngsten beendeten bleiben, gleich wem sie gehören.
  file.update((current) => {
    const value = asObject(current)
    const rows = asObject(value['byEnvironment'])[root]
    return { ...value, byEnvironment: { [root]: Array.isArray(rows) ? rows.slice(1) : [] } }
  })
  const next = open()
  expect(next.snapshot().records.map((row) => row.id)).toEqual(ids.slice(1))
  expect(next.snapshot().records.every((row) => row.own)).toBe(true)
})
