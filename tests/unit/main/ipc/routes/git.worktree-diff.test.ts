import { expect, it, vi } from 'vitest'
import { createBranchWatch, createCheckoutWatch } from '@src/main/git'
import { routeGit } from '@src/main/ipc/routes/git'
import { createWindowScopes } from '@src/main/page/window-scope'
import type { Page } from '@src/main/ports/page'
import { absolutePath } from '@src/shared/brands'
import { git } from '@src/shared/contract/git'
import type { WorktreeDiffTarget } from '@src/shared/git/worktree-diff'
import { fakeGitCli } from '@tests/fakes/git-cli'
import { routeHarness } from '@tests/support/route-harness'

type RouteGit = Parameters<typeof routeGit>

/** Die Route mit einer Umgebung je Fenster (oder keiner); `diff` ist die Antwort des Hauptprozesses. */
function setup(environment: string | undefined) {
  const diff = vi.fn(async () => ({ ok: false as const, reason: 'unlisted' as const }))
  const scopes = createWindowScopes(vi.fn())
  const registry = { environmentOf: () => environment && { name: 'repo', path: absolutePath(environment) } }
  const checkouts = createCheckoutWatch()
  const route = routeHarness<Page>((router) =>
    routeGit(
      router,
      { kind: async () => undefined, readText: async () => undefined } as unknown as RouteGit[1],
      fakeGitCli(),
      registry as unknown as RouteGit[3],
      scopes.scopeOf,
      createBranchWatch(checkouts),
      checkouts,
      { worktrees: { diff }, platform: 'posix' } as unknown as RouteGit[7]
    )
  )
  const page = { id: 1 } as unknown as Page
  return { diff, ask: (target: WorktreeDiffTarget) => route.call(git.worktreeDiff, target, page) }
}

const target: WorktreeDiffTarget = {
  worktree: '/repo.worktrees/a',
  comparison: { kind: 'branch' },
  path: 'src/a b.ts'
}

it('worktreeDiff fragt für die Umgebung des Fensters, auch den Hauptordner', async () => {
  const { diff, ask } = setup('/repo')
  expect(await ask(target)).toEqual({ ok: false, reason: 'unlisted' })
  const main: WorktreeDiffTarget = { worktree: null, comparison: { kind: 'uncommitted' }, path: 'a.ts' }
  await ask(main)
  expect(diff.mock.calls).toEqual([
    ['/repo', target],
    ['/repo', main]
  ])
})

it('ohne Umgebung gibt es keinen Diff', async () => {
  const { diff, ask } = setup(undefined)
  expect(await ask(target)).toEqual({ ok: false, reason: 'unknown' })
  expect(diff).not.toHaveBeenCalled()
})

it('nimmt keinen leeren Pfad und keinen unbekannten Vergleich an', async () => {
  const { diff, ask } = setup('/repo')
  await expect(ask({ ...target, path: '' })).rejects.toThrow()
  await expect(ask({ ...target, comparison: { kind: 'commit' } } as never)).rejects.toThrow()
  expect(diff).not.toHaveBeenCalled()
})
