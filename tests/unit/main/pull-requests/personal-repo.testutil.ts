import { gitCliOn } from '@src/main/adapters/git-cli/git-cli'
import { gitEnvironment, spawnGit } from '@src/main/adapters/platform/git-launch'
import { createNativeFolders } from '@src/main/git/native-folders'
import { linkedFolders } from '@src/main/git/worktree-list'
import { pathPlatformFor } from '@src/shared/path-containment'
import { execFile } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { vi } from 'vitest'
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
export const runGit: HostPlatform['runGit'] = (args, { cwd, timeoutMs }) =>
  spawnGit('git', args, { cwd, timeoutMs, env: gitEnvironment(process.env) })
export function ok<T>(reply: PrResult<T>): T {
  if ('reason' in reply) throw Error(reply.reason)
  return reply.value
}
export async function repo(path: string, busy: () => boolean = () => false) {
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
  const platform = pathPlatformFor(process.platform)
  const cli = gitCliOn({ runGit })
  git.nativeFolders = createNativeFolders({
    platform,
    realPath: nodeGitFiles.realPath,
    directoryId: nodeGitFiles.directoryId,
    linked: (root) => linkedFolders(root, { cli, files: nodeGitFiles, platform }),
    occupied: async () => () => (busy() ? 'blocked' : false),
    reserve: () => ({ dispose: vi.fn() })
  })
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
    files: { ...environmentFiles },
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    workContexts,
    ports: {
      prPersonalGit,
      pullRequestGit: {
        inspect: unavailable,
        run: unavailable,
        sync: unavailable,
        watched: unavailable,
        claims: unavailable,
        fastlane: unavailable
      }
    }
  }
  const service = createPullRequests(parts)
  return { root, parts, run, folders, ensure: () => ensurePersonal(parts, root, service) }
}
