import { describe, it, expect, vi } from 'vitest'
import type { PullRequest } from '@src/shared/pull-requests'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { repository } from './native-publish.testutil'

const pr: PullRequest = {
  id: 'test',
  title: 'Titel',
  description: 'Text',
  branch: 'feature/topic',
  base: 'main',
  owner: null,
  stage: 'in-review',
  contextId: null,
  worktree: null,
  github: null,
  merged: false,
  closed: false,
  local: true,
  notes: [],
  blockers: [],
  tickets: [],
  favorite: false,
  approval: null
}
async function setup() {
  const repo = await repository()
  const gh = vi.fn<(args: string[]) => Promise<unknown>>(async () => undefined)
  const port = createPullRequestGit(
    {
      runGit: async (args) => {
        if (args.includes('push')) return { reason: 'failed' }
        try {
          return { ...(await repo.git(args)), exitCode: 0 }
        } catch {
          return { reason: 'failed' }
        }
      }
    },
    gh
  )
  await repo.git(['commit', '-qam', 'Änderung'])
  const info = await port.inspect(repo.cwd, pr)
  if ('reason' in info) throw Error(info.reason)
  const merge = { kind: 'merge', id: pr.id, head: info.value.head, base: info.value.base } as const
  return { ...repo, port, gh, info: info.value, merge }
}

describe('Pull Requests mit echtem Git', () => {
  it.each(['merge', 'squash'] as const)(
    'prüft den Diff, integriert einmal per %s und lässt die Arbeitskopie in Ruhe',
    async (strategy) => {
      const r = await setup()
      try {
        expect(r.info.diff).toContain('+working')
        expect(r.info.commits).toHaveLength(1)
        const action = { ...r.merge, strategy }
        expect(await r.port.run(r.cwd, pr, action)).toMatchObject({ value: { merged: true } })
        const line = (await r.git(['rev-list', '--parents', '-1', 'main'])).stdout.trim().split(' ')
        expect(line).toHaveLength(strategy === 'merge' ? 3 : 2)
        expect(line[1]).toBe(r.info.base)
        expect(await r.port.run(r.cwd, pr, action)).toMatchObject({ reason: 'stale' })
        expect(r.gh).not.toHaveBeenCalled()
      } finally {
        await r.dispose()
      }
    },
    45000
  )
  it('weist unsichere Namen, geänderte Spitzen und ungesicherte Arbeit zurück', async () => {
    const r = await setup()
    try {
      expect(await r.port.inspect(r.cwd, { ...pr, branch: '--all' })).toEqual({ reason: 'invalid' })
      await r.git(['commit', '--allow-empty', '-qm', 'Neue Spitze'])
      expect(await r.port.run(r.cwd, pr, r.merge)).toEqual({ reason: 'stale' })
      await r.git(['rm', '--', 'name with space.txt'])
      expect(await r.port.inspect(r.cwd, pr)).toMatchObject({ value: { dirty: true } })
    } finally {
      await r.dispose()
    }
  }, 45000)
})
