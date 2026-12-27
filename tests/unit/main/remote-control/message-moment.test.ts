/**
 * Eine Nachricht vom Handy genau dann, wenn ein Lauf endet oder beginnt (remote-control/262): Sie kommt einmal an und
 * beantwortet nie eine Rückfrage. Antworten auf etwas Gezeigtes bleiben an den Stand gebunden.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { running, texts } from './waiting-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const question = { requestId: 'q', actionId: 'a' }
const REQUEST = '00000000-0000-4000-8000-000000000262'

/** Ein laufender Chat und `late`: eine Nachricht mit dem Stand, den das Handy jetzt noch zeigt. */
async function shown(finished = false) {
  const run = await running()
  const { chat, id, report, settle, read, provider } = run
  if (finished) {
    report({ kind: 'completed' })
    await settle()
  }
  const { sequence } = await read()
  const late = (text: string, request?: string) =>
    chat.send(id, text, sequence, () => true, undefined, undefined, request)
  /** Der Anbieter nimmt im Lauf Text an, wie Codex. */
  const steerable = () => {
    const steer = vi.fn(async () => ({ value: true as const }))
    provider.steer = steer
    return steer
  }
  return { ...run, sequence, late, steerable }
}

describe('Der Lauf endet zwischen Anzeige und Absenden', () => {
  it.each([
    ['fertig', { kind: 'completed' }],
    ['mit einem Fehler', { kind: 'failed', reason: 'unavailable', reusable: true }],
    ['unterbrochen', { kind: 'interrupted' }]
  ])('und die Nachricht beginnt sofort: %s', async (_how, end) => {
    const { late, report, prompts, read } = await shown()
    report(end)
    expect(await late('Und jetzt?')).toEqual({ value: true })
    await vi.advanceTimersByTimeAsync(0)
    expect(prompts().slice(1)).toEqual(['Und jetzt?'])
    expect((await read()).waiting).toBeUndefined()
  })

  it('auch bei einem Anbieter, der im Lauf Text annimmt, noch während des Nachreichens', async () => {
    const { late, report, prompts, settle, provider } = await shown()
    provider.steer = async () => {
      report({ kind: 'completed' })
      return { reason: 'wrong-run' }
    }
    expect(await late('Und jetzt?')).toEqual({ value: true })
    await settle()
    expect(prompts().slice(1)).toEqual(['Und jetzt?'])
  })
})

describe('Inzwischen begann ein Lauf', () => {
  it.each([false, true])('und die Nachricht wartet sein Ende ab; der Anbieter nimmt Text an: %s', async (steers) => {
    const { late, startHere, report, prompts, settle, read, steerable } = await shown(true)
    const steer = steers ? steerable() : undefined
    await startHere('Weckung')
    expect(await late('Von mir')).toEqual({ value: true })
    await settle()
    expect(prompts().slice(1)).toEqual(['Weckung'])
    expect(texts(await read())).toEqual(['Von mir'])
    expect(steer?.mock.calls ?? []).toEqual([])
    report({ kind: 'completed' })
    await settle()
    expect(prompts().slice(1)).toEqual(['Weckung', 'Von mir'])
  })

  it('genau während sie hinausgeht: Sie wartet, statt zu scheitern', async () => {
    const { late, startHere, report, prompts, settle } = await shown(true)
    const [begun, sent] = await Promise.all([startHere('Weckung'), late('Von mir')])
    expect(begun).toHaveProperty('value')
    expect(sent).toEqual({ value: true })
    await settle()
    report({ kind: 'completed' })
    await settle()
    expect(prompts().slice(1).toSorted()).toEqual(['Von mir', 'Weckung'])
  })
})

it('reicht in den gezeigten Lauf weiter nach, auch wenn er inzwischen eine Rückfrage hinter sich hat', async () => {
  const { late, report, steerable, read } = await shown()
  const steer = steerable()
  report({ kind: 'requested', request: { ...question, kind: 'question', subject: 'Weiter?' } })
  report({ kind: 'resolved', ...question, decision: 'deny' })
  expect(await late('Noch etwas')).toEqual({ value: true })
  expect(steer).toHaveBeenCalledOnce()
  expect((await read()).waiting).toBeUndefined()
})

it('kommt genau einmal an: Doppeltipp, Abriss und Ende des Laufs zugleich', async () => {
  const { late, report, prompts, settle } = await shown()
  const first = late('Einmal', REQUEST)
  report({ kind: 'completed' })
  expect(await Promise.all([first, late('Einmal', REQUEST)])).toEqual([{ value: true }, { value: true }])
  await settle()
  expect(await late('Einmal', REQUEST)).toEqual({ value: true })
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Einmal'])
})

it.each(['question', 'command', 'file', 'tool'])(
  'beantwortet eine inzwischen offene Rückfrage nie (%s): Sie wartet, die Frage bleibt offen',
  async (kind) => {
    for (const steers of [false, true]) {
      const { late, report, prompts, settle, read, steerable, provider, row } = await shown()
      const steer = steers ? steerable() : undefined
      const answer = vi.spyOn(provider, 'answer')
      report({ kind: 'requested', request: { ...question, kind, subject: 'Weiter?' } })
      expect(await late('ja')).toEqual({ value: true })
      await settle()
      expect(answer).not.toHaveBeenCalled()
      expect(steer?.mock.calls ?? []).toEqual([])
      expect(prompts()).toHaveLength(1)
      expect(await read()).toMatchObject({ requests: [{ requestId: 'q' }], waiting: { messages: [{ text: 'ja' }] } })
      expect((await row()).status).toBe('needs-you')
    }
  }
)

it('nimmt eine Antwort auf einen alten Stand weiter nicht an', async () => {
  const { chat, id, report, sequence, provider, item } = await shown()
  const answer = vi.spyOn(provider, 'answer')
  report({ kind: 'requested', request: { ...question, kind: 'question', subject: 'Weiter?' } })
  const { snapshot } = item
  if (snapshot.phase !== 'active') throw Error('kein Lauf')
  const target = { id, sequence, runId: snapshot.runId, ...question }
  for (const decision of ['approve', 'deny'] as const)
    expect(await chat.act({ ...target, decision }, () => true)).toEqual({ reason: 'changed' })
  expect(await chat.act({ ...target, decision: 'reply', text: 'ja' }, () => true)).toEqual({ reason: 'changed' })
  expect(answer).not.toHaveBeenCalled()
})

it('geht ohne Zugang auch in diesem Moment nicht ab', async () => {
  const { chat, id, report, prompts, settle, sequence } = await shown()
  report({ kind: 'completed' })
  expect(await chat.send(id, 'Nein', sequence, () => false)).toEqual({ reason: 'gone' })
  await settle()
  expect(prompts()).toHaveLength(1)
})
