/** Die Git-Leiste neben einem Worktree, den Git verschweigt (worktree-management/36): kein Branch weg, keiner doppelt. */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createGitActions } from '@src/main/git/git-actions'
import { windowGitRuns } from '@src/main/ipc/plugins/git/routes/window-git-runs'
import type { GitFiles } from '@src/main/ports/git-files'
import { absolutePath } from '@src/shared/brands'
import type { GitAction } from '@src/shared/git/git-actions'
import { fakePtyPort } from '@tests/fakes/pty'
import { hiddenWorktreeRepo } from './hidden-worktree.testutil'

vi.setConfig({ testTimeout: 60_000 })

const REFUSED = { ok: false, reason: 'unreadable-worktree' }
const ACTIONS: [string, GitAction][] = [
  ['branch -d', { kind: 'delete-branch', branch: 'test' }],
  ['branch -D', { kind: 'delete-branch', branch: 'test', force: true }],
  ['switch', { kind: 'switch', branch: 'test' }]
]

type World = Awaited<ReturnType<typeof hiddenWorktreeRepo>>

/** Die Aktionen der Leiste in `folder`, ab Werk dem Hauptordner. */
function bar({ repo, sources }: World, { folder = repo, files = sources.files as GitFiles } = {}) {
  const actions = windowGitRuns(
    createGitActions({
      authorize: async () => ({ dispose: () => undefined }),
      ...{ cli: sources.cli, files, platform: sources.platform, refresh: vi.fn() },
      visible: { pty: fakePtyPort().port, gitTerminal: async () => undefined }
    })
  )
  const caller = { page: 1, requestId: 1, output: vi.fn(), prompt: vi.fn() }
  return { actions, run: (action: GitAction) => actions.run(absolutePath(folder), action, caller) }
}

describe.each(ACTIONS)('%s', (_name, action) => {
  it('lehnt ab, solange Git den Worktree des Branches verschweigt', async () => {
    const world = await hiddenWorktreeRepo()
    const { git, hide, show, branches } = world
    const { run } = bar(world)
    await hide()
    expect(await run(action)).toEqual(REFUSED)
    expect(await branches()).toEqual(['main', 'test'])
    expect((await git('branch', '--show-current')).trim()).toBe('main')
    // Nennt Git ihn, lehnt es selbst ab.
    await show()
    expect(await run(action)).toMatchObject({ ok: false, reason: 'failed' })
    expect(await branches()).toEqual(['main', 'test'])
  })

  it('lehnt ab, solange Git den Worktree nennt, aber nicht seinen Branch', async () => {
    const world = await hiddenWorktreeRepo()
    const back = await world.hideHead('kaputt')
    expect(await bar(world).run(action)).toEqual(REFUSED)
    expect(await world.branches()).toEqual(['main', 'test'])
    await back()
    expect(await bar(world).run(action)).toMatchObject({ ok: false, reason: 'failed' })
  })

  it('geht aus einer vollständigen Liste', async () => {
    const world = await hiddenWorktreeRepo()
    const { git, path, branches } = world
    await git('worktree', 'remove', path)
    expect(await bar(world).run(action)).toEqual({ ok: true })
    const current = (await git('branch', '--show-current')).trim()
    expect([current, await branches()]).toEqual(
      action.kind === 'switch' ? ['test', ['main', 'test']] : ['main', ['main']]
    )
  })

  it('lehnt ab, wenn sich die Liste nicht lesen lässt oder die Dateien nichts sagen', async () => {
    const world = await hiddenWorktreeRepo()
    await world.git('worktree', 'remove', world.path)
    const { namesIn: _names, ...blind } = world.sources.files as GitFiles
    expect(await bar(world, { files: blind }).run(action)).toEqual(REFUSED)
    vi.spyOn(world.cli, 'listWorktrees').mockResolvedValue({ reason: 'timeout' })
    expect(await bar(world).run(action)).toEqual(REFUSED)
    expect(await world.branches()).toEqual(['main', 'test'])
  })
})

it('abgebrochen während der Prüfung: cancelled, ohne den Branch zu löschen', async () => {
  const world = await hiddenWorktreeRepo()
  await world.git('worktree', 'remove', world.path)
  const { actions, run } = bar(world)
  const list = world.cli.listWorktrees.bind(world.cli)
  vi.spyOn(world.cli, 'listWorktrees').mockImplementation(async (repo) => {
    actions.cancel(1, 1)
    return list(repo)
  })
  expect(await run({ kind: 'delete-branch', branch: 'test' })).toEqual({ ok: false, reason: 'cancelled' })
  expect(await world.branches()).toContain('test')
})

it('was Git nicht nach Worktrees fragt, geht neben einem verschwiegenen weiter', async () => {
  const world = await hiddenWorktreeRepo()
  await world.hide()
  await writeFile(join(world.repo, 'neu.txt'), 'neu')
  const { run } = bar(world)
  expect(await run({ kind: 'stage', paths: ['neu.txt'] })).toEqual({ ok: true })
  expect(await run({ kind: 'create-branch', branch: 'frisch' })).toEqual({ ok: true })
})

it('in einem Submodul gehen Wechseln und Löschen weiter: Sein Git-Ordner liegt woanders', async () => {
  const world = await hiddenWorktreeRepo()
  const { git, repo } = world
  await git('-c', 'protocol.file.allow=always', 'submodule', 'add', repo, 'teil')
  const folder = join(repo, 'teil')
  await git('-C', folder, 'branch', 'neben')
  const { run } = bar(world, { folder })
  expect(await run({ kind: 'switch', branch: 'neben' })).toEqual({ ok: true })
  expect(await run({ kind: 'delete-branch', branch: 'main' })).toEqual({ ok: true })
})
