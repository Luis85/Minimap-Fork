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
  book.reports.stopped(id)
  expect(open().read.get(id)?.lifecycle).toBe('unreconciled')
  expect(book.commands.commit()).toEqual({ ok: true })
  expect(open().read.get(id)?.lifecycle).toBe('ended')
})
