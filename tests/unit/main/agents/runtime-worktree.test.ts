/** Hauptordner und Worktree teilen sich einen Chat: Der Agent handelt in der Umgebung des schreibenden Fensters. */
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { messages } from '@src/shared/i18n/current'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const { replies: words, faults: reasons } = messages().agentMessages.shipped
const INTERRUPTED = words.thoughtFailed(reasons.interrupted)

/** Alles, was gerade ansteht, zu Ende bringen: Hier gibt es keine Zeitgeber, nur Promises. */
const settle = async () => {
  for (let turn = 0; turn < 400; turn++) await Promise.resolve()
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
    expect((await bench.overview())?.work).toEqual([
      { chat: 'c1', message: 'm1', state: 'queued', halted: 'window-closed', stoppable: true }
    ])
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

describe('Eine Nachricht aus einem geschlossenen Fenster (AGENT-N5)', () => {
  const WORKTREE = absolutePath('/projects/demo-worktree')
  const { replies, faults } = messages().agentMessages.shipped
  type Bench = ReturnType<typeof agentBench>
  const texts = (bench: Bench) => bench.replies.map(({ message, text }) => [message, text])
  const work = async (bench: Bench) => (await bench.overview())?.work

  /** Im selben Chat: m1 aus dem Worktree läuft, m2 von dort ist vorgemerkt, m3 kommt aus dem Hauptordner. */
  async function blocked(): Promise<Bench> {
    const bench = agentBench()
    bench.state.hidesAnswered = true
    bench.runtime.environmentOpened(ROOT)
    const window = bench.runtime.environmentOpened(WORKTREE)
    for (const [id, environment] of Object.entries({ m1: WORKTREE, m2: WORKTREE, m3: ROOT }))
      bench.write(id, `Frage ${id}`, 'c1', environment)
    await settle()
    window.dispose()
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    expect(bench.turns).toHaveLength(1)
    return bench
  }

  it('steht mit ihrem Grund im Stand, auch wenn der Agent sie noch nicht las', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    await settle()
    bench.changed.mockClear()
    bench.write('m1', 'Frage', 'c1', WORKTREE)
    await settle()
    expect(bench.changed).toHaveBeenCalled()
    expect(await work(bench)).toEqual([{ chat: 'c1', message: 'm1', state: 'queued', halted: 'window-closed' }])
    bench.runtime.environmentOpened(WORKTREE)
    await settle()
    expect(await work(bench)).toEqual([{ chat: 'c1', message: 'm1', state: 'running' }])
  })

  it('meldet den Grund, sobald das Fenster schließt', async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    const window = bench.runtime.environmentOpened(WORKTREE)
    bench.write('m1', 'Eins', 'c1', WORKTREE)
    bench.write('m2', 'Zwei', 'c1', WORKTREE)
    await settle()
    bench.changed.mockClear()
    window.dispose()
    expect(bench.changed).toHaveBeenCalled()
    expect(await work(bench)).toEqual([
      { chat: 'c1', message: 'm1', state: 'running' },
      { chat: 'c1', message: 'm2', state: 'queued', halted: 'window-closed' }
    ])
  })

  it('lässt sich mit „Stoppen“ abbrechen, wenn sie den Chat aufhält; die übrigen laufen weiter (X5)', async () => {
    const bench = await blocked()
    expect(await work(bench)).toEqual([
      { chat: 'c1', message: 'm2', state: 'queued', halted: 'window-closed', stoppable: true },
      { chat: 'c1', message: 'm3', state: 'queued', halted: 'earlier-window-closed' }
    ])
    const stop = (message: string) => bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message })
    expect(stop('m3')).toBe(false)
    expect(stop('m2')).toBe(true)
    expect(stop('m2')).toBe(false)
    await settle()
    expect(texts(bench)).toEqual([
      ['m1', 'Eins'],
      ['m2', replies.thoughtFailed(faults.canceled)]
    ])
    expect(bench.turns.map(({ input }) => input.cwd)).toEqual([WORKTREE, ROOT])
    expect(bench.turns[1]!.input.prompt).toContain('Frage m3')
    expect(await work(bench)).toEqual([
      { chat: 'c1', message: 'm3', state: 'running' },
      { chat: 'c1', message: 'm2', state: 'canceled' }
    ])
  })

  it('lässt sich auch abbrechen, wenn schon das Lesen der Ansicht wartet, mit einem Klick', async () => {
    const bench = agentBench()
    bench.state.hidesAnswered = true
    bench.runtime.environmentOpened(ROOT)
    const window = bench.runtime.environmentOpened(WORKTREE)
    // Das Fenster schließt zwischen Beschluss und Lesen.
    bench.chats.paused.mockImplementationOnce(async () => () => false)
    bench.chats.paused.mockImplementationOnce(async () => {
      window.dispose()
      return () => false
    })
    bench.write('m1', 'Eins', 'c1', WORKTREE)
    await settle()
    expect(bench.read).not.toHaveBeenCalled()
    expect((await work(bench))?.[0]).toMatchObject({ message: 'm1', stoppable: true })
    expect(bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm1' })).toBe(true)
    await settle()
    expect(bench.turns).toEqual([])
    expect(texts(bench)).toEqual([['m1', replies.thoughtFailed(faults.canceled)]])
  })

  it('endet einmal mit dem Grund, wenn ihr Worktree gelöscht ist, und hält den Chat nicht auf (X5)', async () => {
    const bench = await blocked()
    bench.deleted.add(WORKTREE)
    // Auch eine, die der Agent noch gar nicht las.
    bench.write('m4', 'Frage m4', 'c2', WORKTREE)
    await settle()
    const lost = replies.thoughtFailed(faults['folder-missing'])
    expect(texts(bench).sort()).toEqual([
      ['m1', 'Eins'],
      ['m2', lost],
      ['m4', lost]
    ])
    expect(bench.turns.map(({ input }) => input.cwd)).toEqual([WORKTREE, ROOT])
    bench.turns[1]!.finish(answer('Drei'))
    await settle()
    expect(texts(bench).at(-1)).toEqual(['m3', 'Drei'])
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(bench.replies).toHaveLength(4)
  })

  it('nennt den fehlenden Ordner auch, wenn der Agent gar nicht denken kann', async () => {
    const bench = agentBench()
    bench.state.brain = false
    bench.state.view = undefined
    bench.deleted.add(WORKTREE)
    bench.runtime.environmentOpened(ROOT)
    bench.write('m1', 'Eins', 'c1', WORKTREE)
    await settle()
    expect(texts(bench)).toEqual([['m1', replies.thoughtFailed(faults['folder-missing'])]])
  })

  it('endet auch nach einem Neustart, wenn der Ordner inzwischen fehlt, aber nicht während einer Pause', async () => {
    const bench = await blocked()
    bench.runtime.dispose()
    bench.deleted.add(WORKTREE)
    bench.state.paused = true
    bench.restart().environmentOpened(ROOT)
    await settle()
    expect(texts(bench)).toEqual([['m1', 'Eins']])
    expect((await work(bench))?.map(({ message, halted }) => [message, halted])).toEqual([
      ['m2', 'inbox-paused'],
      ['m3', 'inbox-paused']
    ])
    bench.pause(false)
    await settle()
    expect(texts(bench).at(-1)).toEqual(['m2', replies.thoughtFailed(faults['folder-missing'])])
    expect(bench.turns.at(-1)!.input.prompt).toContain('Frage m3')
  })

  it('endet mit der nächsten Übersicht, wenn ihr Worktree erst nach dem Fenster verschwindet, auch ohne Ereignis', async () => {
    const bench = await blocked()
    bench.write('m4', 'Frage m4', 'c2', WORKTREE)
    await settle()
    const known = bench.chats.open.mock.calls.length
    await bench.overview()
    await settle()
    // Ohne neuen Befund weckt eine Übersicht niemanden.
    expect(bench.chats.open).toHaveBeenCalledTimes(known)
    bench.deleted.add(WORKTREE)
    await bench.overview()
    await settle()
    const lost = replies.thoughtFailed(faults['folder-missing'])
    expect(texts(bench).sort()).toEqual([
      ['m1', 'Eins'],
      ['m2', lost],
      ['m4', lost]
    ])
    expect(bench.turns.at(-1)!.input).toMatchObject({ cwd: ROOT, prompt: expect.stringContaining('Frage m3') })
    expect((await work(bench))?.some(({ halted }) => halted)).toBe(false)
  })
})

describe('Jede Nachricht nach dem Zustand ihrer Umgebung', () => {
  const WORKTREE = absolutePath('/projects/demo-worktree')
  const { replies } = messages().agentMessages.shipped

  it.each([
    ['zuerst aus dem Hauptordner', [ROOT, WORKTREE], ['c1', 'c2']],
    ['zuerst aus dem Worktree', [WORKTREE, ROOT], ['c1', 'c2']],
    ['zuerst aus dem Hauptordner, im selben Chat', [ROOT, WORKTREE], ['c1', 'c1']],
    ['zuerst aus dem Worktree, im selben Chat', [WORKTREE, ROOT], ['c1', 'c1']]
  ] as const)('denkt und antwortet mit einem Weckruf für beide richtig: %s', async (_name, order, chats) => {
    const bench = agentBench()
    bench.state.stops.set(WORKTREE, 'account-off')
    for (const environment of order) bench.runtime.environmentOpened(environment)
    for (const [at, environment] of order.entries()) bench.write(environment, 'Frage', chats[at], environment)
    await settle()
    expect(bench.turns.map(({ input }) => input.cwd)).toEqual([ROOT])
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    expect(Object.fromEntries(bench.replies.map(({ message, text }) => [message, text]))).toEqual({
      [ROOT]: 'Eins',
      [WORKTREE]: replies.viewAndOffer('Board', 'account-off')
    })
  })

  it('nennt den Grund, aus dem er nicht dachte, wenn der Anbieter bis zur Antwort wieder da ist, statt einen zu raten', async () => {
    const bench = agentBench()
    Object.assign(bench.state, { brain: false, stop: 'provider-off' })
    bench.read.mockImplementationOnce(async () => {
      bench.state.brain = true
      bench.runtime.brainChanged()
      return { reason: 'no-window' }
    })
    bench.runtime.environmentOpened(ROOT)
    bench.write('m1')
    await settle()
    expect(bench.replies.map(({ text }) => text)).toEqual([replies.unavailable('provider-off')])
  })

  /** Ein Lauf mit zufälligen Gründen, Chats und vielleicht einem Neustart; je Nachricht die Texte, die passen, und ihrer. */
  async function randomRun(next: (below: number) => number) {
    const bench = agentBench()
    const all = [ROOT, WORKTREE, absolutePath('/projects/demo-zwei')]
    const openAll = () => all.forEach((at) => bench.runtime.environmentOpened(at))
    const causes = [
      'signed-out',
      'provider-off',
      'account-off',
      'not-permitted',
      undefined,
      undefined,
      undefined
    ] as const
    const stops = new Map(all.map((at) => [at, causes[next(causes.length)]]))
    for (const [at, stop] of stops) if (stop) bench.state.stops.set(at, stop)
    openAll()
    const asked = Array.from({ length: 6 }, (_, index) => ({ id: `m${index}`, from: all[next(3)]! }))
    for (const { id, from } of asked) bench.write(id, `Frage ${id}`, `c${next(4)}`, from)
    if (next(2)) {
      await settle()
      bench.runtime.dispose()
      bench.restart()
      openAll()
    }
    for (let turn = 0; turn < 8; turn++) {
      await settle()
      for (const { finish } of bench.turns) finish(answer('Gedacht'))
    }
    const texts = new Map(bench.replies.map(({ message, text }) => [message, text]))
    return asked.map(({ id, from }) => {
      const stop = stops.get(from)
      // Ein Gedanke, den der Neustart unterbrach, nennt das.
      return { text: texts.get(id), fits: stop ? [replies.viewAndOffer('Board', stop)] : ['Gedacht', INTERRUPTED] }
    })
  }

  it('gilt für zufällige Mengen von Umgebungen, Chats und Gründen, auch nach einem Neustart mittendrin', async () => {
    let state = 7
    const next = (below: number) => (state = (state * 48_271) % 2_147_483_647) % below
    for (let run = 0; run < 60; run++)
      for (const { text, fits } of await randomRun(next)) expect(fits, `Lauf ${run}`).toContain(text)
  })
})
