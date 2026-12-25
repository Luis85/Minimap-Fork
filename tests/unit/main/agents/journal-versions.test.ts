/**
 * Rückweg zwischen Fassungen (M2-22): Eine ältere Fassung liest das Journal einer neueren weiter. Einen Grund, den sie
 * nicht kennt, liest sie als allgemeinen; sonst ruhte der Agent dort auf Dauer.
 */
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { messages } from '@src/shared/i18n/current'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const { replies: words, faults } = messages().agentMessages.shipped
const PATH = '.minimap/agents/assistant/journal/j1.jsonl'
const WORKTREE = absolutePath('/projects/demo-worktree')
const settle = async () => {
  for (let turn = 0; turn < 400; turn++) await Promise.resolve()
}
type Bench = ReturnType<typeof agentBench>
const lines = (bench: Bench) => bench.journal()[0]!.lines

/** Der Agent nach dem Öffnen über einem Journal mit diesen Zeilen. */
async function over(content: readonly string[]): Promise<Bench> {
  const bench = agentBench({ files: memoryFiles({ [PATH]: `${content.join('\n')}\n` }) })
  bench.runtime.environmentOpened(ROOT)
  await settle()
  return bench
}

/** Ein Gedanke zu `m1` scheiterte, und die Antwort darauf steht im Chat. */
async function failed(): Promise<Bench> {
  const bench = agentBench()
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  await settle()
  bench.turns[0]!.finish({ kind: 'failure', reason: 'rate-limited' })
  await settle()
  return bench
}

/** Der Ordner von `m1` ist gelöscht: Sie endet mit `folder-missing`. */
async function lost(): Promise<Bench> {
  const bench = agentBench()
  bench.deleted.add(WORKTREE)
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1', 'Eins', 'c1', WORKTREE)
  await settle()
  return bench
}

describe('Journal einer neueren Fassung', () => {
  it('bleibt lesbar: Ein unbekannter Grund eines Gedankens gilt als „Ausgang unklar“', async () => {
    const newer = lines(await failed()).map((line) => line.replaceAll('"rate-limited"', '"kommt-noch"'))
    expect(newer.join('')).toContain('kommt-noch')
    const bench = await over(newer)
    expect(await bench.overview()).toMatchObject({
      status: 'brain-failed',
      fault: 'unclear',
      work: [{ message: 'm1', state: 'failed', fault: 'unclear' }]
    })
    bench.write('m2')
    await settle()
    bench.turns[0]!.finish(answer('Zwei'))
    await settle()
    expect(bench.replies.map(({ text }) => text)).toEqual(['Zwei'])
  })

  it('bleibt lesbar: Eine Antwort ohne Modell nennt einen unbekannten Grund nicht', async () => {
    const source = agentBench()
    Object.assign(source.state, { brain: false, stop: 'provider-off' })
    source.runtime.environmentOpened(ROOT)
    source.write('m1')
    await settle()
    const decided = lines(source).findIndex((line) => line.includes('"kind":"write-reply"'))
    const newer = lines(source)
      .slice(0, decided + 1)
      .map((line) => line.replaceAll('"provider-off"', '"kommt-noch"'))
    expect(newer.join('')).toContain('kommt-noch')
    const bench = await over(newer)
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(bench.replies.map(({ message }) => message)).toEqual(['m1'])
    expect(bench.replies[0]!.text).not.toContain('kommt-noch')
  })

  it('bleibt lesbar: „Warum?“ lässt Schritte weg, die diese Fassung nicht kennt', async () => {
    const newer = lines(await failed()).map((line) => line.replaceAll('"brain-connected"', '"kommt-noch"'))
    expect(newer.join('')).toContain('kommt-noch')
    const overview = await (await over(newer)).overview()
    expect(overview).toMatchObject({ status: 'brain-failed' })
    expect(JSON.stringify(overview?.why)).not.toContain('kommt-noch')
    expect(overview?.why?.steps.length).toBeGreaterThan(0)
  })

  it('schreibt einen neueren Grund so, dass eine ältere Fassung ihn als ihren eigenen liest', async () => {
    const bench = await lost()
    // Ein beendetes `fault` oder `reason` mit dem neuen Wort machte das ganze Journal dort unlesbar.
    expect(lines(bench).filter((line) => /"(?:fault|reason)":"folder-missing"/.test(line))).toEqual([])
    expect(lines(bench).filter((line) => /"(?:fault|reason)":"canceled"/.test(line)).length).toBeGreaterThan(0)
    // Diese Fassung liest ihn wieder als das, was er ist.
    const again = await over(lines(bench))
    expect(await again.overview()).toMatchObject({ status: 'waiting', work: [{ fault: 'folder-missing' }] })
    expect(bench.replies.map(({ text }) => text)).toEqual([words.thoughtFailed(faults['folder-missing'])])
  })

  it('nimmt an der Stelle eines noch genaueren Worts das ältere', async () => {
    const newer = lines(await lost()).map((line) => line.replaceAll('"folder-missing"', '"kommt-noch"'))
    expect(await (await over(newer)).overview()).toMatchObject({ status: 'waiting', work: [{ state: 'canceled' }] })
  })

  it('hält eine beschädigte Zeile weiter für unlesbar', async () => {
    const bench = await over([...lines(await failed()), '{"kind":"tick"'])
    expect(await bench.overview()).toMatchObject({ status: 'journal-unavailable' })
  })
})
