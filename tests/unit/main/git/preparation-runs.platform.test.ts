/**
 * Endet die Umgebung, während ein Befehl der Vorbereitung läuft (git/11), bleibt kein Prozess: weder die Shell noch das
 * Programm darin noch dessen Kind. Mit der echten Shell des Systems.
 */
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { pathPlatform } from '@src/main/adapters/platform'
import { setupShellOn } from '@src/main/adapters/setup-shell/setup-shell'
import { createPreparationRuns } from '@src/main/git/preparation-runs'
import { createPrepareAgain } from '@src/main/git/prepare-again'
import { createWorktreePreparation } from '@src/main/git/prepare-worktree'
import { absolutePath } from '@src/shared/brands'
import { fakeGitCli } from '@tests/fakes/git-cli'

const id = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux'
const alive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ESRCH'
  }
}
/** Ein Programm mit einem Kind; beide nennen ihre Kennung und laufen, bis jemand sie beendet. */
const LONG = `
const { spawn } = require('node:child_process')
const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
require('node:fs').writeFileSync('laufend.json', JSON.stringify([process.pid, child.pid]))
setInterval(() => {}, 1000)
`

it('kein Prozess überlebt die Umgebung', { timeout: 60_000 }, async () => {
  const base = await mkdtemp(join(tmpdir(), 'minimap-vorbereiten-'))
  onTestFinished(() => rm(base, { recursive: true, force: true, maxRetries: 5 }))
  const environment = absolutePath(join(base, 'repo'))
  const worktree = join(base, 'repo.worktrees', 'a')
  for (const folder of [environment, worktree]) await mkdir(folder, { recursive: true })
  await writeFile(join(worktree, 'lang.cjs'), LONG)
  const command = `"${process.execPath}" lang.cjs`
  const preparation = createWorktreePreparation({
    cli: fakeGitCli(),
    files: {
      kind: async () => undefined,
      readConfig: async (file) =>
        file.startsWith(worktree) && file.endsWith('worktree.json')
          ? JSON.stringify({ setup: { windows: [command], posix: [command] } })
          : undefined,
      listFiles: async () => [],
      copyPlainFile: async () => 'copied'
    },
    setup: setupShellOn({ id, shellVariables: async () => ({}) }),
    platform: pathPlatform,
    approvals: { approved: () => true, approve: () => {} }
  })
  const prepareAgain = createPrepareAgain({
    worktrees: {
      rootsOf: () => [worktree],
      isPrepared: () => false,
      markPrepared: () => {},
      agentWorktreeOf: async () => ({ name: 'a', branch: 'minimap/a', base: 'main', portBase: 4100 })
    },
    prepare: preparation.prepare,
    files: { kind: async () => 'directory' },
    platform: pathPlatform
  })
  const activity = {
    sessions: { environmentSessions: async () => [] },
    terminals: {
      isStartingIn: () => false,
      isResuming: () => false,
      directTerminalsIn: () => [],
      shellFolders: () => []
    },
    end: async () => 'ended' as const
  }
  const runs = createPreparationRuns({ prepareAgain, activity, platform: pathPlatform })
  const { id: run, done } = runs.start(environment, worktree)
  const steps: string[] = []
  runs.follow(environment, run, (step) => steps.push(step))
  let pids: number[] = []
  await expect
    .poll(
      async () => {
        const text = await readFile(join(worktree, 'laufend.json'), 'utf8').catch(() => '[]')
        pids = JSON.parse(text || '[]') as number[]
        return pids.filter(alive)
      },
      { timeout: 30_000 }
    )
    .toHaveLength(2)
  expect(steps).toEqual(['copying', 'setup'])
  runs.environmentClosed(environment)
  expect(await done).toMatchObject({ ok: false })
  await expect.poll(() => pids.filter(alive), { timeout: 10_000 }).toEqual([])
})
