/** Eine abgerissene HTTPS-Verbindung verliert die Antwort, aber nicht die Vormerkung (agenten-zugriff/61). */
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { remoteRows, remoteView } from '@src/shared/remote'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { root, shared } from './computer'

it('liefert einen Auftrag nach Verbindungsabbruch und Wiederholungen genau einmal aus', async () => {
  const provider = fakeNativeProvider('wait')
  const { chat, shares, open, sessions } = await shared({ provider })
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const start = vi.spyOn(provider, 'start')
    const { sessionId, start: begin } = await open()
    await begin()
    const item = sessions.find(root, sessionId)
    if ('reason' in item) throw Error(item.reason)
    const { call, send } = await pairedDevice(chat, cleanups, { control: true, start: true })
    const { id } = v.parse(remoteRows, JSON.parse((await call('/sessions')).data))[0]!
    const { sequence } = v.parse(remoteView, JSON.parse((await call('/chat/' + id)).data))
    const command = { commandId: crypto.randomUUID(), id, sequence, prompt: 'Danach' }
    const changed = { ...command, prompt: 'Etwas anderes' }

    // Der laufende Turn hält die Reservierung. Vor der Antwort geht die Verbindung verloren.
    const submit = item.value.start
    const sent = send('/prompt', command)
    const lost = new Error('Verbindung getrennt')
    const disconnected = new Promise<Error>((resolve, reject) => {
      sent.once('error', resolve)
      sent.once('response', (response) => {
        response.resume()
        reject(new Error('Antwort vor Abbruch: ' + response.statusCode))
      })
    })
    const queued = vi.spyOn(item.value, 'start').mockImplementationOnce((...args) => {
      const result = submit(...args)
      sent.destroy(lost)
      return result
    })
    expect(await disconnected).toBe(lost)
    expect((await call('/prompt', command)).status).toBe(202)
    expect(await call('/prompt', changed)).toEqual({ status: 409, data: '{"reason":"changed"}' })
    expect(start).toHaveBeenCalledOnce()

    provider.report(sessionId, { kind: 'completed', runId: start.mock.calls[0]![0].runId })
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2))
    expect((await call('/prompt', command)).status).toBe(204)
    expect(await call('/prompt', changed)).toEqual({ status: 409, data: '{"reason":"changed"}' })
    expect(queued).toHaveBeenCalledOnce()
    expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Test', 'Danach'])
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})
