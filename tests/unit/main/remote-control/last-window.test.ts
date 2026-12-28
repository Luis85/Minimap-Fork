/** Die Freigabe und das Gerät überleben das letzte Fenster (agenten-zugriff/53, E203). */
import { expect, it, vi } from 'vitest'
import { said } from '@tests/fakes/session-history'
import { directDevice } from '../adapters/remote-control/paired-device'
import { computer, inTerminal, root, shareable } from './computer'

it('liest nach dem Schließen des letzten Fensters weiter und verweigert am Tor den nächsten Auftrag', async () => {
  const { chat, windows, provider, deviceGate, shares, server } = await computer()
  const [row] = await chat.list()
  if (!row) throw new Error('Chat fehlt')
  expect(await chat.read(row.id)).toMatchObject({ writable: true })
  const start = vi.spyOn(provider, 'start')
  windows.length = 0
  expect(chat.current()).toBe(true)
  expect(server.dispose).not.toHaveBeenCalled()
  expect(await chat.read(row.id)).toMatchObject({
    closed: true,
    writable: false,
    history: { entries: [{ role: 'user', text: 'Test' }, { role: 'assistant' }] }
  })
  expect(await chat.list()).toMatchObject([{ id: row.id, closed: true }])
  expect(await chat.earlier(row.id, 1)).toEqual({
    from: 0,
    entries: [{ kind: 'message', role: 'user', text: 'Test', at: expect.any(Number) }]
  })
  const connection = deviceGate.mock.results[0]
  if (connection?.type !== 'return') throw new Error('Gerätezugang fehlt')
  const timeline = await connection.value.subscribe('sessions.timeline', { session: row.id })
  if ('reason' in timeline) throw new Error(timeline.reason)
  const stream = timeline[Symbol.asyncIterator]()
  expect((await stream.next()).value).toMatchObject({ snapshot: { closed: true, writable: false } })
  await stream.return?.()
  expect(await connection.value.call('sessions.send', { session: row.id, prompt: 'Weiter' })).toEqual({
    reason: 'no-window'
  })
  expect(start).not.toHaveBeenCalled()
  shares.dispose()
  expect(chat.current()).toBe(false)
})

it('liest einen externen Verlauf auch beim ersten Abruf ohne Fenster', async () => {
  const { windows, sources, shares, host, stock, deviceGate } = shareable()
  windows.length = 0
  const session = inTerminal('beispiel', { location: 'terminal', cwd: root })
  sources.list.runningElsewhere = async () => [{ project: root, session }]
  sources.list.sessionHistory = async (_id, authorize) =>
    authorize && (await authorize()) ? { value: said('Frage', 'Antwort') } : { reason: 'denied' }
  const stop = vi.fn()
  sources.list.keepWatching = () => ({ dispose: stop })
  await stock.devices.start()
  await shares.change({ enabled: true })
  const chat = await directDevice(host.mock.calls[0]![0], stock)
  const connection = deviceGate.mock.results[0]
  if (connection?.type !== 'return') throw new Error('Gerätezugang fehlt')
  const watching = await connection.value.subscribe('sessions.watch', {})
  if ('reason' in watching) throw new Error(watching.reason)
  const stream = watching[Symbol.asyncIterator]()
  expect((await stream.next()).value).toMatchObject({ snapshot: [{ kind: 'terminal', closed: true }] })
  await stream.return?.()
  const row = (await chat.list()).find((item) => item.kind === 'terminal')
  if (!row) throw new Error('Terminal fehlt')
  expect(row.closed).toBe(true)
  expect(await chat.read(row.id)).toMatchObject({
    closed: true,
    writable: false,
    history: { entries: said('Frage', 'Antwort') }
  })
  expect(stop).not.toHaveBeenCalled()
  shares.dispose()
  expect(stop).toHaveBeenCalledOnce()
})
