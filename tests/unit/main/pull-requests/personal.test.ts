import { execFile } from 'node:child_process'
import { mkdtemp, mkdir, rm, writeFile, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createPullRequests } from '@src/main/pull-requests'
import { ensurePersonal } from '@src/main/pull-requests/personal'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createWorkContexts } from '@src/main/work-contexts'
import { createPersonalGit } from '@src/main/adapters/git-cli/personal'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { memoryAppData } from '@tests/fakes/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { fakeGit } from '@tests/fakes/git'
import type { HostPlatform } from '@src/main/ports/host-platform'
import type { PrResult } from '@src/shared/pull-requests'
import { parseWorktreeList } from '@src/shared/git/worktree-output'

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
  const run = async (cwd: string, ...args: string[]) =>
    (
      await exec('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], {
        cwd,
        windowsHide: true
      })
    ).stdout
  await run(root, 'init', '-b', 'main')
  await run(root, 'commit', '--allow-empty', '-m', 'Start')
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  const git = fakeGit()
  const folders = async () => parseWorktreeList(await run(root, 'worktree', 'list', '--porcelain')) ?? []
  git.nativeFolders.list = async () => ({
    value: await Promise.all(
      (await folders()).map(async ({ path }) => ({ key: path, path: absolutePath(await realpath(path)), busy: false }))
    )
  })
  git.nativeFolders.claimWriter = async () => ({ value: { dispose: vi.fn() } })
  git.workflow.listWorktrees = async () => ({ value: await run(root, 'worktree', 'list', '--porcelain') })
  const { appData } = memoryAppData()
  const unavailable = async () => ({ reason: 'unavailable' as const })
  const prPersonalGit = createPersonalGit(
    { runGit },
    async () => 'Luisa',
    () => 'local'
  )
  const parts = {
    git,
    files: environmentFiles,
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    workContexts,
    ports: { prPersonalGit, pullRequestGit: { inspect: unavailable, run: unavailable, sync: unavailable } }
  }
  const service = createPullRequests(parts)
  return { root, parts, run, folders, ensure: () => ensurePersonal(parts, root, service) }
}

it('stellt ein persönliches Ziel einmal bereit, zieht nur saubere Kopien vor und schützt eigene Commits', async () => {
  const folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-personal-')))
  try {
    const { root, parts, run, folders, ensure } = await repo(folder)
    const [a, b] = await Promise.all([ensure(), ensure()])
    const first = ok(a)
    expect(ok(b).pr.id).toBe(first.pr.id)
    expect(first.pr).toMatchObject({ branch: 'workspaces/Luisa', base: 'main', github: null })
    const workspace = first.pr.worktree!
    expect(workspace).not.toBe(root)
    expect(await folders()).toHaveLength(2)
    expect((await run(root, 'status', '--porcelain')).trim()).toBe('')
    await run(root, 'commit', '--allow-empty', '-m', 'Neue Basis')
    expect(ok(await ensure()).sync).toBe('advanced')
    expect(ok(await ensure()).sync).toBe('current')
    await run(workspace, 'commit', '--allow-empty', '-m', 'Eigene Arbeit')
    expect(ok(await ensure()).sync).toBe('ahead')
    await run(root, 'commit', '--allow-empty', '-m', 'Weitere Basis')
    const head = await run(workspace, 'rev-parse', 'HEAD')
    expect(ok(await ensure()).sync).toBe('diverged')
    await writeFile(join(workspace, 'untracked.txt'), 'behalten')
    expect(ok(await ensure()).sync).toBe('dirty')
    parts.git.nativeFolders.claimWriter = async () => ({ reason: 'busy' })
    expect(ok(await ensure()).sync).toBe('busy')
    expect(await run(workspace, 'rev-parse', 'HEAD')).toBe(head)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}, 120000)

it('verwendet ohne GitHub einen sicheren lokalen Namen', async () => {
  const adapter = createPersonalGit(
    { runGit },
    async () => undefined,
    () => 'Ada Lovelace'
  )
  expect(await adapter.username()).toBe('Ada-Lovelace')
})
