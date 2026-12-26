/** Was vom Erledigten bleibt, wenn das Journal neu beginnt und die App danach neu startet. */
import { describe, expect, it } from 'vitest'
import { agentWork } from '@src/shared/agents/overview'
import { emptyWorld, pruned, replay, type ChatWorld, type World } from '@src/shared/agents/world'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { openAgentJournal } from '@src/main/agents/journal'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const OTHER = absolutePath('/projects/demo-zweig')
const PATH = '.minimap/agents/assistant/journal/j1.jsonl'
const settle = async () => {
  for (let turn = 0; turn < 200; turn++) await Promise.resolve()
}
type Bench = ReturnType<typeof agentBench>

async function ask(bench: Bench, id: string, chat: string, text: string) {
  bench.write(id, `Frage ${id}`, chat)
  await settle()
  bench.turns.at(-1)?.finish(answer(text))
  await settle()
}
/** Erledigtes in anderen Chats, bis das Journal mindestens zweimal neu begonnen hat. */
async function crowd(bench: Bench, name = 'voll') {
  for (let index = 0; index < 8; index++) await ask(bench, `${name}-${index}`, `c-${name}`, 'x'.repeat(60_000))
}
async function restarted(bench: Bench) {
  bench.runtime.dispose()
  bench.restart().environmentOpened(ROOT)
  await settle()
}
/** Der Anfang des Journals: das gekürzte Weltbild. */
const start = (bench: Bench) => JSON.parse(bench.journal()[0]!.lines[0]!) as { kind: string; world: World }

const chatOf = (change: Partial<ChatWorld>): ChatWorld => ({
  ...{ messages: [], thoughts: [], receipts: {}, settled: [], undelivered: [], faults: [] },
  ...change
})

describe('Stand von Erledigtem', () => {
  it.each([
    { name: 'die Nachrichten stehen noch im Journal', later: 0 },
    { name: 'nur ihre Kennungen stehen noch darin', later: 25 }
  ])('nennt gescheitert, abgebrochen und nicht zugestellt mit Grund weiter ($name)', async ({ later }) => {
    const bench = agentBench()
    bench.state.hidesAnswered = true
    bench.runtime.environmentOpened(ROOT)
    bench.write('m-fehler', undefined, 'c1')
    await settle()
    bench.turns.at(-1)!.finish({ kind: 'failure', reason: 'rate-limited' })
    await settle()
    bench.write('m-stopp', undefined, 'c1')
    await settle()
    expect(bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm-stopp' })).toBe(true)
    await settle()
    bench.state.refuse = 'chat-archived'
    await ask(bench, 'm-weg', 'c1', 'Nicht zugestellt')
    bench.state.refuse = undefined
    for (let index = 0; index < later; index++) await ask(bench, `spät-${index}`, 'c1', 'Da')
    const expected = [
      { chat: 'c1', message: 'm-weg', state: 'failed', fault: 'chat-archived' },
      { chat: 'c1', message: 'm-stopp', state: 'canceled' },
      { chat: 'c1', message: 'm-fehler', state: 'failed', fault: 'rate-limited' }
    ]
    expect((await bench.overview())?.work).toEqual(expected)

    await crowd(bench)
    expect(start(bench).kind).toBe('world')
    await restarted(bench)
    expect((await bench.overview())?.work).toEqual(expected)
    // Auch das zweite Kürzen, das nur noch die Reste kennt, behält sie.
    await crowd(bench, 'noch')
    await restarted(bench)
    expect((await bench.overview())?.work).toEqual(expected)
    // Die Reste tragen keinen Text und lösen nichts mehr aus.
    if (later) expect(JSON.stringify(start(bench).world.chats['c1'])).not.toContain('Nicht zugestellt')
    expect(bench.replies.map(({ message }) => message)).not.toContain('m-weg')
  })

  it('hält die Gründe in einer festen Größe, die jüngsten zuerst, und keine Kennung verliert dafür ihren Platz', () => {
    const chats = Object.fromEntries(
      Array.from({ length: 60 }, (_, chat) => {
        const ids = Array.from({ length: 500 }, (_none, index) => `m${chat}-${index}`.padEnd(36, '0'))
        const faults = ids.map((message) => ({ message, fault: 'answer-unconfirmed' as const }))
        return [`c${chat}`, chatOf({ undelivered: ids, faults })]
      })
    )
    const world = { ...emptyWorld(), chats }
    const short = pruned(world)
    const bytes = (part: 'faults' | 'undelivered') =>
      JSON.stringify(Object.values(short.chats).map((chat) => chat[part])).length
    expect(bytes('faults')).toBeLessThan(32 * 1024)
    expect(bytes('faults')).toBeGreaterThan(16 * 1024)
    expect(short.chats['c59']!.faults.at(-1)!.message).toBe(chats['c59']!.faults.at(-1)!.message)
    const without = pruned({
      ...world,
      chats: Object.fromEntries(Object.entries(chats).map(([name, chat]) => [name, { ...chat, faults: [] }]))
    })
    const ids = (from: World) => Object.entries(from.chats).map(([name, { undelivered }]) => [name, undelivered])
    expect(Object.fromEntries(ids(short).filter(([, all]) => all!.length))).toEqual(Object.fromEntries(ids(without)))
    expect(JSON.stringify(short).length).toBeLessThan(512 * 1024)
  })

  it.each([200, 400, 500])('füllt den Platz der Gründe auch bei %i Fehlschlägen in einem Chat', (count) => {
    const ids = Array.from({ length: count }, (_, index) => `m${index}`.padEnd(36, '0'))
    const faults = ids.map((message) => ({ message, fault: 'answer-unconfirmed' as const }))
    const kept = pruned({ ...emptyWorld(), chats: { c1: chatOf({ undelivered: ids, faults }) } }).chats['c1']!.faults
    const bytes = (part: unknown) => JSON.stringify(part).length
    // Alle, oder so viele der jüngsten, dass keiner mehr passt.
    expect(kept).toEqual(faults.slice(-kept.length))
    expect(bytes(kept)).toBeLessThan(32 * 1024)
    if (kept.length < count) expect(bytes(kept)).toBeGreaterThan(31 * 1024)
  })

  it('liest ein Journal ohne Gründe aus einem früheren Stand', async () => {
    const { faults: _faults, ...old } = chatOf({ undelivered: ['m1'], settled: ['m2'] })
    const line = JSON.stringify({ kind: 'world', at: 1, world: { brain: true, chats: { c1: old } } })
    const journal = await openAgentJournal(memoryFiles({ [PATH]: `${line}\n` }), ROOT, 'assistant', 'j1')
    if ('reason' in journal) throw new Error(journal.reason)
    expect(agentWork(journal.world)).toEqual([{ chat: 'c1', message: 'm1', state: 'failed' }])
    expect(replay([{ kind: 'world', at: 1, world: journal.world }])).toEqual(journal.world)
  })
})

describe('Verlauf für eine neue Session', () => {
  it.each([
    { length: 7_500, chats: 1, asked: 20 },
    { length: 7_500, chats: 12, asked: 60 },
    { length: 150_000, chats: 2, asked: 8 }
  ])('kennt nach Kürzen und Neustart die jüngsten von $asked Nachrichten in $chats Chats', async (given) => {
    const { length, chats, asked } = given
    const bench = agentBench()
    bench.state.hidesAnswered = true
    bench.runtime.environmentOpened(ROOT)
    const text = (index: number) => `${'x'.repeat(length)} Ende der Antwort ${index}.`
    for (let index = 0; index < asked; index++) await ask(bench, `m${index}`, `c${index % chats}`, text(index))
    // Das Journal beginnt danach neu, und lange Antworten in einem jüngeren Chat nehmen nicht den ganzen Platz.
    await crowd(bench)
    await restarted(bench)
    // Eine andere Umgebung: Dort beginnt der Chat eine neue Session und braucht den Verlauf.
    bench.runtime.environmentOpened(OTHER)
    const last = asked - 1
    bench.write('neu', 'Und jetzt?', `c${last % chats}`, OTHER)
    await settle()
    const { session, prompt } = bench.turns.at(-1)!.input
    expect(session.kind).toBe('new')
    // Der Prompt kürzt einen langen Verlauf in der Mitte; das Ende der letzten Antwort steht immer darin.
    expect(prompt).toContain(`Ende der Antwort ${last}.`)
  })
})

describe('Session eines Chats nach dem Kürzen', () => {
  const sessionOf = (index: number) => ({
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}` as SessionId,
    environment: ROOT as string
  })
  /** So viele ruhende Chats mit Session, der letzte zuletzt benutzt. */
  const resting = (count: number) =>
    Object.fromEntries(
      Array.from({ length: count }, (_, index) => [`c${index}`, chatOf({ session: sessionOf(index) })])
    )

  it('bleibt für mehrere Hundert ruhende Chats', () => {
    const chats = resting(300)
    expect(pruned({ ...emptyWorld(), chats }).chats).toEqual(chats)
  })

  it('bleibt dem am längsten ruhenden Chat mit Offenem immer, auch wenn die der anderen keinen Platz mehr haben', () => {
    const waits = { id: 'm1', text: 'Frage', environment: ROOT, state: 'in-thought' as const }
    const open = chatOf({ messages: [waits], session: sessionOf(9_999) })
    const { chats } = pruned({ ...emptyWorld(), chats: { offen: open, ...resting(2_000) } })
    expect(chats['c0']).toBeUndefined()
    expect(chats['offen']!.session).toEqual(open.session)
  })
})
