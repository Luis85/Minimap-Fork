import type { PrInspection, PullRequest } from '../../../shared/pull-requests'
import type { HostPlatform } from '../../ports/host-platform'
import type { PullRequestGit, PrWrite, PrReply } from '../../ports/pull-request-git'
import { git, ready } from './publish-access'
import { systemGh, type GitHubCall } from './publish-github'
import { compare, localMerge, paired, remote } from './pr-local'
import { interact } from './pr-interact'
import { list, mergeRemote, online, publish } from './pr-remote'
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
  url: string,
  pr: PullRequest,
  action: PrWrite
): Promise<PrReply<PullRequest>> {
  if (!(await ready(policy, env, true))) return { reason: 'forbidden' }
  if ((await run(env, ['remote', 'get-url', '--push', '--all', 'origin']))?.trim() !== url)
    return { reason: 'forbidden' }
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

export function createPullRequestGit(
  platform: Pick<HostPlatform, 'runGit'>,
  gh: GitHubCall = systemGh
): PullRequestGit {
  const run = git(platform)
  const policy = git(platform, true)
  async function inspect(env: string, pr: PullRequest): Promise<PrReply<PrInspection>> {
    const local = pr.local && paired(pr) ? await compare(run, env, pr) : undefined
    if (!pr.github) return local ?? { reason: 'invalid' }
    const origin = await remote(run, env)
    if (!origin) return local ?? { reason: 'unsupported' }
    return online(gh, origin.repository, pr, local && 'value' in local ? local.value : undefined)
  }
  async function write(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>> {
    if (action.id !== pr.id || !paired(pr)) return { reason: 'invalid' }
    if (pr.closed || pr.merged) return { reason: 'blocked' }
    const origin = await remote(run, env)
    if (action.kind === 'merge' && pr.github && !pr.local) {
      if (!origin || origin.repository !== action.repository) return { reason: 'forbidden' }
      return mergeRemote(gh, origin.repository, pr, action)
    }
    if (!pr.local) return { reason: 'forbidden' }
    const fresh = await compare(run, env, pr)
    if ('reason' in fresh) return fresh
    const { head, base, dirty, commits } = fresh.value
    if (head !== action.head || base !== action.base) return { reason: 'stale' }
    if (dirty) return { reason: 'dirty' }
    if (action.kind === 'merge') {
      if (!commits.length) return { reason: 'blocked' }
      if (pr.github) {
        if (!origin || origin.repository !== action.repository) return { reason: 'forbidden' }
        return mergeRemote(gh, origin.repository, pr, action)
      }
      return localMerge(run, policy, env, pr, action)
    }
    if (!origin || origin.repository !== action.repository || fresh.value.repository !== action.repository)
      return { reason: 'forbidden' }
    if (action.kind === 'push' && pr.github) return { reason: 'unsupported' }
    if (action.kind === 'push') return push(run, policy, env, origin.url, pr, action)
    return publish(gh, origin.repository, pr, action)
  }
  return {
    interact: (env, pr, request) => guard(() => interact(run, gh, env, pr, request)),
    inspect: (env, pr) => guard(() => inspect(env, pr)),
    sync: (env) =>
      guard(async () => {
        const origin = await remote(run, env)
        return origin ? list(gh, origin.repository) : { reason: 'unsupported' }
      }),
    run: (env, pr, action) => guard(() => write(env, pr, action))
  }
}
