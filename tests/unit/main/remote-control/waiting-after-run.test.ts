/** Wartende Nachrichten nach jedem Ende eines Laufs (remote-control/251): wann sie von selbst gehen und wann nicht. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { running, texts } from './waiting-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const question = { requestId: 'q', actionId: 'a' }
type Run = Awaited<ReturnType<typeof running>>
const ask = ({ report }: Run) =>
  report({ kind: 'requested', request: { ...question, kind: 'question', subject: 'Weiter?' } })

describe('geht nach dem Lauf von selbst ab, der Reihe nach', () => {
  it.each<[string, (run: Run) => void]>([
    ['abgeschlossen', ({ report }) => report({ kind: 'completed' })],
    ['unterbrochen', ({ report }) => report({ kind: 'interrupted' })],
    ['mit einem Fehler', ({ fail }) => fail()],
    ['mit einem Fehler, der den Chat beendet', ({ fail }) => fail({ reusable: false })],
    [
      'nach einer abgelehnten Freigabe',
      (run) => {
        ask(run)
        run.report({ kind: 'resolved', ...question, decision: 'deny' })
        run.report({ kind: 'completed' })
      }
    ],
    [
      'nach einer offen gebliebenen Freigabe',
      (run) => {
        ask(run)
        run.report({ kind: 'resolved', ...question, decision: 'unknown' })
        run.report({ kind: 'completed' })
      }
    ]
  ])('%s', async (_name, end) => {
    const run = await running()
    await run.send('Eins')
    await run.send('Zwei')
    end(run)
    await run.settle()
    expect(run.prompts().slice(1)).toEqual(['Eins'])
    expect(await run.read()).toMatchObject({ status: 'running', waiting: { messages: [{ text: 'Zwei' }] } })
    expect((await run.read()).waiting).not.toHaveProperty('paused')
    end(run)
    await run.settle()
    if (_name.startsWith('mit einem Fehler')) return
    expect(run.prompts().slice(1)).toEqual(['Eins', 'Zwei'])
  })
})

it('beantwortet nichts um: abgelehnt bleibt abgelehnt, und erst das Ende des Laufs schickt sie, mit denselben Rechten', async () => {
  const run = await running()
  const answer = vi.spyOn(run.provider, 'answer')
  await run.send('Eins')
  ask(run)
  run.report({ kind: 'resolved', ...question, decision: 'deny' })
  await run.settle()
  expect(run.prompts()).toHaveLength(1)
  expect((await run.read()).waiting).not.toHaveProperty('paused')
  expect(await run.row()).toMatchObject({ status: 'running', waits: 1 })
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.prompts()).toHaveLength(2)
  const [before, after] = run.start.mock.calls.map(([{ config }]) => config)
  expect(before).toMatchObject({ profile: 'read-only' })
  expect(after).toEqual(before)
  expect(answer).not.toHaveBeenCalled()
})

it('beginnt keine Kette scheiternder Läufe: Nach dem zweiten Fehler halten die übrigen an und nennen den Grund', async () => {
  const run = await running()
  for (const text of ['Eins', 'Zwei', 'Drei']) await run.send(text)
  run.fail()
  await run.settle()
  run.fail()
  await run.settle()
  await vi.advanceTimersByTimeAsync(3_600_000)
  expect(run.prompts().slice(1)).toEqual(['Eins'])
  expect(await run.read()).toMatchObject({ status: 'needs-you', waiting: { paused: true, why: 'failed' } })
  expect(texts(await run.read())).toEqual(['Zwei', 'Drei'])
  // Der Nutzer versucht es noch einmal; scheitert auch das, geht wieder nichts von selbst.
  expect(await run.act('go-on')).toEqual({ value: true })
  await run.settle()
  run.fail()
  await run.settle()
  expect(run.prompts().slice(1)).toEqual(['Eins', 'Zwei'])
  expect(await run.act('go-on')).toEqual({ value: true })
  await run.settle()
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.prompts().slice(1)).toEqual(['Eins', 'Zwei', 'Drei'])
})

it('hält auch an, was erst im zweiten scheiternden Lauf dazukam', async () => {
  const run = await running()
  await run.send('Eins')
  run.fail()
  await run.settle()
  await run.send('Zwei')
  run.fail()
  await run.settle()
  expect(run.prompts().slice(1)).toEqual(['Eins'])
  expect((await run.read()).waiting).toMatchObject({ why: 'failed' })
})

it.each(['completed', 'interrupted'])(
  'wartet einen Lauf ab, der dazwischenkam, und geht nach ihm (%s)',
  async (end) => {
    const run = await running()
    await run.send('Eins')
    run.report({ kind: end })
    const between = run.startHere('Weckung')
    expect(await between).toHaveProperty('value')
    await run.settle()
    expect(run.prompts().slice(1)).toEqual(['Weckung'])
    expect(await run.read()).toMatchObject({ status: 'running', waiting: { messages: [{ text: 'Eins' }] } })
    expect((await run.read()).waiting).not.toHaveProperty('paused')
    run.report({ kind: end })
    await run.settle()
    expect(run.prompts().slice(1)).toEqual(['Weckung', 'Eins'])
    expect((await run.read()).waiting).toBeUndefined()
  }
)

describe('wenn der Chat sie nicht annimmt', () => {
  it('hält sie an, solange das Projekt zu ist, und schickt sie danach von selbst, genau einmal', async () => {
    const run = await running()
    await run.send('Eins')
    const shut = run.windows.splice(0)
    run.report({ kind: 'completed' })
    await run.settle()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(run.prompts()).toHaveLength(1)
    run.windows.unshift(...shut)
    expect((await run.read()).waiting).toMatchObject({ paused: true, why: 'blocked' })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(run.prompts().slice(1)).toEqual(['Eins'])
    expect((await run.read()).waiting).toBeUndefined()
    await vi.advanceTimersByTimeAsync(3_600_000)
    expect(run.prompts()).toHaveLength(2)
  })

  it('versucht es nach einer Abmeldung in wachsenden Abständen, bis das Konto wieder da ist', async () => {
    const run = await running()
    await run.send('Eins')
    let signedOut = true
    run.start.mockImplementation(async (...input) => (signedOut ? { reason: 'signed-out' } : run.begin(...input)))
    run.report({ kind: 'completed' })
    await run.settle()
    expect((await run.read()).waiting).toMatchObject({ paused: true, why: 'blocked' })
    await vi.advanceTimersByTimeAsync(24 * 3_600_000)
    expect(run.prompts().length).toBeLessThan(110)
    signedOut = false
    await vi.advanceTimersByTimeAsync(16 * 60_000)
    expect(await run.read()).toMatchObject({ status: 'running' })
    expect((await run.read()).waiting).toBeUndefined()
  })

  it('bleibt liegen, wenn sie so nie angenommen wird', async () => {
    const run = await running()
    await run.send('Eins')
    run.start.mockResolvedValue({ reason: 'unsupported' })
    run.report({ kind: 'completed' })
    await run.settle()
    await vi.advanceTimersByTimeAsync(24 * 3_600_000)
    expect(run.prompts()).toHaveLength(2)
    expect((await run.read()).waiting).toMatchObject({ why: 'blocked' })
  })

  it.each(['go-on', 'withdraw'] as const)(
    'geht nicht doppelt, wenn im selben Moment jemand „%s“ tippt',
    async (tap) => {
      const run = await running()
      await run.send('Eins')
      const shut = run.windows.splice(0)
      run.report({ kind: 'completed' })
      await run.settle()
      run.windows.unshift(...shut)
      const { id } = (await run.read()).waiting!.messages[0]!
      const tapped = run.act(tap, id)
      await vi.advanceTimersByTimeAsync(60_000)
      expect(await tapped).toEqual({ value: true })
      expect(run.prompts().slice(1)).toEqual(tap === 'go-on' ? ['Eins'] : [])
    }
  )

  it('geht nach dem Ende der Freigabe nicht mehr ab', async () => {
    const run = await running()
    await run.send('Eins')
    const shut = run.windows.splice(0)
    run.report({ kind: 'completed' })
    await run.settle()
    await run.shares.change({ enabled: false })
    run.windows.unshift(...shut)
    await vi.advanceTimersByTimeAsync(3_600_000)
    expect(run.prompts()).toHaveLength(1)
    // Es bleibt nur der, der die Kopplung ablaufen lässt.
    expect(vi.getTimerCount()).toBe(1)
  })
})

it('geht nicht von selbst, wenn offen ist, ob sie ankam', async () => {
  const run = await running()
  await run.send('Eins')
  run.start.mockResolvedValueOnce({ reason: 'unclear' })
  run.report({ kind: 'interrupted' })
  await vi.advanceTimersByTimeAsync(3_600_000)
  expect(run.prompts()).toHaveLength(2)
  expect((await run.read()).waiting).toMatchObject({ paused: true, unclear: true })
})
