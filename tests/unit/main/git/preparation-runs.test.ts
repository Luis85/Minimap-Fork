/** „Vorbereiten“ als Lauf der Umgebung (git/11): Kennung vom Kern, Schritte und Abbruch ohne Fenster, Ende mit der Umgebung. */
import { expect, it, vi } from 'vitest'
import { createPreparationRuns } from '@src/main/git/preparation-runs'
import { createPrepareAgain } from '@src/main/git/prepare-again'
import type { WorktreeActivity } from '@src/main/git/worktree-holds'
import { absolutePath } from '@src/shared/brands'
import type { PrepareResult } from '@src/shared/git/worktree-preparation'
import { deferred } from '@tests/support/deferred'
import { fakeWorktreeFiles } from '@tests/fakes/worktree-files'

const repo = absolutePath('/repo')
const other = absolutePath('/anders')
const A = '/repo.worktrees/a'
const B = '/repo.worktrees/b'
const C = '/anders.worktrees/c'

/** Kopiert, führt dann einen Befehl aus, der bis `finish` oder zum Abbruch läuft. */
function setup(allowed?: (environment: string, folder: string, provider?: string) => boolean) {
  const commands: ReturnType<typeof deferred<void>>[] = []
  const markPrepared = vi.fn()
  const prepareAgain = createPrepareAgain({
    worktrees: {
      rootsOf: (environment) => (environment === repo ? [A, B] : [C]),
      isPrepared: () => false,
      markPrepared,
      agentWorktreeOf: async () => ({ name: 'a', branch: 'minimap/a', base: 'main', portBase: 4100 })
    },
    async prepare(_environment, _path, _worktree, { phase, signal }): Promise<PrepareResult> {
      phase('copying')
      await Promise.resolve()
      phase('setup')
      const command = deferred<void>()
      commands.push(command)
      signal?.addEventListener('abort', () => command.resolve())
      await command.promise
      return signal?.aborted ? { ok: false, step: 'copy', cancelled: true } : { ok: true }
    },
    files: fakeWorktreeFiles([A, B, C]),
    platform: 'posix'
  })
  const activity: WorktreeActivity = {
    sessions: { environmentSessions: async () => [] },
    terminals: {
      isStartingIn: () => false,
      isResuming: () => false,
      directTerminalsIn: () => [],
      shellFolders: () => []
    },
    end: async () => 'ended' as const
  }
  const runs = createPreparationRuns({ prepareAgain, activity, allowed, platform: 'posix' })
  const running = (count: number) => vi.waitFor(() => expect(commands).toHaveLength(count))
  return { runs, commands, markPrepared, prepareAgain, running }
}

it('je Worktree höchstens eine, jede unter ihrer Kennung; ein anderer Worktree läuft daneben', async () => {
  const { runs, commands, markPrepared, running } = setup()
  const first = runs.start(repo, A)
  const second = runs.start(repo, A)
  expect(second.id).not.toBe(first.id)
  expect(await second.done).toEqual({ ok: false, reason: 'busy' })
  const beside = runs.start(repo, B)
  await running(2)
  commands.forEach((command) => command.resolve())
  expect([await first.done, await beside.done]).toEqual([{ ok: true }, { ok: true }])
  expect(markPrepared.mock.calls.map(([, path]) => path)).toEqual([A, B])
})

it('die Schritte sind ohne Fenster lesbar, auch für jemanden, der später kommt', async () => {
  const { runs, commands, running } = setup()
  const { id, done } = runs.start(repo, A)
  const seen: string[] = []
  expect(runs.follow(repo, id, (step) => seen.push(step))?.steps).toEqual([])
  await running(1)
  expect(seen).toEqual(['copying', 'setup'])
  expect(runs.follow(repo, id, vi.fn())?.steps).toEqual(['copying', 'setup'])
  expect(runs.follow(other, id, vi.fn())).toBeUndefined()
  commands[0]!.resolve()
  await done
  expect(runs.follow(repo, id, vi.fn())).toBeUndefined()
})

it('abbrechen kann jeder mit Umgebung und Kennung; bis dahin hält sie den Worktree', async () => {
  const { runs, prepareAgain, markPrepared, running } = setup()
  const { id, done } = runs.start(repo, A)
  await running(1)
  runs.cancel(other, id)
  runs.cancel(repo, 'fremd')
  expect(prepareAgain.isPreparing(A)).toBe(true)
  runs.cancel(repo, id)
  expect(await done).toEqual({ ok: false, reason: 'cancelled' })
  expect(prepareAgain.isPreparing(A)).toBe(false)
  expect(markPrepared).not.toHaveBeenCalled()
})

it('ob sie darf, entscheiden Umgebung, Worktree und Anbieter, vor dem ersten Schritt', async () => {
  const allowed = vi.fn(() => false)
  const { runs, commands } = setup(allowed)
  expect(await runs.start(repo, A).done).toEqual({ ok: false, reason: 'denied' })
  expect(allowed).toHaveBeenLastCalledWith(repo, A, undefined)
  const chat = { providerId: 'claude', branch: 'minimap/a' }
  expect(await runs.start(repo, A, { chat }).done).toEqual({ ok: false, reason: 'denied' })
  expect(allowed).toHaveBeenLastCalledWith(repo, A, 'claude')
  allowed.mockReturnValue(true)
  expect(await runs.start(repo, C).done).toEqual({ ok: false, reason: 'unknown' })
  expect(commands).toEqual([])
})

it('endet die Umgebung in der Phase setup, bricht sie ab, eine andere läuft weiter', async () => {
  const { runs, commands, running } = setup()
  const here = runs.start(repo, A)
  const there = runs.start(other, C)
  await running(2)
  runs.environmentClosed(repo)
  expect(await here.done).toEqual({ ok: false, reason: 'cancelled' })
  commands.forEach((command) => command.resolve())
  expect(await there.done).toEqual({ ok: true })
  const last = runs.start(repo, A)
  await running(3)
  runs.dispose()
  expect(await last.done).toEqual({ ok: false, reason: 'cancelled' })
})
