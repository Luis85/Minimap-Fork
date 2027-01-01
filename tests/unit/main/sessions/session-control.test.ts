/** Der Dienst wertet einen Prozessbeleg vor einer Rückfrage aus, unabhängig vom Einstieg. */
import { expect, it, vi } from 'vitest'
import { testSessionRegister, confirmedSession } from '@tests/fakes/session-service'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'

function setup(kind: 'native' | 'terminal', previous = false) {
  const root = absolutePath('/projekt')
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const turnProcess = {
    pid: 12,
    startedAt: 150,
    exited: vi.fn(() => false),
    startOf: vi.fn((_pid: number): string | undefined => 'eins')
  }
  const update = vi.fn(file.update)
  const stopTerminal = vi.fn(async (_pid: number, _stamp: string, _force: boolean) => true)
  const open = () =>
    testSessionRegister(
      { ...file, update, turnProcess: { ...turnProcess, ...(previous && { stopTerminal }) } },
      { error: vi.fn() }
    )
  const book = open()
  const { id } = book.start({
    kind,
    provider: 'codex',
    place: { cwd: root, environment: root },
    own: true,
    ...(previous && { terminalId: 'pty-1' }),
    holder: 'core'
  })
  if (kind === 'terminal') book.process(id, 51)
  book.change(id, { lifecycle: 'unclear' })
  book.shutdown()
  turnProcess.pid = 20
  const next = open()
  const consent = confirmedSession()
  return { book: next, id, turnProcess, consent, update, stopTerminal }
}
it('übernimmt nur eine nachweislich wieder verbundene native Session', () => {
  const { book, id } = setup('native')
  book.reports.recovered(id)
  expect(book.read.get(id)?.lifecycle).toBe('live')
  book.shutdown()
  const other = setup('terminal')
  other.book.reports.recovered(other.id)
  expect(other.book.read.get(other.id)?.lifecycle).toBe('unclear')
  other.book.shutdown()
})
for (const kind of ['native', 'terminal'] as const) {
  it.each(['weg', 'neu'])('prüft vor der Freigabe den alten Prozess (' + kind + ', %s)', (change) => {
    const { book, id, turnProcess, consent } = setup(kind)
    expect(book.commands.settle(id, consent)).toBe('running')
    expect(book.ownership.reserve(id, 'workflow')).toBeUndefined()
    if (change === 'weg') turnProcess.exited.mockReturnValue(true)
    else turnProcess.startOf.mockReturnValue('zwei')
    expect(book.commands.settle(id)).toBe('clear')
    expect(book.read.get(id)?.lifecycle).toBe('ended')
    expect(book.ownership.reserve(id, 'workflow')).toBeDefined()
  })
  it('ohne Beleg zählt nur die aktuelle Antwort des Fensters (' + kind + ')', async () => {
    const { book, id, turnProcess, consent } = setup(kind)
    turnProcess.startOf.mockReturnValue(undefined)
    expect(book.commands.settle(id)).toBe('unclear')
    const pending = book.commands.settle(id, consent)
    book.change(id, { title: 'neu' })
    expect(await pending).toBe('busy')
    consent.window.close()
    expect(book.commands.settle(id, consent)).toBe('unclear')
    expect(await book.commands.settle(id, confirmedSession())).toBe('clear')
    expect(book.read.get(id)?.reason).toBe('closed')
  })
}

it('behält nach einem Speicherfehler den Beleg und sperrt die nächste Übernahme', async () => {
  const { book, id, turnProcess, update } = setup('native')
  turnProcess.startOf.mockReturnValue(undefined)
  update.mockReturnValueOnce({ ok: false, reason: 'io' })
  expect(await book.commands.settle(id, confirmedSession())).toBe('storage')
  expect(book.commands.settle(id)).toBe('unclear')
  expect(book.ownership.reserve(id, 'workflow')).toBeUndefined()
  turnProcess.startOf.mockReturnValue('eins')
  expect(book.commands.settle(id)).toBe('running')
})

it.each([true, false])('fordert für jede Stufe eine Antwort zum alten Terminal an (hart %s)', async (force) => {
  vi.useFakeTimers()
  try {
    const { book, id, consent, stopTerminal, turnProcess } = setup('terminal', true)
    const confirm = vi.fn(async (action: string) => action === 'stop' || force)
    const result = book.commands.settle(id, { ...consent, confirm })
    await vi.advanceTimersByTimeAsync(3100)
    expect(confirm.mock.calls).toEqual([['stop'], ['force']])
    expect(stopTerminal.mock.calls).toEqual(
      force
        ? [
            [51, 'eins', false],
            [51, 'eins', true]
          ]
        : [[51, 'eins', false]]
    )
    expect(book.ownership.reserve(id, 'workflow')).toBeUndefined()
    if (force) turnProcess.exited.mockReturnValue(true)
    await vi.advanceTimersByTimeAsync(300)
    expect(await result).toBe(force ? 'clear' : 'running')
  } finally {
    vi.useRealTimers()
  }
})

it('erkennt eine erneut verbundene native Session nur ohne aktiven Schreiber an', () => {
  const { book, id } = setup('native')
  book.reports.recovered(id)
  expect(book.get(id)?.lifecycle).toBe('live')
  book.reports.recovered(id)
  expect(book.get(id)?.lifecycle).toBe('live')
})
