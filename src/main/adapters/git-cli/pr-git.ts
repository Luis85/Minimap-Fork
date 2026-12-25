import type { PrInspection, PullRequest } from '../../../shared/pull-requests'
import type { HostPlatform } from '../../ports/host-platform'
import type { PullRequestGit, PrWrite, PrReply } from '../../ports/pull-request-git'
import { git, pushCommit, ready } from './publish-access'
import type { GitHubClient } from '../../ports/github-client'
import { compare, localMerge, paired, remote } from './pr-local'
import { interact } from './pr-interact'
import { branchReader, fetchOrigin, localTexts } from './pr-branches'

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
  action: PrWrite,
  gh: GitHubClient
): Promise<PrReply<PullRequest>> {
  if (!(await ready(policy, env, true))) return { reason: 'forbidden' }
  if ((await run(env, ['remote', 'get-url', '--push', '--all', 'origin']))?.trim() !== url)
    return { reason: 'forbidden' }
  if (!action.login || (await gh.login()) !== action.login) return { reason: 'forbidden' }
  if (!pr.branch) return { reason: 'invalid' }
  const result = await pushCommit(run, env, { url, head: action.head, branch: pr.branch })
  return result === undefined ? { reason: 'unavailable' } : { value: pr }
}

export function createPullRequestGit(platform: Pick<HostPlatform, 'runGit'>, gh: GitHubClient): PullRequestGit {
  const run = git(platform)
  const policy = git(platform, true)
  async function inspect(env: string, pr: PullRequest): Promise<PrReply<PrInspection>> {
    const local = (pr.local || pr.commit) && paired(pr) ? await compare(run, env, pr) : undefined
    if (!pr.github) return localAccount(gh, local)
    const origin = await remote(run, env)
    if (!origin) return local ?? { reason: 'unsupported' }
    return gh.inspect(origin.repository, pr, local && 'value' in local ? local.value : undefined)
  }
  function blocked(pr: PullRequest) {
    return pr.closed || pr.merged
  }
  async function write(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>> {
    if (action.id !== pr.id || !paired(pr)) return { reason: 'invalid' }
    if (blocked(pr)) return { reason: 'blocked' }
    if (!pr.local) return remoteOnly(env, pr, action)
    const fresh = await compare(run, env, pr)
    if ('reason' in fresh) return fresh
    const refusal = inspectWrite(fresh.value, action)
    if (refusal) return refusal
    if (action.kind === 'merge' && !pr.github) return localMerge(run, policy, env, pr, action)
    return writeOrigin(env, pr, action, fresh.value.repository)
  }
  async function remoteOnly(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>> {
    if (action.kind !== 'merge' || !pr.github) return { reason: 'forbidden' }
    return writeOrigin(env, pr, action, action.repository)
  }
  async function writeOrigin(
    env: string,
    pr: PullRequest,
    action: PrWrite,
    repository?: string
  ): Promise<PrReply<PullRequest>> {
    const origin = await remote(run, env)
    if (!origin || origin.repository !== action.repository || origin.repository !== repository)
      return { reason: 'forbidden' }
    if (action.kind === 'merge') return gh.merge(origin.repository, pr, action)
    if (pr.github) return { reason: 'unsupported' }
    if (action.kind === 'push') return push(run, policy, env, origin.url, pr, action, gh)
    return gh.publish(origin.repository, pr, action)
  }
  return {
    branches: branchReader(run),
    fetch: (env) => fetchOrigin(run, env),
    workflows: (env, input) =>
      guard(async () => {
        const origin = await remote(run, env)
        if (!gh.workflows || origin?.repository !== input.repository) return { reason: 'forbidden' }
        return gh.workflows(origin.repository, input)
      }),
    interact: (env, pr, request) => guard(() => interact(run, gh, env, pr, request)),
    inspect: (env, pr) => guard(() => inspect(env, pr)),
    sync: (env) =>
      guard(async () => {
        const origin = await remote(run, env)
        return origin ? gh.list(origin.repository) : { reason: 'unsupported' }
      }),
    async refresh(env, known) {
      try {
        const origin = await remote(run, env)
        if (!origin || !gh.refresh) return { reason: 'unsupported' }
        return await gh.refresh(origin.repository, known)
      } catch {
        return { reason: 'unavailable' }
      }
    },
    async watched(env, known) {
      try {
        const origin = await remote(run, env)
        if (!origin) return { reason: 'no-repository' }
        return await gh.watched(origin.repository, known?.repository === origin.repository ? known : undefined)
      } catch {
        return { reason: 'unavailable' }
      }
    },
    async texts(env, files) {
      const local = await localTexts(run, env, files)
      const absent = files.filter((_, index) => !local[index])
      if (!absent.length) return local.map((file) => file?.text)
      const origin = await remote(run, env)
      const fetched = origin && (await gh.texts?.(origin.repository, absent))
      return fetched && local.map((file) => (file ? file.text : fetched.shift()))
    },
    async handOver(env, order) {
      try {
        const origin = await remote(run, env)
        return origin && gh.handOver ? await gh.handOver(origin.repository, order) : { reason: 'github' }
      } catch {
        return { reason: 'uncertain' }
      }
    },
    async claims(env) {
      const origin = await remote(run, env)
      return origin ? { value: gh.claims(origin.repository) } : { reason: 'no-repository' }
    },
    fastlane: (env, pr, change) =>
      guard(async () => {
        const origin = await remote(run, env)
        // Dieselbe Nummer meint in einem anderen Repository einen anderen Pull Request.
        if (!pr.github || origin?.repository.toLowerCase() !== pr.github.repository.toLowerCase())
          return { reason: 'unsupported' }
        return gh.fastlane(origin.repository, pr.github.number, change)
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

async function localAccount(gh: GitHubClient, local?: PrReply<PrInspection>): Promise<PrReply<PrInspection>> {
  if (!local) return { reason: 'invalid' }
  if ('reason' in local || !local.value.repository) return local
  const login = await gh.login()
  return login ? { value: { ...local.value, login } } : local
}
