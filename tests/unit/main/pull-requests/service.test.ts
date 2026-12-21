import { createGitHubClient } from '@src/main/adapters/github-cli'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { execFile } from 'node:child_process'
import { mkdtemp, mkdir, rm, readFile, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'
import { createPullRequests } from '@src/main/pull-requests'
import { gitCliOn } from '@src/main/adapters/git-cli/git-cli'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { createWorktree } from '@src/main/git/new-worktree'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createWorkContexts } from '@src/main/work-contexts'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import type { HostPlatform } from '@src/main/ports/host-platform'
import type { PrResult } from '@src/shared/pull-requests'

const exec = promisify(execFile)
const runGit: HostPlatform['runGit'] = async (args, options) => {
  try {
    return { ...(await exec('git', [...args], { cwd: options.cwd, windowsHide: true })), exitCode: 0 }
  } catch {
    return { reason: 'failed' }
  }
}
function ok<T>(reply: PrResult<T>): T {
  if ('reason' in reply) throw Error(reply.reason)
  return reply.value
}
async function repo(path: string) {
  const root = absolutePath(join(path, 'main'))
  await mkdir(root)
  const run = (...args: string[]) => exec('git', args, { cwd: root, windowsHide: true })
  await run('init', '-b', 'main')
  await run('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'Start')
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  const context = await workContexts
    .as({ kind: 'user' })
    .create(root, { operationId: crypto.randomUUID(), title: 'Export', entries: [], provenance: { origin: 'user' } })
  if (!('value' in context)) throw Error(context.reason)
  const git = fakeGit()
  const folders = [root]
  git.nativeFolders.list = async () => ({ value: folders.map((path) => ({ key: path, path, busy: false })) })
  git.workflow.listWorktrees = async () => ({ value: (await run('worktree', 'list', '--porcelain')).stdout })
  git.worktrees.create = async (env, request) => {
    const result = await createWorktree(
      env,
      request,
      {
        cli: gitCliOn({ runGit }),
        files: nodeGitFiles,
        platform: pathPlatformFor(process.platform === 'win32' ? 'win32' : 'linux'),
        log: { error: vi.fn() },
        locationOf: async () => join(path, 'copies')
      },
      { remember: vi.fn() }
    )
    if ('path' in result) folders.push(absolutePath(result.path))
    return result
  }
  const { appData } = memoryAppData()
  const parts = {
    git,
    files: environmentFiles,
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    workContexts,
    ports: {
      pullRequestGit: createPullRequestGit(
        { runGit },
        createGitHubClient(async () => undefined)
      )
    }
  }
  return { root, parts, contextId: context.value.id }
}

it('legt im echten Git-Projekt je Branch nur einen Draft an und merkt Rang und persönliche Notizen getrennt', async () => {
  const folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-')))
  try {
    const { root, parts, contextId } = await repo(folder)
    const service = createPullRequests(parts)
    const input = { title: 'CSV', description: 'Umlaute', branch: 'feature/csv', base: 'main', tickets: [], contextId }
    const noDisk = createPullRequests({
      ...parts,
      files: { ...environmentFiles, writeText: async () => ({ reason: 'no-space' }) }
    })
    expect(await noDisk.create(root, input)).toEqual({ reason: 'unavailable' })
    const first = ok(await service.create(root, input))
    expect(first.worktree).toBeTruthy()
    expect(first.github).toBeNull()
    expect(ok(await service.create(root, input)).id).toBe(first.id)
    const other = ok(await service.create(root, { ...input, branch: 'feature/preview' }))
    const before = ok(await service.list(root))
    expect(before.items.map((p) => p.id)).toEqual([first.id, other.id])
    const ranked = ok(await service.change(root, before.revision, { kind: 'rank', ids: [other.id, first.id] }))
    expect(ranked.items.map((p) => p.id)).toEqual([other.id, first.id])
    expect(await service.change(root, before.revision, { kind: 'favorite', id: first.id })).toEqual({ reason: 'stale' })
    const noted = ok(
      await service.change(root, ranked.revision, { kind: 'note', id: first.id, head: 'abc', text: 'Lokal' })
    )
    expect(noted.items[1]?.notes[0]?.text).toBe('Lokal')
    const one = ok(await service.change(root, noted.revision, { kind: 'favorite', id: other.id }))
    const both = ok(await service.change(root, one.revision, { kind: 'favorite', id: first.id }))
    const favorites = ok(
      await service.change(root, both.revision, { kind: 'favorite-order', ids: [first.id, other.id] })
    )
    expect(favorites.favoriteOrder).toEqual([first.id, other.id])
    expect(favorites.items.map((p) => p.id)).toEqual([other.id, first.id])
    const text = await readFile(join(first.worktree!, '.minimap', 'pull-requests', first.id + '.md'), 'utf8')
    expect(text).not.toContain('Lokal')
    expect(text).not.toContain(first.worktree)
    const reopened = ok(await createPullRequests(parts).list(root))
    expect(reopened.items.map((p) => p.id)).toEqual([other.id, first.id])
    expect(ok(await service.inspect(root, first.id)).dirty).toBe(true)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}, 60000)

it('verwendet nur ausdrücklich zugeordnete freie Arbeitskopien für eine vorhandene Quelle', async () => {
  const folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-reuse-')))
  try {
    const { root, parts, contextId } = await repo(folder)
    const service = createPullRequests(parts)
    const input = {
      title: 'Export',
      branch: 'feature/export',
      base: 'main',
      tickets: [],
      description: 'Export',
      contextId,
      reuse: true
    }
    expect(await service.create(root, input)).toEqual({ reason: 'missing' })
    await exec('git', ['checkout', '-b', input.branch], { cwd: root, windowsHide: true })
    expect(await service.create(root, input)).toEqual({ reason: 'forbidden' })
    expect(await parts.workContexts.assign(root, contextId, root)).toMatchObject({ value: true })
    const list = parts.git.nativeFolders.list
    parts.git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'key', busy: true }] })
    expect(await service.create(root, input)).toEqual({ reason: 'busy' })
    parts.git.nativeFolders.list = list
    expect(ok(await service.create(root, input)).worktree).toBe(root)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}, 60000)
