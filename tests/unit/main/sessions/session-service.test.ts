import { expect, it, vi } from 'vitest'
import { memoryAppData } from '@tests/fakes/app-data'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { testSessionRegister } from '@tests/fakes/session-service'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/projekt')
const id = sid('lauf')
const input = {
  handle: id,
  kind: 'native',
  holder: 'core',
  place: { environment: root, cwd: root },
  provider: 'codex'
} as const
const entry = {
  handle: id,
  environment: root,
  cwd: root,
  kind: 'terminal',
  owner: 'window',
  provider: 'codex',
  terminalId: 'pty'
} as const
function setup() {
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const open = () => testSessionRegister(file, { error: vi.fn() })
  return { file, open, book: open() }
}
const sources = [
  ['user', 'closed'],
  ['provider', 'exited'],
  ['harness', 'failed'],
  ['process', 'stopped']
] as const
for (const [index, weaker] of sources.entries())
  for (const stronger of sources.slice(index + 1)) {
    it(`gewichtet ${stronger[0]} vor ${weaker[0]} in beiden Reihenfolgen`, () => {
      for (const pair of [
        [weaker, stronger],
        [stronger, weaker]
      ]) {
        const { book } = setup()
        const start = book.commands.begin(input)
        if (!('id' in start)) throw new Error(start.reason)
        for (const [source, reason] of pair) start.ended(source, reason)
        expect(book.read.get(id)?.reason).toBe(stronger[1])
      }
    })
  }
it('ignoriert verspätete Prozessmeldungen und eine frühere Abfrage', () => {
  const { book } = setup()
  const first = book.reports.terminal(entry)
  const listed = book.reports.listing()
  first.end('ended')
  first.live()
  expect(book.read.get(id)?.lifecycle).toBe('ended')
  const second = book.reports.terminal({ ...entry, terminalId: 'next' })
  second.live()
  first.end('ended')
  listed(root, { id, cwd: root, lastActivity: 1, archived: false, status: 'ended' })
  expect(book.read.get(id)).toMatchObject({ lifecycle: 'live', backend: { terminalId: 'next' } })
})
it('behält nach Neustart den letzten gesicherten Stand', () => {
  const { book, open } = setup()
  expect(book.commands.begin(input)).toHaveProperty('id')
  book.reports.stopping(id)?.()
  expect(open().read.get(id)?.lifecycle).toBe('unreconciled')
  expect(book.commands.commit()).toEqual({ ok: true })
  expect(open().read.get(id)?.lifecycle).toBe('ended')
})

it('lässt nur einen Start derselben Kennung über zwei Register zu', () => {
  const { book, open } = setup()
  const second = open()
  expect(book.commands.begin(input)).toHaveProperty('id')
  expect(second.commands.begin(input)).toEqual({ reason: 'busy' })
  expect(second.read.get(id)).toBeUndefined()
  expect(open().read.get(id)?.lifecycle).toBe('unreconciled')
})
it('liest nach einem vorübergehenden Lesefehler zuerst die bisherigen Sperren ein', () => {
  const { book, file, open } = setup()
  book.commands.begin(input)
  vi.spyOn(file, 'read').mockReturnValueOnce({ ok: false, reason: 'io' })
  const next = open()
  expect(next.commands.begin({ ...input, handle: sid('neu') })).toHaveProperty('id')
  expect(next.read.get(id)?.lifecycle).toBe('unreconciled')
  expect(next.ownership.reserve(id, 'a')).toBeUndefined()
})
it('verwirft alte Beobachter auch nach dem Löschen', () => {
  const { book } = setup()
  const watch = book.reports.watchNative(id)
  watch.record(input, 'running', false, false)
  const current = book.reports.watchNative(id)
  current.record(input, 'free', false, true)
  watch.record(input, 'ended', false, false)
  expect(book.read.get(id)?.activity).toBe('free')
  book.commands.remove(id)
  current.record(input, 'running', false, false)
  expect(book.read.get(id)).toBeUndefined()
})
it('nimmt nur die Abfrage des aktuellen Starts an', () => {
  const { book } = setup()
  book.reports.background(id, root, root)
  const accept = book.reports.polling()
  book.reports.background(id, root, root)
  expect(accept(id)).toBe(false)
  expect(book.reports.polling()(id)).toBe(true)
})

it('aktualisiert den Titel nach dem Ende ohne einen Neustart vorzutäuschen', () => {
  const { book } = setup()
  book.reports.background(id, root, root)
  book.reports.stopping(id)?.()
  book.reports.listing()(root, { id, cwd: root, lastActivity: 1, archived: false, status: 'running', title: 'Aktuell' })
  expect(book.read.get(id)).toMatchObject({ title: 'Aktuell', lifecycle: 'ended', reason: 'stopped' })
})
