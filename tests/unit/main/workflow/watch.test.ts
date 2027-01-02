/**
 * Dem Board einer Umgebung folgen (workflow-board/71): die Wächter je Umgebung (`watch.ts`) und die Ströme darüber
 * (`board-feed.ts`), mit echtem Lesen über Dateien im Speicher und einem Wächter von Hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BoardFeed } from '@src/main/ports/board-feed'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { Feed } from '@src/main/ports/feed'
import { createBoardFeeds, followBoard, followUnattended } from '@src/main/workflow'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { applyBoardChange } from '@src/shared/workflow/board-change'
import type { WorkflowSnapshot } from '@src/shared/workflow/model'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { fakeFileWatcher, type FakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'

const ENV = absolutePath('/env')
const OTHER = absolutePath('/env2')
const COLLECT = 120
const CONFIG = '.minimap/workflow.json'
const owner = { kind: 'owner' } as const

const slashed = (path: string): string => path.replace(/[\\]/g, '/')
const ticketOf = (number: string) => `.scratch/alpha/issues/${number}-t.md`
const titled = (title: string) => `# ${title}\n\n**Status:** ready-for-agent\n`
const configOf = (root: string) => JSON.stringify({ version: 1, root })
const template = (name: string) => `---\nname: ${name}\nentries: [ticket]\n---\n\nText\n`

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

interface Options {
  files?: Record<string, string>
  windows?: readonly { page: ReturnType<typeof fakePage>; environment: { path: AbsolutePath; name: string } }[]
  worktrees?: ViewWithChanges[]
  /** Ein Worktree mit eigenen Dateien. */
  copy?: { folder: string; files: EnvironmentFiles }
  watcher?: FakeFileWatcher
}

/** Zwei Ordner im Speicher: `memoryFiles` selbst kennt nur einen und fragt nicht nach der Umgebung. */
const apart = (main: EnvironmentFiles, folder: string, inside: EnvironmentFiles): EnvironmentFiles => {
  const of = (environment: string) => (environment === folder ? inside : main)
  return {
    ...main,
    kind: (environment, ...rest) => of(environment).kind(environment, ...rest),
    list: (environment, ...rest) => of(environment).list(environment, ...rest),
    readText: (environment, ...rest) => of(environment).readText(environment, ...rest),
    resolve: (environment, ...rest) => of(environment).resolve(environment, ...rest)
  }
}

function setup({ files = {}, windows = [], worktrees, copy, watcher = fakeFileWatcher() }: Options = {}) {
  const memory = memoryFiles({ [ticketOf('01')]: titled('01: eins'), ...files })
  const parts = boardParts(copy ? apart(memory, copy.folder, copy.files) : memory, windows, worktrees, watcher)
  const feedsOf = createBoardFeeds(parts)
  async function put(path: string, text: string): Promise<void> {
    await memory.makeFolder(ENV, entryPath(path.slice(0, path.lastIndexOf('/'))), { parents: true })
    const written = await memory.writeText(ENV, entryPath(path), text, 'any')
    if ('reason' in written) throw new Error(written.reason)
  }
  const live = () => watcher.watches.filter(({ closed }) => !closed).map(({ root }) => slashed(root))
  return { parts, watcher, feedsOf, put, live }
}

/** Liest wie das Tor: erst anmelden, dann den Stand. */
async function reading<Value, Change>(feed: Feed<Value, Change>) {
  const seqs: number[] = []
  const changes: Change[] = []
  const ended = vi.fn()
  feed.onEnd(ended)
  const listening = feed.subscribe(({ seq, value }) => {
    seqs.push(seq)
    changes.push(value)
  })
  const first = feed.snapshot()
  await vi.advanceTimersByTimeAsync(0)
  const { seq, value } = await first
  seqs.unshift(seq)
  // Der Abgleich nach `ready` gehört noch zum Start.
  await vi.advanceTimersByTimeAsync(COLLECT)
  return { value, seqs, changes, ended, stop: () => listening.dispose() }
}

/** Alle Stände des Boards nacheinander, aus Stand und Änderungen zusammengesetzt. */
async function board(feeds: BoardFeed, feature?: string) {
  const read = await reading(feeds.board(feature))
  return {
    ...read,
    states: () => {
      const all: WorkflowSnapshot[] = [read.value]
      for (const change of read.changes) all.push(applyBoardChange(all.at(-1)!, change))
      return all
    }
  }
}
const titles = ({ tickets }: WorkflowSnapshot) => tickets.map(({ title }) => title)

describe('das Board als Strom', () => {
  it('holt ein Ticket zwischen erster Lesung und Bereitschaft des Wächters genau einmal nach', async () => {
    const { feedsOf, watcher, put } = setup({ watcher: fakeFileWatcher({ ready: false }) })
    const { states } = await board(feedsOf(ENV).for(owner))
    await put(ticketOf('02'), titled('02: Ziel'))
    watcher.at('/env/.scratch')!.emit({ kind: 'ready' })
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(states().map(titles)).toEqual([['eins'], ['eins', 'Ziel']])
    watcher.at('/env/.scratch')!.touch()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(states()).toHaveLength(2)
  })

  it('meldet nach einer Änderung nur, was sich änderte, mit steigender Folge, und schweigt bei gleichem Stand', async () => {
    const { feedsOf, watcher, put } = setup({ files: { [ticketOf('02')]: titled('02: zwei') } })
    const { changes, seqs } = await board(feedsOf(ENV).for(owner))
    watcher.at('/env/.scratch')!.touch()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(changes).toEqual([])
    await put(ticketOf('02'), titled('02: neu'))
    watcher.at('/env/.scratch')!.touch()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(changes).toMatchObject([{ features: { changed: [] }, tickets: { changed: [{ title: 'neu' }] } }])
    expect(changes[0]!.tickets.order).toBeUndefined()
    expect(seqs).toEqual([1, 2])
  })

  it('liest nach einem eigenen Schreiben gleich neu, auch auf Bitte eines Fensters', async () => {
    const page = fakePage(1)
    const { feedsOf, parts, put } = setup({ windows: [{ page, environment: { path: ENV, name: '' } }] })
    const { states } = await board(feedsOf(ENV).for(owner))
    await put(ticketOf('02'), titled('02: zwei'))
    parts.board.watch.refresh(ENV)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(titles(states().at(-1)!)).toEqual(['eins', 'zwei'])
    await put(ticketOf('03'), titled('03: drei'))
    parts.board.watch.refreshWorkflow(page)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(titles(states().at(-1)!)).toEqual(['eins', 'zwei', 'drei'])
  })

  it('beobachtet einen fehlenden Basisordner an seiner Stelle und liest erst neu, wenn der Wächter ihn meldet', async () => {
    const { feedsOf, watcher, put } = setup({ files: { [CONFIG]: configOf('plan') } })
    const { states } = await board(feedsOf(ENV).for(owner))
    expect(states()).toMatchObject([{ problem: 'missing' }])
    await put('plan/alpha/issues/01-t.md', titled('01: da'))
    await vi.advanceTimersByTimeAsync(5_000)
    expect(states()).toHaveLength(1)
    watcher.at('/env/plan')!.rescan()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(titles(states().at(-1)!)).toEqual(['da'])
  })

  it('mit `feature` nur dieses, auch bevor es entsteht', async () => {
    const { feedsOf, parts, put } = setup()
    const { states } = await board(feedsOf(ENV).for(owner), 'beta')
    expect(states()).toMatchObject([{ features: [], tickets: [] }])
    await put('.scratch/beta/issues/07-t.md', titled('07: spät'))
    parts.board.watch.refresh(ENV)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(states().at(-1)).toMatchObject({ features: [{ id: 'beta' }], tickets: [{ title: 'spät' }] })
  })
})

describe('die Wächter gehören der Umgebung (E126)', () => {
  it('zwei Zuhörer teilen sie; meldet sich einer ab, bekommt der andere weiter Änderungen', async () => {
    const { feedsOf, watcher, put, live } = setup()
    const service = feedsOf(ENV)
    const first = await board(service.for(owner))
    const second = await board(service.for({ kind: 'external' }))
    expect(live().filter((root) => root === '/env/.scratch')).toHaveLength(1)
    first.stop()
    await put(ticketOf('02'), titled('02: zwei'))
    watcher.at('/env/.scratch')!.touch()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(first.changes).toEqual([])
    expect(second.changes).toHaveLength(1)
    second.stop()
    expect(live()).toEqual([])
  })

  it('endet die Umgebung, erfahren es alle Ströme, und kein Wächter bleibt', async () => {
    const { feedsOf, live } = setup()
    const service = feedsOf(ENV)
    const feeds = service.for(owner)
    const open = [await board(feeds), await reading(feeds.config()), await reading(feeds.templates())]
    expect(live()).toEqual(expect.arrayContaining(['/env/.scratch', `/env/${CONFIG}`, '/env/.minimap/templates']))
    service.dispose!()
    for (const { ended } of open) expect(ended).toHaveBeenCalledOnce()
    expect(live()).toEqual([])
    const late = vi.fn()
    feeds.config().onEnd(late)
    expect(late).toHaveBeenCalledOnce()
  })
})

describe('Konfiguration (workflow-board/41)', () => {
  it('meldet eine Änderung von außen gesammelt, je Zuhörer einmal', async () => {
    const { feedsOf, watcher, put } = setup()
    const { value, changes } = await reading(feedsOf(ENV).for(owner).config())
    expect(value).toMatchObject({ source: 'local' })
    await put(CONFIG, configOf('.scratch'))
    const config = watcher.at(`/env/${CONFIG}`)!
    config.touch()
    config.touch()
    await vi.advanceTimersByTimeAsync(COLLECT - 1)
    expect(changes).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(changes).toMatchObject([{ source: 'repo' }])
  })

  it('holt nach, was sich zwischen dem ersten Lesen und der Bereitschaft des Wächters änderte, auch den Basisordner', async () => {
    const { feedsOf, parts, watcher, put } = setup({ watcher: fakeFileWatcher({ ready: false }) })
    const moved = vi.fn()
    parts.board.watch.onRoot(ENV, moved)
    const { changes } = await reading(feedsOf(ENV).for(owner).config())
    await put(CONFIG, configOf('plan'))
    watcher.at(`/env/${CONFIG}`)!.emit({ kind: 'ready' })
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(changes).toMatchObject([{ source: 'repo', config: { root: 'plan' } }])
    expect(moved.mock.calls).toEqual([['plan']])
  })

  it('nach eigenem Schreiben erfährt es nur die eigene Umgebung, auch bei der lokalen Konfiguration', async () => {
    const { feedsOf, parts } = setup()
    const here = await reading(feedsOf(ENV).for(owner).config())
    const there = await reading(feedsOf(OTHER).for(owner).config())
    parts.boardConfig.save(ENV, { ...here.value.config, root: 'plan' })
    parts.board.watch.configChanged(ENV)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(here.changes).toMatchObject([{ config: { root: 'plan' } }])
    expect(there.changes).toEqual([])
  })

  it('wechselt der Basisordner, zieht das Board um; die Konfiguration bleibt mit demselben Wächter beobachtet', async () => {
    const { feedsOf, watcher, put, live } = setup({ files: { 'plan/beta/issues/01-t.md': titled('01: Plan') } })
    const { states, seqs } = await board(feedsOf(ENV).for(owner))
    const config = watcher.at(`/env/${CONFIG}`)!
    await put(CONFIG, configOf('plan'))
    config.touch()
    await vi.advanceTimersByTimeAsync(2 * COLLECT)
    expect(states().map(titles)).toEqual([['eins'], ['Plan']])
    expect(seqs).toEqual([1, 2])
    expect(config.closed).toBe(false)
    expect(live()).toContain('/env/plan')
    expect(live()).not.toContain('/env/.scratch')
  })

  it('ohne Fenster und ohne Leser des Boards erfährt ein Zuhörer den neuen Basisordner (releases/14)', async () => {
    const { parts, watcher, put, live } = setup()
    const heard = vi.fn()
    const listening = parts.board.watch.onRoot(ENV, heard)
    await vi.advanceTimersByTimeAsync(0)
    expect(heard).not.toHaveBeenCalled()
    await put(CONFIG, configOf('plan'))
    watcher.at(`/env/${CONFIG}`)!.touch()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(heard.mock.calls).toEqual([['plan']])
    listening.dispose()
    expect(live()).toEqual([])
  })
})

describe('Session-Vorlagen (session-templates/03)', () => {
  const LOCAL = '/profil/templates'

  it('beobachtet den lokalen Ordner einmal für alle Umgebungen (performance/01) und meldet je Umgebung', async () => {
    const { feedsOf, parts, watcher, live } = setup({ files: { '.minimap/templates/a.md': template('A') } })
    const here = await reading(feedsOf(ENV).for(owner).templates())
    const there = await reading(feedsOf(OTHER).for(owner).templates())
    expect(here.value).toMatchObject({ repo: [{ id: 'a', name: 'A' }], local: [], invalid: [] })
    expect(live().filter((root) => root === LOCAL)).toHaveLength(1)
    expect(live().filter((root) => root.endsWith('.minimap/templates'))).toHaveLength(2)
    const heard = [vi.fn(), vi.fn()]
    parts.board.watch.onTemplates(ENV, heard[0]!)
    parts.board.watch.onTemplates(OTHER, heard[1]!)
    parts.board.watch.templatesChanged('repo', ENV)
    expect(heard.map((one) => one.mock.calls.length)).toEqual([1, 0])
    parts.board.watch.templatesChanged('local', ENV)
    expect(heard.map((one) => one.mock.calls.length)).toEqual([2, 1])
    here.stop()
    there.stop()
    expect(watcher.at(LOCAL)).toBeDefined()
  })

  it('holt eine Datei nach, die vor der Bereitschaft des Wächters entstand', async () => {
    const { feedsOf, watcher, put } = setup({ watcher: fakeFileWatcher({ ready: false }) })
    const { changes } = await reading(feedsOf(ENV).for(owner).templates())
    await put('.minimap/templates/b.md', template('B'))
    watcher.at('/env/.minimap/templates')!.emit({ kind: 'ready' })
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(changes).toMatchObject([{ repo: [{ name: 'B' }] }])
  })

  it('meldet eine neue Datei', async () => {
    const { feedsOf, watcher, put } = setup()
    const { changes } = await reading(feedsOf(ENV).for(owner).templates())
    await put('.minimap/templates/b.md', template('B'))
    watcher.at('/env/.minimap/templates')!.touch()
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(changes).toMatchObject([{ repo: [{ name: 'B' }] }])
  })
})

const view = (path: string): ViewWithChanges => ({
  ...{ path, branch: 'minimap/alpha', base: 'main', state: { kind: 'dirty' as const }, since: 0 },
  owner: { kind: 'feature', feature: 'alpha' },
  ...{ changed: [ticketOf('01')], committed: [] }
})

describe('Worktrees (worktree-management/12)', () => {
  it('liest und beobachtet den Basisordner jedes aktiven Worktrees und folgt deren Änderung', async () => {
    const worktrees = [view('/wt/alpha')]
    const files = memoryFiles({ [ticketOf('01')]: titled('01: im Worktree') })
    const { feedsOf, parts, watcher } = setup({ worktrees, copy: { folder: '/wt/alpha', files } })
    const { states } = await board(feedsOf(ENV).for(owner))
    const copy = watcher.at('/wt/alpha/.scratch')!
    expect(copy.rule).toEqual({ depth: 2 })
    // Getrennt vom Wächter des Hauptordners, sonst stockt die App, wenn Worktrees verschwinden (performance/17).
    expect(watcher.anchored).toEqual(['/wt/alpha'])
    expect(titles(states()[0]!)).toEqual(['im Worktree'])
    worktrees.length = 0
    parts.board.watch.worktreesChanged(OTHER)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(states()).toHaveLength(1)
    parts.board.watch.worktreesChanged(ENV)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(copy.closed).toBe(true)
    expect(watcher.anchored).toEqual([])
    expect(titles(states().at(-1)!)).toEqual(['eins'])
  })
})

describe('onSnapshot: der Stand einer offenen Umgebung für andere Teile', () => {
  const windowOn = (id: number, path: AbsolutePath) => ({ page: fakePage(id), environment: { path, name: '' } })

  function listening(windows: ReturnType<typeof windowOn>[]) {
    const world = setup({ windows })
    const heard: [AbsolutePath, string[]][] = []
    world.parts.board.watch.onSnapshot((environment, snapshot) => heard.push([environment, titles(snapshot)]))
    const change = async (number: string, title: string) => {
      heard.length = 0
      await world.put(ticketOf(number), titled(`${number}: ${title}`))
      world.parts.board.watch.refresh(ENV)
      await vi.advanceTimersByTimeAsync(COLLECT)
    }
    return { ...world, heard, change }
  }

  it('nennt mit Fenstern jeden neuen Stand einmal, auch wenn zwei lesen; ein Agent zählt nicht', async () => {
    const { feedsOf, heard, change } = listening([windowOn(1, ENV), windowOn(2, ENV), windowOn(3, OTHER)])
    const service = feedsOf(ENV)
    const agent = await board(service.for({ kind: 'external' }))
    expect(heard).toEqual([])
    const first = await board(service.for(owner))
    await board(service.for(owner))
    await change('02', 'zwei')
    expect(heard).toEqual([[ENV, ['eins', 'zwei']]])
    // Geht der erste Leser, meldet der zweite weiter.
    first.stop()
    await change('03', 'drei')
    expect(heard).toEqual([[ENV, ['eins', 'zwei', 'drei']]])
    agent.stop()
  })

  it('schließt das Fenster, bevor seine Seite dem Board folgt, liest die Umgebung trotzdem weiter', async () => {
    const windows = [windowOn(1, ENV)]
    const { feedsOf, heard, change, parts } = listening(windows)
    feedsOf(ENV)
    const following = followUnattended(parts, ENV)
    windows.length = 0
    await vi.advanceTimersByTimeAsync(COLLECT)
    heard.length = 0
    await change('02', 'zwei')
    expect(heard).toEqual([[ENV, ['eins', 'zwei']]])
    following.dispose()
  })

  it('ohne Fenster liest es selbst; es ruht, solange eines liest, und endet mit der Umgebung', async () => {
    const windows: ReturnType<typeof windowOn>[] = []
    const { feedsOf, heard, change, live, parts } = listening(windows)
    const service = feedsOf(ENV)
    const following = followUnattended(parts, ENV)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(heard).toEqual([[ENV, ['eins']]])
    await change('02', 'zwei')
    expect(heard).toEqual([[ENV, ['eins', 'zwei']]])
    windows.push(windowOn(1, ENV))
    const window = await board(service.for(owner))
    await change('03', 'drei')
    expect(heard).toEqual([[ENV, ['eins', 'zwei', 'drei']]])
    windows.length = 0
    window.stop()
    await vi.advanceTimersByTimeAsync(COLLECT)
    await change('04', 'vier')
    expect(heard).toEqual([[ENV, ['eins', 'zwei', 'drei', 'vier']]])
    following.dispose()
    expect(live()).toEqual([])
  })

  describe('bevor die Worktrees bekannt sind (workflow-board/77)', () => {
    /** `look` beendet den ersten Blick; danach gilt der Worktree mit `title`, ohne `title` keiner. */
    function unlooked(title?: string) {
      const worktrees: ViewWithChanges[] = []
      const files = memoryFiles({ [ticketOf('01')]: titled(`01: ${title}`) })
      const windows = [windowOn(1, ENV)]
      const world = setup({ windows, worktrees, copy: { folder: '/wt/alpha', files } })
      const heard: string[][] = []
      world.parts.board.watch.onSnapshot((_environment, snapshot) => heard.push(titles(snapshot)))
      let known = false
      let end = (): void => undefined
      const looked = new Promise<void>((resolve) => (end = resolve))
      Object.assign(world.parts.board.state, { worktreesKnown: () => known, worktreesLooked: () => looked })
      /** Der erste Blick endet, ohne etwas zu sehen. */
      async function fail() {
        end()
        await vi.advanceTimersByTimeAsync(COLLECT)
      }
      async function look() {
        if (title) worktrees.push(view('/wt/alpha'))
        known = true
        end()
        world.parts.board.watch.worktreesChanged(ENV)
        await vi.advanceTimersByTimeAsync(COLLECT)
      }
      return { ...world, windows, heard, look, fail }
    }
    const cases: [string, string | undefined, string[]][] = [
      ['mit abweichendem Ticket im Worktree', 'im Worktree', ['im Worktree']],
      ['ohne Unterschied', undefined, ['eins']]
    ]

    it.each(cases)(
      '%s: Ein Fenster sieht das Board sofort, wer vergleicht, erst den richtigen Stand',
      async (...one) => {
        const [, title, expected] = one
        const { feedsOf, heard, look } = unlooked(title)
        const { value, states } = await board(feedsOf(ENV).for(owner))
        expect(titles(value)).toEqual(['eins'])
        expect(heard).toEqual([])
        await look()
        expect(titles(states().at(-1)!)).toEqual(expected)
        expect(heard).toEqual([expected])
      }
    )

    it.each(cases)('%s: Ohne Fenster liest die Umgebung erst danach', async (_name, title, expected) => {
      const { parts, windows, heard, look } = unlooked(title)
      windows.length = 0
      const following = followUnattended(parts, ENV)
      await vi.advanceTimersByTimeAsync(COLLECT)
      expect(heard).toEqual([])
      await look()
      expect(heard).toEqual([expected])
      following.dispose()
    })

    it.each(cases)('%s: Scheitert der erste Blick, wartet, wer vergleicht, auf den nächsten', async (...one) => {
      const [, title, expected] = one
      const { feedsOf, parts, windows, heard, look, fail } = unlooked(title)
      const errors = vi.spyOn(parts.log, 'error')
      const reader = await board(feedsOf(ENV).for(owner))
      await fail()
      expect(heard).toEqual([])
      reader.stop()
      windows.length = 0
      const following = followUnattended(parts, ENV)
      await vi.advanceTimersByTimeAsync(COLLECT)
      expect(heard).toEqual([])
      expect(errors).toHaveBeenCalledWith(expect.stringContaining('unbekannt'), undefined)
      await look()
      expect(heard).toEqual([expected])
      following.dispose()
    })
  })

  it('folgt der Umgebung auch ohne ihren Dienst, bis es endet (`minimap autopilot`)', async () => {
    const { parts, live, heard } = listening([])
    const following = followBoard(parts, ENV)
    await vi.advanceTimersByTimeAsync(COLLECT)
    expect(heard).toEqual([[ENV, ['eins']]])
    following.dispose()
    expect(live()).toEqual([])
  })
})
