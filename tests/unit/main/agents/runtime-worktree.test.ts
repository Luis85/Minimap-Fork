/** Hauptordner und Worktree teilen sich einen Chat: Der Agent handelt in der Umgebung des schreibenden Fensters. */
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

/** Alles, was gerade ansteht, zu Ende bringen: Hier gibt es keine Zeitgeber, nur Promises. */
const settle = async () => {
  for (let turn = 0; turn < 200; turn++) await Promise.resolve()
}

describe('Hauptordner und Worktree teilen sich einen Chat (E250)', () => {
  const WORKTREE = absolutePath('/projects/demo-worktree')
  const cwds = (bench: ReturnType<typeof agentBench>) => bench.turns.map(({ input }) => input.cwd)

  it('handelt in der Umgebung des Fensters, in dem der Mensch schrieb, gleich welches zuerst offen war', async () => {
    for (const order of [
      [WORKTREE, ROOT],
      [ROOT, WORKTREE]
    ]) {
      const bench = agentBench()
      for (const environment of order) bench.runtime.environmentOpened(environment)
      bench.write('m1', 'Frage', 'c1', WORKTREE)
      bench.write('m2', 'Frage', 'c2', ROOT)
      await settle()
      expect(bench.read.mock.calls.map(([, environment]) => environment)).toEqual([WORKTREE, ROOT])
      expect(cwds(bench)).toEqual([WORKTREE, ROOT])
    }
  })

  it('nimmt für eine Nachricht ohne Angabe den Hauptordner, wenn er offen ist, wie bisher', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(WORKTREE)
    bench.runtime.environmentOpened(ROOT)
    bench.write('m1')
    await settle()
    expect(cwds(bench)).toEqual([ROOT])
  })

  it('lässt eine Nachricht aus einer geschlossenen Umgebung warten, statt ein anderes Fenster zu lesen', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    await settle()
    bench.write('m1', 'Frage', 'c1', WORKTREE)
    await settle()
    expect(bench.read).not.toHaveBeenCalled()
    expect(bench.turns).toEqual([])
    // Sie hält keine Nachricht aus einem offenen Fenster auf, und ein Neustart ändert daran nichts.
    bench.write('m2', 'Frage', 'c2', ROOT)
    await settle()
    expect(cwds(bench)).toEqual([ROOT])
    bench.runtime.dispose()
    bench.restart().environmentOpened(ROOT)
    await settle()
    expect(cwds(bench)).toEqual([ROOT])
    bench.runtime.environmentOpened(WORKTREE)
    await settle()
    expect(cwds(bench)).toEqual([ROOT, WORKTREE])
    expect(bench.read).toHaveBeenLastCalledWith('assistant', WORKTREE, 'view.show')
  })

  it('holt einen beschlossenen Gedanken nach einem Neustart nach, sobald die Umgebung seiner Nachricht offen ist', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    bench.runtime.environmentOpened(WORKTREE)
    bench.write('m1', 'Frage', 'c1', WORKTREE)
    await settle()
    const [journal] = bench.journal()
    bench.runtime.dispose()
    // Der Absturz direkt nach dem Beschluss, vor dem Beginn des Gedankens.
    const last = journal!.lines.findIndex((line) => line.includes('"kind":"start-thought"'))
    await bench.files.update(ROOT, journal!.path as never, () => `${journal!.lines.slice(0, last + 1).join('\n')}\n`)
    bench.restart().environmentOpened(ROOT)
    await settle()
    expect(cwds(bench)).toEqual([WORKTREE])
    expect((await bench.overview())?.work).toEqual([{ chat: 'c1', message: 'm1', state: 'queued' }])
    bench.runtime.environmentOpened(WORKTREE)
    await settle()
    expect(cwds(bench)).toEqual([WORKTREE, WORKTREE])
  })

  it('beginnt nach dem Schließen des Worktrees keinen neuen Gedanken dort, auch nicht im Hauptordner', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    const window = bench.runtime.environmentOpened(WORKTREE)
    bench.write('m1', 'Eins', 'c1', WORKTREE)
    bench.write('m2', 'Zwei', 'c1', WORKTREE)
    await settle()
    window.dispose()
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    expect(bench.replies.map(({ text }) => text)).toEqual(['Eins'])
    // Ein anderer Weckruf ändert daran nichts, und andere Chats laufen weiter.
    bench.write('m3', 'Drei', 'c2', ROOT)
    await settle()
    expect(cwds(bench)).toEqual([WORKTREE, ROOT])
    bench.runtime.environmentOpened(WORKTREE)
    await settle()
    expect(cwds(bench)).toEqual([WORKTREE, ROOT, WORKTREE])
    expect(bench.turns[2]!.input.prompt).toContain('Zwei')
  })

  it('setzt eine Session nicht in einem anderen Ordner fort, sondern beginnt dort eine neue mit dem Verlauf', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    bench.runtime.environmentOpened(WORKTREE)
    bench.write('m1', 'Im Hauptordner', 'c1', ROOT)
    await settle()
    bench.write('m2', 'Im Worktree', 'c1', WORKTREE)
    await settle()
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    const [first, second] = bench.turns.map(({ input }) => input)
    expect(second).toMatchObject({ cwd: WORKTREE, session: { kind: 'new' } })
    expect(second!.session.id).not.toBe(first!.session.id)
    expect(second!.prompt).toContain('Im Hauptordner')
  })
})

describe('Die Umgebung schließt (AGENT-7)', () => {
  const opened = async () => {
    const bench = agentBench()
    const window = bench.runtime.environmentOpened(ROOT)
    bench.write('m1')
    bench.write('m2')
    await settle()
    window.dispose()
    return bench
  }

  it.each(['beim nächsten Öffnen', 'nach einem Neustart'])(
    'lässt eine vorgemerkte Nachricht beschlossen und denkt %s über sie nach, einmal',
    async (when) => {
      const bench = await opened()
      bench.turns[0]!.finish(answer('Eins'))
      await settle()
      expect(bench.turns).toHaveLength(1)
      expect(bench.replies.map(({ text }) => text)).toEqual(['Eins'])
      // Auch eine Nachricht, die noch hereinkommt, weckt ihn nicht.
      bench.runtime.messageReceived(ROOT)
      await settle()
      expect(bench.turns).toHaveLength(1)
      if (when === 'nach einem Neustart') {
        bench.runtime.dispose()
        bench.restart()
      }
      bench.runtime.environmentOpened(ROOT)
      await settle()
      expect(bench.turns).toHaveLength(2)
      expect(bench.turns[1]!.input.prompt).toContain('Frage m2')
      bench.turns[1]!.finish(answer('Zwei'))
      await settle()
      expect(bench.replies.map(({ text }) => text)).toEqual(['Eins', 'Zwei'])
      expect(bench.turns).toHaveLength(2)
    }
  )

  it('liest nach einem Absturz auch die Ansicht erst, wenn die Umgebung der Nachricht offen ist', async () => {
    const other = absolutePath('/projects/demo-worktree')
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    bench.runtime.environmentOpened(other)
    bench.write('m1', 'Frage', 'c1', other)
    await settle()
    const [journal] = bench.journal()
    bench.runtime.dispose()
    const last = journal!.lines.findIndex((line) => line.includes('"kind":"api-read"'))
    await bench.files.update(ROOT, journal!.path as never, () => `${journal!.lines.slice(0, last + 1).join('\n')}\n`)
    bench.read.mockClear()
    bench.restart().environmentOpened(ROOT)
    await settle()
    expect(bench.read).not.toHaveBeenCalled()
    bench.runtime.environmentOpened(other)
    await settle()
    expect(bench.read.mock.calls.map(([, environment]) => environment)).toEqual([other])
    expect(bench.turns).toHaveLength(2)
  })
})
