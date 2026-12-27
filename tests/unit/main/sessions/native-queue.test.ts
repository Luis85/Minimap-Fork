import { expect, it, vi } from 'vitest'
import { startNative } from '@src/main/sessions'
import { setup } from './native-session-setup'

it('liefert zwei vorgemerkte Fensteraufträge erst nach dem vorigen Lauf mit neuem Zaun', async () => {
  const { item, draft, start, sessionId, ownership } = await setup()
  const send = (commandId: string) =>
    startNative(item, { ...draft, commandId, prompt: commandId }, { current: () => true })
  const check = vi.spyOn(ownership, 'accepts')
  expect(await send('a')).toHaveProperty('value')
  const old = check.mock.calls.at(-1)![1]
  const second = send('b')
  const third = send('c')
  expect(start).toHaveBeenCalledOnce()
  for (const queued of [second, third]) {
    const state = item.snapshot
    if (state.phase !== 'active') throw Error('Lauf fehlt')
    await item.interrupt({ sessionId, runId: state.runId })
    expect(await queued).toHaveProperty('value')
    expect(ownership.accepts(sessionId, old)).toBe(false)
  }
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['a', 'b', 'c'])
})

it('lässt nach dem Entzug des Zauns keinen vorbereiteten Auftrag zum Anbieter durch', async () => {
  const { item, draft, start, ownership } = await setup()
  vi.spyOn(ownership, 'accepts').mockReturnValueOnce(true).mockReturnValueOnce(false)
  expect(await startNative(item, draft, { current: () => true })).toEqual({ reason: 'session-busy' })
  expect(start).not.toHaveBeenCalled()
})

it('verweigert fremde Aufträge, erlaubt dem Fenster aber die Unterbrechung und den nächsten Lauf', async () => {
  const { item, draft, send, sessionId } = await setup()
  const runId = await send()
  const next = () => startNative(item, { ...draft, commandId: 'two' }, { current: () => true })
  expect(await next()).toEqual({ reason: 'session-busy' })
  expect(await item.interrupt({ sessionId, runId }, 'interactive')).toEqual({ value: true })
  expect(await next()).toHaveProperty('value')
})

it('übergibt beim synchron bestätigten Abbruch den Zaun vor dem wartenden Auftrag des Agenten', async () => {
  const { item, draft, sessionId, start, ownership } = await setup()
  const agent = (commandId: string) =>
    item.start({ ...draft, commandId, prompt: commandId }, undefined, false, undefined, undefined, undefined, 'agent')
  const accepts = vi.spyOn(ownership, 'accepts')
  expect(await agent('erster')).toHaveProperty('value')
  const fence = accepts.mock.calls.at(-1)![1]
  const waiting = agent('vorgemerkt')
  const state = item.snapshot
  if (state.phase !== 'active') throw Error('Lauf fehlt')
  expect(await item.interrupt({ sessionId, runId: state.runId }, 'interactive')).toEqual({ value: true })
  expect(await waiting).toEqual({ reason: 'session-busy' })
  expect(ownership.accepts(sessionId, fence)).toBe(false)
  expect(
    await startNative(item, { ...draft, commandId: 'neu', prompt: 'Fenster' }, { current: () => true })
  ).toHaveProperty('value')
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['erster', 'Fenster'])
})
