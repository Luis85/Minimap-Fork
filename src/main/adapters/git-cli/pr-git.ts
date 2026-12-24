import type { PrInspection, PullRequest } from '../../../shared/pull-requests'
import type { HostPlatform } from '../../ports/host-platform'
import type { PullRequestGit, PrWrite, PrReply } from '../../ports/pull-request-git'
import { git, ready } from './publish-access'
import type { GitHubClient } from '../../ports/github-client'
import type { PullRequestPlatform } from '../../ports/pull-request-platform'
import { compare, localMerge, paired, remote } from './pr-local'
import { interact } from './pr-interact'

import type { GitCall } from './publish-status'

async function guard<T>(work: () => Promise<PrReply<T>>): Promise<PrReply<T>> {
  try {
    return await work()
  } catch {
    return { reason: 'unavailable' }
  }
}

async function push(
  run: GitCall,
  policy: GitCall,
  env: string,
  { url, repository }: { url: string; repository: string },
  pr: PullRequest,
  action: PrWrite,
  platform: PullRequestPlatform
): Promise<PrReply<PullRequest>> {
  if (!(await ready(policy, env, true))) return { reason: 'forbidden' }
  if ((await run(env, ['remote', 'get-url', '--push', '--all', 'origin']))?.trim() !== url)
    return { reason: 'forbidden' }
  if (!action.login || (await platform.account(repository)) !== action.login) return { reason: 'forbidden' }
  const result = await run(env, [
    '-c',
    'credential.interactive=false',
    '-c',
    'push.autoSetupRemote=false',
    '-c',
    'protocol.allow=never',
    '-c',
    'protocol.https.allow=always',
    '-c',
    'protocol.ssh.allow=always',
    'push',
    '--porcelain',
    '--no-follow-tags',
    '--recurse-submodules=no',
    '--',
    url,
    action.head + ':refs/heads/' + pr.branch
  ])
  return result === undefined ? { reason: 'unavailable' } : { value: pr }
}

export function createPullRequestGit(platform: Pick<HostPlatform, 'runGit'>, gh: GitHubClient): PullRequestGit {
  const run = git(platform)
  const policy = git(platform, true)
  async function inspect(env: string, pr: PullRequest, signal?: AbortSignal): Promise<PrReply<PrInspection>> {
    const local = pr.local && paired(pr) ? await compare(run, env, pr, gh) : undefined
    if (!pr.platform) return localAccount(gh, local)
    const origin = await remote(run, env, gh)
    if (!origin) return local ?? { reason: 'unsupported' }
    return gh.inspect(origin.repository, pr, local && 'value' in local ? local.value : undefined, signal)
  }
  function blocked(pr: PullRequest) {
    return pr.closed || pr.merged
  }
  async function write(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>> {
    if (action.id !== pr.id || !paired(pr)) return { reason: 'invalid' }
    if (blocked(pr)) return { reason: 'blocked' }
    if (!pr.local) return remoteOnly(env, pr, action)
    const fresh = await compare(run, env, pr, gh)
    if ('reason' in fresh) return fresh
    const refusal = inspectWrite(fresh.value, action)
    if (refusal) return refusal
    if (action.kind === 'merge' && !pr.platform) return localMerge(run, policy, env, pr, action)
    return writeOrigin(env, pr, action, fresh.value.repository)
  }
  async function remoteOnly(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>> {
    if (action.kind !== 'merge' || !pr.platform) return { reason: 'forbidden' }
    return writeOrigin(env, pr, action, action.repository)
  }
  async function writeOrigin(
    env: string,
    pr: PullRequest,
    action: PrWrite,
    repository?: string
  ): Promise<PrReply<PullRequest>> {
    const origin = await remote(run, env, gh)
    if (!origin || origin.repository !== action.repository || origin.repository !== repository)
      return { reason: 'forbidden' }
    if (action.kind === 'merge') return gh.merge(origin.repository, pr, action)
    if (pr.platform) return { reason: 'unsupported' }
    if (action.kind === 'push') return push(run, policy, env, origin, pr, action, gh)
    return gh.publish(origin.repository, pr, action)
  }
  return {
    workflows: (env, input) =>
      guard(async () => {
        const origin = await remote(run, env, gh)
        if (!gh.workflows || origin?.repository !== input.repository) return { reason: 'forbidden' }
        return gh.workflows(origin.repository, input)
      }),
    interact: (env, pr, request) => guard(() => interact(run, gh, env, pr, request)),
    inspect: (env, pr, signal) => guard(() => inspect(env, pr, signal)),
    sync: (env, signal) =>
      guard(async () => {
        const origin = await remote(run, env, gh)
        return origin ? gh.list(origin.repository, signal) : { reason: 'unsupported' }
      }),
    run: (env, pr, action) => guard(() => write(env, pr, action))
  }
}

function inspectWrite({ head, base, dirty, commits }: PrInspection, action: PrWrite) {
  if (head !== action.head || base !== action.base) return { reason: 'stale' } as const
  if (dirty) return { reason: 'dirty' } as const
  if (action.kind === 'merge' && !commits.length) return { reason: 'blocked' } as const
  return
}

async function localAccount(
  platform: PullRequestPlatform,
  local?: PrReply<PrInspection>
): Promise<PrReply<PrInspection>> {
  if (!local) return { reason: 'invalid' }
  if ('reason' in local || !local.value.repository) return local
  const login = await platform.account(local.value.repository)
  return login ? { value: { ...local.value, login } } : local
}
