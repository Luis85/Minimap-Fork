/** Kommt ein Auftrag vom Handy nach einem Neustart noch einmal und sein Beleg fehlt, geht er nie von selbst neu hinaus (remote-control/568). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { idOf } from '@src/main/adapters/app-data/chat-text'
import { APP_FILES } from '@src/main/ports/app-data'
import { memoryChatFiles, memoryHistory } from '@tests/fakes/native-history'
import { older } from '../adapters/app-data/native-history.testutil'
import { sentOnce, started, type Sent } from './waiting-restart.testutil'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

function locked({ data, receipts }: Sent) {
  const read = data.read
  const spy = vi
    .spyOn(data, 'read')
    .mockImplementation((file) => (file.endsWith(receipts) ? { ok: false, reason: 'io' } : read(file)))
  return () => spy.mockRestore()
}
function newer({ data, receipts }: Sent) {
  const files = memoryChatFiles(data)
  const before = files.read(receipts)
  if ('reason' in before || !before.value) throw Error(receipts)
  const text = before.value
  files.write(receipts, '{"format":2,"rows":[]}')
  return () => void files.write(receipts, text)
}
function oldBroken({ data, receipts }: Sent) {
  memoryChatFiles(data).remove(receipts)
  data.update(APP_FILES.nativeCommandReceipts, () => ({ format: 1, sessions: 'kaputt' }))
  return () => void data.update(APP_FILES.nativeCommandReceipts, () => ({ format: 1, sessions: {} }))
}

/** Nach teilweisem Zurückspielen des Ordners oder nach dem Löschen von Hand. */
function gone({ data, receipts }: Sent) {
  memoryChatFiles(data).remove(receipts)
  return () => undefined
}
function withoutRow({ data, receipts }: Sent) {
  memoryChatFiles(data).write(receipts, '{"format":1,"rows":[]}')
  return () => undefined
}
/** Eine Fassung vor den Belegen kannte nur den gemeinsamen Bestand und schrieb nichts daneben. */
function fromOldVersion({ data, sessionId, receipts }: Sent) {
  const read = memoryHistory(data).load()
  if ('reason' in read) throw Error(read.reason)
  const { commandReceipts: _none, ...entry } = read.value.find((one) => idOf(one) === sessionId)!
  const files = memoryChatFiles(data)
  const names = files.names()
  if ('reason' in names) throw Error(names.reason)
  for (const name of names.value) files.remove(name)
  older(data, [entry])
  expect(files.read(receipts)).toEqual({ value: undefined })
  return () => undefined
}

it.each([
  ['gesperrt', locked],
  ['nicht mehr da', gone],
  ['heil, aber ohne diesen Auftrag', withoutRow],
  ['unbekannt, Auftrag aus einer alten Fassung', fromOldVersion],
  ['aus einer neueren Fassung', newer],
  ['beschädigt im alten gemeinsamen Bestand', oldBroken]
])(
  'wartet auf den Nutzer, wenn der Beleg beim Start fehlt (Datei %s), auch wenn sie danach wieder heil ist',
  async (_how, damage) => {
    const sent = await sentOnce()
    const heal = damage(sent)
    const { sessions, start, send } = await started(sent.data)
    const waiting = send(sent.sessionId)
    await vi.advanceTimersByTimeAsync(1_000)
    heal()
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    // Der erste Start übergab ihn schon einmal; dabei bleibt es.
    expect(start).not.toHaveBeenCalled()
    expect(waiting()).toMatchObject({ unclear: true, messages: [{ id: 'eins' }] })
    sessions.dispose()
  }
)
