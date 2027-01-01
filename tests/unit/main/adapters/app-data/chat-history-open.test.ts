/** Öffnet den geltenden Chatbestand auch nach vorübergehenden Dateifehlern und vor dem ersten Sichern. */
import { expect, it, vi } from 'vitest'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { STAND, writeStand } from '@src/main/adapters/app-data/chat-stand'
import { chatName, endName, idOf } from '@src/main/adapters/app-data/chat-text'
import { APP_FILES } from '@src/main/ports/app-data'
import type { ChatFiles } from '@src/main/ports/chat-files'
import type { RestOfChats } from '@src/main/ports/native-history'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryChatFiles } from '@tests/fakes/native-history'
import { memoryDisk } from './chat-disk.testutil'
import { chat, older } from './native-history.testutil'

const STORAGE = { reason: 'storage' } as const

it('setzt nach vorübergehenden Lesefehlern das vorhandene Ende beim Sichern korrekt fort', () => {
  const data = nativeAppData()
  const { port, files } = memoryDisk()
  const before = chat(0, 1)
  const history = chatHistory(data, port)
  expect(history.save(before)).toEqual({ value: true })
  expect(history.save({ ...before, title: 'Alt' })).toEqual({ value: true })
  expect(files.get(endName(chatName(idOf(before)), 1))).toContain('"n":2')

  // Der erste Blick auf die Namen gelingt. Nach dem Stempelfehler scheitert das erneute Lesen einmal.
  const names = vi.fn(port.names).mockImplementationOnce(port.names).mockReturnValueOnce(STORAGE)
  const stamp = vi.fn(port.old.stamp).mockReturnValueOnce(STORAGE)
  const restarted = chatHistory(data, { ...port, names, old: { ...port.old, stamp } })
  const next = { ...before, title: 'Neu' }

  expect(restarted.save(next)).toEqual(STORAGE)
  expect(restarted.save(next)).toEqual({ value: true })
  expect(chatHistory(data, port).load()).toEqual({ value: [next] })
})

it('räumt einen alten Löschvermerk beim ersten Sichern auf und sperrt die Kennung bis dahin', async () => {
  const data = nativeAppData()
  const { port } = memoryDisk()
  const again = chat(0, 1, 'neu')
  const id = again.conversation.snapshot.sessionId
  expect(writeStand(port, { old: '', seen: {}, gone: [id], leaving: [] })).toEqual({ value: true })

  const history = chatHistory(data, port)
  const clearRest = vi.fn<RestOfChats>(async () => [])
  history.clearRest(clearRest)
  const early = history.save(again)
  const fate = history.fateOf(id)
  await new Promise<void>((resolve) => setImmediate(resolve))

  expect(early).toEqual(STORAGE)
  expect(fate).toBe('deleted')
  const removed = new Map([[id, undefined]])
  expect(clearRest.mock.calls).toEqual([
    [removed, 'first'],
    [removed, 'last']
  ])
})

it('liefert den gemeinsamen Startbeleg schon bei gescheitertem Umzug und schreibt ihn erst danach ab', () => {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const legacy = chat(0, 1)
  const turn = legacy.conversation.history[0]!
  turn.submittedAt = 100
  const receipt = {
    commandId: turn.commandId,
    submittedAt: turn.submittedAt,
    digest: 'a'.repeat(64)
  }
  const id = idOf(legacy)
  const receiptName = `${chatName(id)}.receipts.json`
  older(data, [legacy])
  expect(
    data.update(APP_FILES.nativeCommandReceipts, () => ({
      format: 1,
      sessions: { [id]: [receipt] }
    })).ok
  ).toBe(true)

  // Der Chat ist schon kopiert. Der abschließende Stand lässt sich noch nicht sichern.
  const write = vi.fn<ChatFiles['write']>((name, text) =>
    name === STAND && !text.includes('"moving":true') ? STORAGE : files.write(name, text)
  )
  const history = chatHistory(data, { ...files, write })
  const expected = { value: [{ ...legacy, commandReceipts: [receipt] }] }

  expect(history.load()).toEqual(expected)
  expect(history.notices()).toContainEqual({ reason: 'not-moved' })
  expect(write.mock.calls.map(([name]) => name)).not.toContain(receiptName)
  expect(chatHistory(data, files).load()).toEqual(expected)
  const copied = files.read(receiptName)
  if ('reason' in copied || copied.value === undefined) throw Error(receiptName)
  expect(JSON.parse(copied.value)).toEqual({ format: 1, rows: [receipt] })
})
