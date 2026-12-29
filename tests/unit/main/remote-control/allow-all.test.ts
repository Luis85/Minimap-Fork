/**
 * „Alles erlauben“ vom Handy (Ergänzung zu E329, Entscheidung des Nutzers vom 27.12.2026, für den Server vom
 * 29.12.2026): in der App und am Server, mit beiden Rechten des Geräts. Ein Folgeauftrag schreibt weiter, statt nur noch zu
 * lesen.
 */
import { expect, it, vi } from 'vitest'
import { localOwner } from '@src/main/ports/connection'
import type { RemoteStart } from '@src/shared/remote'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

/** Ein Chat, den das Handy mit „Alles erlauben“ begann und dessen erster Auftrag fertig ist. */
async function allowed(windowless = false) {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const answer = vi.spyOn(provider, 'answer').mockResolvedValue({ value: true })
  const parts = await shared({ provider })
  // Am Server ist das Projekt offen, hat aber kein Fenster.
  if (windowless) {
    parts.windows.splice(0)
    parts.sources.openEnvironments = () => [root]
    parts.sources.ownerOf = () => localOwner(() => true)
  }
  const { chat, sessions } = parts
  const order: RemoteStart = {
    ...{ request: crypto.randomUUID(), project: (await chat.starts.projects())[0]!.id, provider: 'fake', model: 'm' },
    ...{ effort: null, profile: 'allow-all', folder: 'main', prompt: 'Baue den Export' }
  }
  const started = await chat.starts.start(order, () => true)
  if ('reason' in started) throw Error(started.reason)
  const { id } = started.row
  const { sessionId } = start.mock.calls[0]![0]
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  const report = (fields: object) => {
    const state = item.snapshot
    if (state.phase !== 'active') throw Error('kein Lauf')
    provider.report(sessionId, { runId: state.runId, ...fields })
  }
  report({ kind: 'completed' })
  /** Der nächste Auftrag vom Handy, der nach einem Befehl fragt. */
  async function goOn() {
    expect(await chat.send(id, 'Weiter', (await chat.read(id))!.sequence)).toEqual({ value: true })
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2))
    report({ kind: 'requested', request: { requestId: 'q', actionId: 'q', kind: 'command', subject: 'npm test' } })
  }
  return { ...parts, id, item, start, answer, goOn }
}

it.each([
  ['App', false],
  ['Server', true]
])('%s: Der Folgeauftrag schreibt weiter, und Minimap erlaubt seinen Befehl selbst', async (_place, windowless) => {
  const { start, answer, goOn } = await allowed(windowless)
  expect(start.mock.calls[0]![0].config.profile).toBe('approval')
  await goOn()
  expect(start.mock.calls[1]![0].config).toEqual(start.mock.calls[0]![0].config)
  await vi.waitFor(() => expect(answer).toHaveBeenCalledOnce())
  expect(answer.mock.calls[0]![0]).toMatchObject({ requestId: 'q', decision: 'approve' })
})

it.each([
  ['App', false],
  ['Server', true]
])('%s: einschalten braucht beide Rechte, wieder fragen lassen nur das für Freigaben', async (_place, windowless) => {
  const { chat, id, stock, item } = await allowed(windowless)
  const { id: device } = stock.devices.list()[0]!
  const set = (on: boolean) => chat.act({ id, sequence: 0, decision: 'allow-all', on }, () => true)
  await stock.devices.setRights(device, { control: true, start: false })
  expect((await chat.read(id))?.allowsAll).toBe(true)
  expect(await set(false)).toEqual({ value: true })
  // Ohne das Recht zu starten bietet das Handy den Schalter nicht mehr an.
  expect((await chat.read(id))?.allowsAll).toBeUndefined()
  expect(await set(true)).toEqual({ reason: 'gone' })
  await stock.devices.setRights(device, { control: false, start: true })
  expect(await set(true)).toEqual({ reason: 'gone' })
  expect(item.entry.allowsAll).toBeUndefined()
  await stock.devices.setRights(device, { control: true, start: true })
  expect(await set(true)).toEqual({ value: true })
})
