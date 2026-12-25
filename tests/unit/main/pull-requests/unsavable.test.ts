/**
 * Eine Akte, die sich nicht ohne Verlust schreiben lässt (KIT-27): Die App lehnt ab, bevor sie bei der Plattform oder an
 * den Tickets etwas ändert. Sonst meldete sie `invalid`, obwohl der Pull Request schon angelegt ist.
 */
import { describe, expect, it, vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createPullRequests } from '@src/main/pull-requests'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { createWorkContexts } from '@src/main/work-contexts'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { PrAction, PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { githubOnly } from '@tests/fakes/pull-request-git'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'

const root = absolutePath('/test')
const id = 'pr-csv'
const file = '.minimap/pull-requests/pr-csv.md'
const ticket = '.scratch/a/issues/01-csv.md'
const [head, base] = ['a'.repeat(40), 'b'.repeat(40)]
const github = {
  kind: 'github' as const,
  repository: 'user/repo',
  number: 42,
  url: 'https://github.com/user/repo/pull/42',
  draft: false,
  author: 'ann',
  labels: [],
  head
}
const draft = {
  contextId: 'work',
  title: 'CSV',
  description: 'Export',
  branch: 'feature/csv',
  base: 'main',
  tickets: []
}

async function setup(lines: string, overrides: Partial<PullRequest> = {}) {
  const text = writeRecord({ ...newRecord(id, draft), ...overrides }).replace('\n---\n', `\n${lines}\n---\n`)
  const files = memoryFiles({ [file]: text })
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: `worktree /test\nHEAD ${head}\nbranch refs/heads/main\n\nworktree /pr\nHEAD ${head}\nbranch refs/heads/feature/csv\n\n`
  })
  git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'key', busy: false }] })
  const claimWriter = vi.fn(async () => ({ value: { dispose: () => undefined } }))
  git.nativeFolders.claimWriter = claimWriter
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  workContexts.projectId = async () => ({ value: 'project' })
  const { appData } = memoryAppData()
  const run = vi.fn<PullRequestGit['run']>(async (_root, item) => ({ value: { ...item, platform: github } }))
  const interact = vi.fn<NonNullable<PullRequestGit['interact']>>(async (_root, item, { op }) => ({
    value: { ...item, platform: op === 'unpair' ? null : github }
  }))
  const packageTickets = vi.fn(async () => new Map<string, string>())
  const service = createPullRequests({
    git,
    files,
    workContexts,
    packageTickets,
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    ports: {
      pullRequestGit: {
        ...githubOnly,
        inspect: async () => ({ reason: 'unavailable' }),
        sync: async () => ({ reason: 'unavailable' }),
        fastlane: async () => ({ value: true }),
        run,
        interact
      }
    }
  })
  const change = async (action: PrAction) => {
    const list = await service.list(root)
    if ('reason' in list) throw Error(list.reason)
    expect(list.value.items).toHaveLength(1)
    return service.change(root, list.value.revision, action)
  }
  const now = async () => {
    const read = await files.readText(root, entryPath(file))
    return 'text' in read ? read.text : undefined
  }
  return { text, now, change, run, interact, claimWriter, packageTickets }
}

const version = { repository: github.repository, number: 42, login: 'ann', head }
const actions: [name: string, action: PrAction, paired: boolean][] = [
  ['publish', { kind: 'publish', id, head, base }, false],
  ['koppeln', { kind: 'remote', id, request: { op: 'pair', ...version, base } }, false],
  ['lösen', { kind: 'remote', id, request: { op: 'unpair', ...version } }, true],
  ['Beschreibung holen', { kind: 'remote', id, request: { op: 'pull', ...version, previous: 'x', local: 'y' } }, true],
  [
    'bearbeiten mit Kopie der Tickets',
    { kind: 'edit', id, title: 'Neu', description: '', tickets: [ticket], copyPackageTickets: [ticket] },
    false
  ],
  ['Stufe', { kind: 'stage', id, stage: 'design' }, false],
  ['Blocker', { kind: 'dependencies', id, request: { op: 'blockers', refs: ['#1'] } }, false]
]

describe('Akte, die niemand ohne Verlust schreiben kann', () => {
  it.each(actions)('lehnt ab, bevor etwas geschieht: %s', async (_, action, paired) => {
    const { text, now, change, run, interact, claimWriter, packageTickets } = await setup(
      'eigen: 1\neigen: 2',
      paired ? { platform: github } : {}
    )
    expect(await change(action)).toEqual({ reason: 'invalid' })
    for (const effect of [run, interact, claimWriter, packageTickets]) expect(effect).not.toHaveBeenCalled()
    expect(await now()).toBe(text)
  })

  it.each(actions.slice(0, 2))(
    'lehnt auch ab, wenn erst der neue Block den Kopf zu lang machte: %s',
    async (_, action) => {
      const { text, now, change, run, interact } = await setup(`eigen: ${'x'.repeat(64_950)}`)
      expect(await change(action)).toEqual({ reason: 'invalid' })
      expect(run).not.toHaveBeenCalled()
      expect(interact).not.toHaveBeenCalled()
      expect(await now()).toBe(text)
    }
  )

  it('kopiert keine Tickets, wenn erst der neue Titel den Kopf zu lang machte', async () => {
    const { text, now, change, claimWriter } = await setup(`eigen: ${'x'.repeat(65_000)}`)
    const [, action] = actions[4]!
    expect(await change({ ...action, title: 'T'.repeat(400) } as PrAction)).toEqual({ reason: 'invalid' })
    expect(claimWriter).not.toHaveBeenCalled()
    expect(await now()).toBe(text)
  })

  it('lässt zu, was die Akte nicht schreibt', async () => {
    const { text, now, change, run, interact } = await setup('eigen: 1\neigen: 2', { platform: github })
    expect(await change({ kind: 'push', id, head, base })).toHaveProperty('value')
    const comment = { op: 'comment', ...version, body: 'Test', reply: null } as const
    expect(await change({ kind: 'remote', id, request: comment })).toHaveProperty('value')
    expect(await change({ kind: 'favorite', id })).toHaveProperty('value')
    expect(run).toHaveBeenCalledOnce()
    expect(interact).toHaveBeenCalledOnce()
    expect(await now()).toBe(text)
  })
})
