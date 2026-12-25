/** Das Journal bleibt lesbar: jede Zahl von Chats, jede Länge eines Textes, je mit Neustart danach. */
import { describe, expect, it } from 'vitest'
import { apply, type JournalEntry } from '@src/shared/agents/world'
import { openAgentJournal } from '@src/main/agents/journal'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const PATH = '.minimap/agents/assistant/journal/j1.jsonl'
const settle = async () => {
  for (let turn = 0; turn < 200; turn++) await Promise.resolve()
}
type Bench = ReturnType<typeof agentBench>
const size = (bench: Bench) => bench.files.contents().get(PATH)!.length

/** Kennungen so lang wie die der Inbox. */
const idOf = (kind: 'c' | 'm' | 'a', index: number) =>
  `${kind}0000000-0000-4000-8000-${String(index).padStart(12, '0')}`

async function ask(bench: Bench, id: string, chat: string, text: string) {
  bench.write(id, `Frage ${id}`, chat)
  await settle()
  bench.turns.at(-1)?.finish(answer(text))
  await settle()
}

async function restarted(bench: Bench) {
  bench.runtime.dispose()
  bench.restart().environmentOpened(ROOT)
  await settle()
}

/** Das Journal nach `count` beantworteten Nachrichten reihum in `chats` Chats, ohne ein gekürztes Weltbild. */
async function answered(chats: number, count: number, text: string): Promise<string> {
  const source = agentBench()
  source.runtime.environmentOpened(ROOT)
  await ask(source, 'frage-x', 'chat-x', text)
  const exchange = `${source.journal()[0]!.lines.join('\n')}\n`
  return Array.from({ length: count }, (_, index) =>
    exchange.replaceAll('frage-x', idOf('a', index)).replaceAll('chat-x', idOf('c', index % chats))
  ).join('')
}

describe('Größe des Journals', () => {
  // `before` Nachrichten stehen schon im Journal, damit der Test kurz bleibt; mit den weiteren wüchse es über 2 MiB.
  it.each([
    { chats: 30, text: 'a'.repeat(4_000), before: 0, count: 170 },
    { chats: 60, text: 'a'.repeat(1_500), before: 330, count: 90 },
    { chats: 40, text: 'a'.repeat(500), before: 720, count: 80 },
    { chats: 30, text: 'ä😀'.repeat(700), before: 100, count: 60 }
  ])('antwortet in $chats Chats weiter, auch nach einem Neustart (Fall %#)', async (given) => {
    const { chats, text, before, count } = given
    const files = memoryFiles(before ? { [PATH]: await answered(chats, before, text) } : {})
    const bench = agentBench({ files })
    bench.state.hidesAnswered = true
    bench.runtime.environmentOpened(ROOT)
    for (let index = 0; index < count; index++) await ask(bench, idOf('m', index), idOf('c', index % chats), text)
    expect(bench.replies).toHaveLength(count)
    expect(size(bench)).toBeLessThan(1024 * 1024)

    await restarted(bench)
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    await ask(bench, 'danach', idOf('c', 0), 'Da')
    expect(bench.turns).toHaveLength(count + 1)
    expect(bench.replies.at(-1)).toMatchObject({ message: 'danach', text: 'Da' })
  })

  it('macht ein Journal über der alten Grenze wieder nutzbar, ohne eine beantwortete Nachricht zu wiederholen', async () => {
    const old = await answered(3, 6, 'x'.repeat(190_000))
    expect(old.length).toBeGreaterThan(2 * 1024 * 1024)
    const bench = agentBench({ files: memoryFiles({ [PATH]: old }) })
    bench.runtime.environmentOpened(ROOT)
    bench.write(idOf('a', 0), 'Alt', idOf('c', 0))
    await ask(bench, 'm2', 'c1', 'Zwei')
    expect(bench.replies.map(({ message }) => message)).toEqual(['m2'])
    expect(size(bench)).toBeLessThan(1024 * 1024)
  })
})

describe('Länge eines Textes', () => {
  it.each([
    ['200.001 Zeichen', 'a'.repeat(200_001)],
    ['200.001 Mehrbyte-Zeichen', 'ä'.repeat(200_001)]
  ])('stellt eine Antwort mit %s ganz zu und kommt nach dem Neustart wieder', async (_name, long) => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    await ask(bench, 'm1', 'c1', long)
    expect(bench.replies.map(({ text }) => text === long)).toEqual([true])
    await restarted(bench)
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(bench.turns).toHaveLength(1)
    await ask(bench, 'm2', 'c1', 'Zwei')
    expect(bench.replies.at(-1)).toMatchObject({ message: 'm2', text: 'Zwei' })
  })

  it('liest auch nach einer zu langen Ansicht und einer zu langen Nachricht wieder', async () => {
    const bench = agentBench()
    Object.assign(bench.state, { brain: false, view: 'ö'.repeat(300_000) })
    bench.runtime.environmentOpened(ROOT)
    bench.write('m1', '😀'.repeat(150_000))
    await settle()
    expect(bench.replies).toHaveLength(1)
    await restarted(bench)
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(bench.replies).toHaveLength(1)
  })

  it('liest eine zu lange Zeile aus einem früheren Stand gekürzt', async () => {
    const at = 1
    const input = {
      type: 'message',
      chat: 'c1',
      message: 'm1',
      text: 'a'.repeat(200_001),
      environment: ROOT,
      brain: true
    }
    const old = JSON.stringify({ kind: 'tick', at, input, effects: [], steps: [] })
    const journal = await openAgentJournal(memoryFiles({ [PATH]: `${old}\n` }), ROOT, 'assistant', 'j1')
    if ('reason' in journal) throw new Error(journal.reason)
    expect(journal.world.chats['c1']!.messages[0]!.text).toMatch(/^a+\n\[…\]\na+$/)
  })
})

describe('Volles Journal', () => {
  const message = (index: number, environment: string): JournalEntry => ({
    kind: 'tick',
    at: 1,
    input: {
      type: 'message',
      chat: `c${index}`,
      message: `m${index}`,
      text: 'a'.repeat(200_000),
      environment,
      brain: true
    },
    effects: [],
    steps: []
  })

  const filled = (count: number) =>
    memoryFiles({
      [PATH]: Array.from({ length: count }, (_, index) => `${JSON.stringify(message(index, ROOT))}\n`).join('')
    })

  it('nimmt keine neue Nachricht mehr an, wenn nur Offenes darin steht, und bleibt lesbar', async () => {
    const files = filled(40)
    const opened = await openAgentJournal(files, ROOT, 'assistant', 'j1')
    if ('reason' in opened) throw new Error(opened.reason)
    let { world } = opened
    expect(await opened.append(message(40, ROOT), world)).toBe('written')
    world = apply(world, message(40, ROOT))
    expect(await opened.append(message(41, ROOT), world)).toBe('full')
    // Das Ende von Begonnenem findet noch Platz, und nichts Offenes fehlt.
    const ended = { type: 'effect-ended', chat: 'c0', effectId: 'x', value: 'b'.repeat(200_000) } as const
    expect(await opened.append({ kind: 'tick', at: 2, input: ended, effects: [], steps: [] }, world)).toBe('written')
    const again = await openAgentJournal(files, ROOT, 'assistant', 'j1')
    if ('reason' in again) throw new Error(again.reason)
    expect(Object.keys(again.world.chats)).toHaveLength(41)
  })

  it('hält den Agenten nicht an, wenn eine Nachricht keinen Platz findet', async () => {
    const bench = agentBench({ files: filled(45) })
    bench.runtime.environmentOpened(ROOT)
    bench.write('neu')
    await settle()
    expect(bench.turns).toEqual([])
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
  })
})
