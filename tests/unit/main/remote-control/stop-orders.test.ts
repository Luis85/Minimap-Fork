/** E336: Das Ausschalten beendet die Vormerkungen aller Geräte, aber keinen laufenden Auftrag. */
import { expect, it, vi } from 'vitest'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { directDevice } from '../adapters/remote-control/paired-device'
import { root, shared } from './computer'

it('verwirft beim Ausschalten beide Vormerkungen auch nach erneutem Einschalten vor dem Laufende', async () => {
  const provider = fakeNativeProvider('wait', 'fake', (input, finish) => {
    // Auch eine irrtümliche Zustellung gibt den Platz für die zweite frei.
    if (input.prompt !== 'Läuft') finish('Fertig')
  })
  const { chat, shares, open, sessions, host, stock } = await shared({ provider })
  try {
    const second = await directDevice(host.mock.calls[0]![0], stock)
    const start = vi.spyOn(provider, 'start')
    const { sessionId } = await open()
    const { id } = (await chat.list())[0]!
    expect(await chat.send(id, 'Läuft', (await chat.read(id))!.sequence)).toEqual({ value: true })
    const item = sessions.find(root, sessionId)
    if ('reason' in item) throw Error(item.reason)
    const { runId } = start.mock.calls[0]![0]
    const { sequence } = (await chat.read(id))!
    for (const [phone, text] of [[chat, 'Eins'] as const, [second, 'Zwei'] as const])
      expect(await phone.send(id, text, sequence)).toEqual({ value: true })
    expect((await chat.read(id))?.waiting?.messages).toHaveLength(2)

    expect(await shares.change({ enabled: false })).toMatchObject({ reason: 'off' })
    expect(chat.current()).toBe(false)
    expect(second.current()).toBe(false)
    expect(await shares.change({ enabled: true })).toMatchObject({ remembered: true })
    expect(item.value.snapshot).toMatchObject({ phase: 'active', runId })
    provider.report(sessionId, { kind: 'completed', runId })
    await new Promise((done) => setTimeout(done, 20))
    expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Läuft'])
    expect(item.value.snapshot).toMatchObject({ phase: 'free', lastRun: { runId } })
  } finally {
    shares.dispose()
  }
})
