/**
 * Mit echtem Git, echten Ordnern und dem echten Wächter (remote-control/313): Wer dem Board folgt, sieht nach jeder
 * Änderung dasselbe wie jemand, der alles frisch liest. Auch wenn ein Worktree den Branch wechselt, sein Basisordner
 * verschwindet oder er selbst entsteht und geht.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { chokidarFileWatcher, realPathOf } from '@src/main/adapters/chokidar/file-watcher'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createWatchHubs } from '@src/main/environment'
import { createBoardFeeds } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts } from '@tests/fakes/agent-board'
import { realGitRepo } from '../git/real-git'

const SLOW = { timeout: 10_000, interval: 50 }
const text = (title: string) => `# ${title}\n\n**Status:** ready-for-agent\n`

const view = (path: string): ViewWithChanges => ({
  ...{ path, branch: 'b', base: 'main', owner: { kind: 'none' }, state: { kind: 'clean' }, since: 0 }
})

function put(folder: string, name: string, title: string): void {
  mkdirSync(join(folder, '.scratch/bau/issues'), { recursive: true })
  writeFileSync(join(folder, `.scratch/bau/issues/${name}.md`), text(title))
}

it('zeigt nach jeder Änderung denselben Stand wie ein frisches Lesen', async () => {
  const { repo, git } = await realGitRepo()
  const environment = absolutePath(repo)
  const commit = async (at: string, message: string) => {
    await git('-C', at, 'add', '-A')
    await git('-C', at, '-c', 'user.name=a', '-c', 'user.email=a@b.c', 'commit', '-m', message)
  }
  put(repo, '01-a', '01: haupt')
  await commit(repo, 'Start')
  const folders = ['eins', 'zwei', 'drei'].map((name) => `${repo}.worktrees/${name}`)
  for (const folder of folders) await git('worktree', 'add', '-b', folder.slice(-4), folder)
  const [one, two, three] = folders as [string, string, string]

  const views = [one, two].map(view)
  const watcher = createWatchHubs({ watcher: chokidarFileWatcher({ checkMs: 100 }), realpath: realPathOf })
  const parts = boardParts(environmentFiles, [], views, watcher)
  const feed = createBoardFeeds(parts)(environment).for({ kind: 'owner' }).board()
  const listening = feed.subscribe(() => {})
  onTestFinished(() => listening.dispose())
  await feed.snapshot()

  const titles = async () => (await feed.snapshot()).value.tickets.map(({ title }) => title).toSorted()
  async function shows(...expected: string[]): Promise<void> {
    await vi.waitFor(async () => expect(await titles()).toEqual(expected), SLOW)
    const fresh = await parts.board.read(environment, '.scratch')
    expect(fresh.tickets.map(({ title }) => title).toSorted()).toEqual(expected)
  }
  const worktrees = (...paths: string[]) => {
    views.splice(0, views.length, ...paths.map(view))
    parts.board.watch.worktreesChanged(environment)
  }

  put(one, '02-b', '02: neu')
  await shows('haupt', 'neu')
  put(one, '02-b', '02: geändert')
  await shows('geändert', 'haupt')

  // Der Branch wechselt: Die Datei geht und kommt mit anderem Inhalt wieder.
  await commit(one, 'Zweites Ticket')
  await git('-C', one, 'switch', '-c', 'anders', 'HEAD~1')
  await shows('haupt')
  put(one, '02-b', '02: anderer Branch')
  await commit(one, 'Anders')
  await shows('anderer Branch', 'haupt')
  await git('-C', one, 'switch', '-')
  await shows('geändert', 'haupt')

  // Der ganze Basisordner verschwindet und kommt wieder.
  rmSync(join(one, '.scratch'), { recursive: true })
  await shows('haupt')
  await git('-C', one, 'restore', '.')
  await shows('geändert', 'haupt')

  // Ein Worktree kommt dazu, einer geht und entsteht am selben Ort neu.
  put(three, '03-c', '03: dritter')
  worktrees(one, two, three)
  await shows('dritter', 'geändert', 'haupt')
  worktrees(two, three)
  await shows('dritter', 'haupt')
  await git('worktree', 'remove', '--force', one)
  await git('worktree', 'add', one, 'anders')
  worktrees(one, two, three)
  await shows('anderer Branch', 'dritter', 'haupt')

  // Viele Änderungen kurz nacheinander in mehreren Ordnern.
  for (let round = 0; round < 40; round++) {
    put([one, two, three][round % 3]!, `1${round % 5}-x`, `1${round % 5}: Runde ${round}`)
    if (round % 7 === 0) await new Promise((resolve) => setTimeout(resolve, 60))
  }
  await vi.waitFor(async () => {
    const fresh = await parts.board.read(environment, '.scratch')
    expect((await feed.snapshot()).value.tickets).toEqual(fresh.tickets)
    expect(fresh.tickets.length).toBeGreaterThan(5)
  }, SLOW)
}, 60_000)
