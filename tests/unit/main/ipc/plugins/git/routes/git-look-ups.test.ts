/**
 * Was ein Fenster über Worktrees und Prüfung liest (git/12): durch das Tor, in der Antwortform und mit den Worten von
 * vorher. Die Leseposition bleibt beim Fenster, und auf der Startseite gibt es nichts zu lesen.
 */
import { expect, it, vi } from 'vitest'
import { gitLookUps } from '@src/main/ipc/plugins/git/routes/git-look-ups'
import { routeWorktrees } from '@src/main/ipc/routes/worktrees'
import type { WindowConnection } from '@src/main/ports/connection'
import { worktrees as worktreeArea } from '@src/shared/contract/worktrees'
import { fakePage } from '@tests/fakes/connection'
import { gitOfWorlds, HASH } from '@tests/fakes/git-world'
import { fakeWorktreeFiles } from '@tests/fakes/worktree-files'
import { U } from '@tests/support/agent-api-example'
import { gitWindowOperations } from '@tests/support/git-operations'
import { routeHarness } from '@tests/support/route-harness'

const TREE = `${U}.worktrees/neben`
const page = fakePage(1) as unknown as WindowConnection
const stamp = 'a'.repeat(64)
const version = { path: 'a.ts', source: 'open', stamp } as const
const position = { ...version, scroll: 7, fileMode: false, query: '', filter: 'all', group: 'file' } as const
const scope = { ticket: '.scratch/a/issues/01.md', worktree: TREE }

function setup({ home = false, saved = { accepted: [version], position } as unknown } = {}) {
  const cli = gitOfWorlds((repo) =>
    [U, TREE].includes(repo) ? { path: 'a.ts', text: 'main', worktree: TREE } : undefined
  )
  const files = {
    ...fakeWorktreeFiles([U, TREE]),
    kind: async (path: string) => ([U, TREE, `${U}/.git`].includes(path) ? ('directory' as const) : undefined),
    readText: async () => undefined
  }
  const registry = { environmentOf: () => (home ? null : { name: 'a', path: U }) }
  const reviews = { read: vi.fn(() => saved as never) }
  const operations = gitWindowOperations({ cli, files, reviews }, registry)
  const watch = { announceNextLook: vi.fn() }
  const asked = gitLookUps({ operations, reviews, checkouts: watch, worktrees: watch })
  const route = routeHarness<WindowConnection>((router) =>
    routeWorktrees(router, {
      ...{ worktrees: {}, shell: {}, held: {} },
      ...{ registry, operations }
    } as unknown as Parameters<typeof routeWorktrees>[1])
  )
  return { asked, route }
}

it('die Prüfung kommt mit der Leseposition, ohne Prüfung null, unlesbar mit Grund', async () => {
  expect(await setup().asked.fileReview(scope, page)).toEqual({ accepted: [version], position })
  expect(await setup({ saved: null }).asked.fileReview(scope, page)).toBeNull()
  const unavailable = { reason: 'unavailable' }
  expect(await setup({ saved: unavailable }).asked.fileReview(scope, page)).toEqual(unavailable)
})

it('Gründe heißen im Fenster wie vorher', async () => {
  const { asked, route } = setup()
  const unknown = { ok: false, reason: 'unknown' }
  expect(await asked.worktreeDetails({ path: '/fremd' }, page)).toEqual(unknown)
  expect(await asked.worktreeDiff({ worktree: TREE, comparison: { kind: 'uncommitted' }, path: 'b.ts' }, page)).toEqual(
    { ok: false, reason: 'unlisted' }
  )
  expect(await asked.reviewDiff({ path: '/fremd', file: 'a.ts', source: 'open' }, page)).toEqual({
    reason: 'unknown-worktree'
  })
  expect(await route.call(worktreeArea.worktreeCommit, { worktree: '/fremd', hash: HASH }, page)).toEqual(unknown)
  expect(await route.call(worktreeArea.worktreeCommit, { worktree: TREE, hash: HASH }, page)).toMatchObject({
    ...{ ok: true, fileCount: 1 }
  })
  expect(await route.call(worktreeArea.removeEntriesPreview, undefined, page)).toEqual({ ok: true, entries: [] })
})

it('auf der Startseite antwortet jeder Eintrag wie ohne Umgebung', async () => {
  const { asked, route } = setup({ home: true })
  const unknown = { ok: false, reason: 'unknown' }
  expect(await asked.fileReview(scope, page)).toBeNull()
  expect(await asked.setupApproval(undefined, page)).toEqual({})
  expect(await asked.markdownHead('a.md', page)).toEqual({ reason: 'noRepository' })
  expect(await asked.worktreeText({ path: TREE, file: 'a.ts', source: 'open' }, page)).toEqual({
    reason: 'unknown-worktree'
  })
  expect(await asked.worktreeDetails({ path: null }, page)).toEqual(unknown)
  expect(await route.call(worktreeArea.cleanUpPreview, { path: TREE }, page)).toEqual(unknown)
  expect(await route.call(worktreeArea.removeEntriesPreview, undefined, page)).toEqual(unknown)
})
