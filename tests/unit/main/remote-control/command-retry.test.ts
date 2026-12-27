/** Eine abgerissene HTTPS-Verbindung verliert die Antwort, aber nicht die Vormerkung (agenten-zugriff/61). */
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { remoteRows, remoteView } from '@src/shared/remote'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { shared } from './computer'

it('liefert einen Auftrag nach Verbindungsabbruch und Wiederholungen genau einmal aus', async () => {
  const provider = fakeNativeProvider('wait')
  const { chat, shares, open } = await shared({ provider })
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const start = vi.spyOn(provider, 'start')
    const { sessionId, start: begin } = await open()
    await begin()
    const { call, send } = await pairedDevice(chat, cleanups, { control: true, start: true })
    const { id } = v.parse(remoteRows, JSON.parse((await call('/sessions')).data))[0]!
    const { sequence } = v.parse(remoteView, JSON.parse((await call('/chat/' + id)).data))
    const command = { request: crypto.randomUUID(), id, sequence, prompt: 'Danach' }

    // Der laufende Auftrag hält den Chat. Ehe die Antwort ankommt, geht die Verbindung verloren.
    const sent = send('/prompt', command)
    sent.on('error', () => {})
    await vi.waitFor(async () => expect((await chat.read(id))?.waiting?.messages).toHaveLength(1))
    sent.destroy()
    // Dieselbe Kennung noch einmal legt nichts Zweites an, auch nicht mit anderem Text.
    expect((await call('/prompt', command)).status).toBe(204)
    expect((await call('/prompt', { ...command, prompt: 'Etwas anderes' })).status).toBe(204)
    expect(start).toHaveBeenCalledOnce()

    provider.report(sessionId, { kind: 'completed', runId: start.mock.calls[0]![0].runId })
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2))
    expect((await call('/prompt', command)).status).toBe(204)
    expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Test', 'Danach'])
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})

it('stellt eine wartende Nachricht nach Aus- und Einschalten der Freigabe nicht mehr zu (E336)', async () => {
  const provider = fakeNativeProvider('wait')
  const { chat, shares, host, open } = await shared({ provider })
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const start = vi.spyOn(provider, 'start')
    const { sessionId, start: begin } = await open()
    await begin()
    const { call, restart } = await pairedDevice(chat, cleanups, { control: true, start: true })
    const { id } = v.parse(remoteRows, JSON.parse((await call('/sessions')).data))[0]!
    const read = async () => v.parse(remoteView, JSON.parse((await call('/chat/' + id)).data))
    const { sequence } = await read()
    const command = { request: crypto.randomUUID(), id, sequence, prompt: 'Danach' }
    expect((await call('/prompt', command)).status).toBe(204)
    expect((await read()).waiting?.messages).toHaveLength(1)
    expect(await shares.change({ enabled: false })).toMatchObject({ reason: 'off' })
    expect(await shares.change({ enabled: true })).toMatchObject({ remembered: true })
    // Dasselbe Gerät liest weiter, ohne sich neu zu koppeln.
    await restart(host.mock.calls[1]![0])
    expect((await read()).waiting).toBeUndefined()
    // Sie verfiel, und das Handy sagt es (157).
    expect((await read()).lapsed).toMatchObject([{ id: command.request, text: 'Danach', why: 'off' }])
    provider.report(sessionId, { kind: 'completed', runId: start.mock.calls[0]![0].runId })
    await vi.waitFor(async () => expect((await read()).status).toBe('needs-you'))
    expect(start).toHaveBeenCalledOnce()
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})
