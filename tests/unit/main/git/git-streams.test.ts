/**
 * Die Ströme `git.watch-branch`, `git.watch-checkout` und `git.watch-worktrees` am Tor (git/12): erst der Stand, dann jede
 * Änderung, für zwei Abonnenten mit einem Wächter. Endet die Umgebung, enden sie, und kein Zeitgeber bleibt.
 */
import { noCredentials } from '@tests/fakes/no-credentials'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GitFiles } from '@src/main/ports/git-files'
import { gitOfWorlds, type GitWorld } from '@tests/fakes/git-world'
import { gitOutput } from '@tests/fakes/git-cli'
import { fakeWorktreeFiles } from '@tests/fakes/worktree-files'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { gateOfGit, worktreeReadings } from '@tests/support/git-operations'
import { readStream } from '@tests/support/stream-reader'

const TREE = `${U}.worktrees/neben`

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
/** So lange braucht der seltenste Blick. */
const look = () => vi.advanceTimersByTimeAsync(25_000)

function setup(dataFolder?: GitFiles['dataFolder']) {
  let head = 'ref: refs/heads/main\n'
  let world: GitWorld = { path: 'a.ts', text: 'main', worktree: TREE }
  const cli = gitOfWorlds((repo) => ([U, TREE].includes(repo) ? world : undefined))
  const files = {
    ...fakeWorktreeFiles([U, TREE]),
    kind: async (path: string) => ([U, TREE, `${U}/.git`].includes(path) ? 'directory' : undefined),
    readText: async (path: string) => (path === `${U}/.git/HEAD` ? head : undefined),
    ...(dataFolder && { dataFolder })
  } as GitFiles
  const readings = worktreeReadings({ cli, files })
  const gate = gateOfGit({ cli, files }, undefined, readings)
  return {
    ...{ cli, gate, readings },
    follow: (operation: string, caller: typeof ownAgent | typeof codex = ownAgent) =>
      readStream((signal) => gate.subscribe({ operation, caller: { ...caller, environment: U }, input: {}, signal })),
    checkOut(branch: string) {
      head = `ref: refs/heads/${branch}\n`
      world = { ...world, text: branch }
    },
    leaveTree() {
      const { worktree: _gone, ...rest } = world
      world = rest
    },
    dirty: (output: string) => (cli.status = async () => gitOutput(output))
  }
}

const HEADER = `# branch.oid ${'a'.repeat(40)}\0# branch.head main\0`

describe('je Strom zwei Abonnenten und ein Wächter', () => {
  it('git.watch-branch', async () => {
    const { follow, checkOut, readings } = setup()
    const branches = vi.spyOn(readings.branches, 'follow')
    const [one, two] = [await follow('git.watch-branch'), await follow('git.watch-branch', codex)]
    await look()
    for (const reader of [one, two]) expect(await reader.next()).toMatchObject({ snapshot: { branch: 'main' } })
    checkOut('neu')
    await look()
    for (const reader of [one, two]) expect(await reader.next()).toMatchObject({ change: { branch: 'neu' } })
    expect(branches).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(1)
    await one.stop()
    expect(vi.getTimerCount()).toBe(1)
    await two.stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('git.watch-checkout', async () => {
    const { follow, dirty, cli } = setup()
    const [one, two] = [await follow('git.watch-checkout'), await follow('git.watch-checkout', codex)]
    await look()
    for (const reader of [one, two])
      expect(await reader.next()).toMatchObject({ snapshot: { checkout: { changes: 1 } } })
    dirty(`${HEADER}? a\0? b\0`)
    await look()
    for (const reader of [one, two]) expect(await reader.next()).toMatchObject({ change: { checkout: { changes: 2 } } })
    expect(cli.statusCalls.length).toBeGreaterThan(0)
    expect(vi.getTimerCount()).toBe(1)
    await one.stop()
    await two.stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('git.watch-worktrees: Liste und ob es hier welche geben kann, in einem Stand nach dem ersten Blick', async () => {
    const { follow, leaveTree } = setup()
    const [one, two] = [await follow('git.watch-worktrees'), await follow('git.watch-worktrees', codex)]
    await look()
    for (const reader of [one, two])
      expect(await reader.next()).toMatchObject({ snapshot: { support: 'git', worktrees: [{ path: TREE }] } })
    leaveTree()
    await look()
    for (const reader of [one, two])
      expect(await reader.next()).toMatchObject({ change: { support: 'git', worktrees: [] } })
    expect(vi.getTimerCount()).toBe(1)
    await one.stop()
    await two.stop()
    expect(vi.getTimerCount()).toBe(0)
  })
})

it('schließt die Umgebung, enden alle ihre Ströme mit einem Grund, und kein Wächter bleibt', async () => {
  const { follow, readings } = setup()
  const readers = [
    await follow('git.watch-branch'),
    await follow('git.watch-checkout', codex),
    await follow('git.watch-worktrees')
  ]
  await look()
  expect(vi.getTimerCount()).toBe(3)
  readings.streams.environmentClosed(U)
  await look()
  for (const reader of readers) expect(reader.elements.at(-1)).toEqual({ reason: 'environment-not-open' })
  expect(vi.getTimerCount()).toBe(0)
  // Öffnet sie wieder, beginnen neue.
  const again = await follow('git.watch-branch')
  await look()
  expect(await again.next()).toMatchObject({ snapshot: { branch: 'main' } })
  await again.stop()
})

it('schließt die Umgebung, während ein Strom noch öffnet, beginnt er nicht mehr', async () => {
  const { gate, readings } = setup()
  const { looked } = readings.worktrees
  readings.worktrees.looked = (environment) => {
    readings.streams.environmentClosed(U)
    return looked(environment)
  }
  const gone = new AbortController()
  const asked = gate.subscribe({ operation: 'git.watch-worktrees', caller: ownAgent, input: {}, signal: gone.signal })
  await look()
  const stream = await asked
  if ('reason' in stream) throw new Error(stream.reason)
  expect((await stream[Symbol.asyncIterator]().next()).value).toEqual({ reason: 'environment-not-open' })
  expect(vi.getTimerCount()).toBe(0)
})

it('sagt Git beim ersten Blick nichts Lesbares, beginnt git.watch-worktrees mit `silent`, das der Reiter als Satz zeigt', async () => {
  const { gate, cli } = setup()
  const { listWorktrees } = cli
  cli.listWorktrees = async () => gitOutput('', 128)
  const gone = new AbortController()
  const asked = gate.subscribe({ operation: 'git.watch-worktrees', caller: ownAgent, input: {}, signal: gone.signal })
  await look()
  const stream = await asked
  if ('reason' in stream) throw new Error(stream.reason)
  const elements = stream[Symbol.asyncIterator]()
  expect((await elements.next()).value).toMatchObject({ snapshot: { support: 'silent', worktrees: [] } })
  // Antwortet Git wieder, kommt die Liste.
  cli.listWorktrees = listWorktrees
  const next = elements.next()
  await vi.advanceTimersByTimeAsync(60_000)
  expect((await next).value).toMatchObject({ change: { support: 'git' } })
  gone.abort()
})

describe('git.watch-checkout für einen Agenten, der nicht jede Datei sieht', () => {
  /** Alles unter `daten/` ist zu. */
  const guarded = () => {
    const isShut = async (_folder: string, path: string) => path.startsWith('daten/')
    return setup({
      ...noCredentials,
      closed: async () => false,
      closedInRepository: isShut,
      closedInRepositoryFolder: async (_folder: string, inside: string) => () => inside === 'daten',
      view: (files: object) => files
    } as unknown as GitFiles['dataFolder'])
  }

  it('zählt aus der Ausgabe des Wächters, ohne ein eigenes git status, das scheitern könnte', async () => {
    const { follow, dirty, cli } = guarded()
    dirty(`${HEADER}? a\0? daten/x\0`)
    const reader = await follow('git.watch-checkout', codex)
    await look()
    expect(await reader.next()).toMatchObject({ snapshot: { checkout: { changes: 1 } } })
    // Nach der Änderung gelingt genau ein Lauf, der des Wächters.
    cli.status = async () => {
      cli.status = async () => gitOutput('', 128)
      return gitOutput(`${HEADER}? a\0? b\0? daten/x\0`)
    }
    await look()
    expect(await reader.next()).toMatchObject({ change: { checkout: { changes: 2 } } })
    await reader.stop()
  })

  it('erfährt eine Änderung auch, wenn die Zahlen des Wächters gleich bleiben', async () => {
    const { follow, dirty, readings } = guarded()
    dirty(`${HEADER}? a\0? daten/x\0`)
    const agent = await follow('git.watch-checkout', codex)
    const whole = vi.fn()
    const following = readings.checkouts.follow(U, whole)
    await look()
    expect(await agent.next()).toMatchObject({ snapshot: { checkout: { changes: 1 } } })
    dirty(`${HEADER}? a\0? b\0`)
    await look()
    expect(await agent.next()).toMatchObject({ change: { checkout: { changes: 2 } } })
    expect(whole).toHaveBeenCalledTimes(1)
    following.dispose()
    await agent.stop()
    expect(vi.getTimerCount()).toBe(0)
  })
})
