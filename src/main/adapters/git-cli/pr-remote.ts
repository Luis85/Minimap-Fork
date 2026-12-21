import * as v from 'valibot'
import { prStages, type PullRequest, type PrInspection } from '../../../shared/pull-requests'
import type { PrReply, PrWrite } from '../../ports/pull-request-git'
import type { GitHubCall } from './publish-github'
import { oid } from './publish-status'

const user = v.object({ login: v.string() })
const sha = v.pipe(v.string(), v.regex(oid))
const ref = v.object({ ref: v.string(), sha, repo: v.nullable(v.object({ full_name: v.string() })) })
const pull = v.object({
  number: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
  title: v.string(),
  body: v.nullable(v.string()),
  draft: v.boolean(),
  state: v.picklist(['open', 'closed']),
  merged_at: v.nullable(v.string()),
  user: v.nullable(user),
  labels: v.array(v.object({ name: v.string() })),
  head: ref,
  base: ref
})
type Entry = v.InferOutput<typeof pull>
export function api(gh: GitHubCall, path: string, ...args: string[]) {
  return gh(['api', '--hostname', 'github.com', path, ...args])
}
export function item(repository: string, p: Entry): PullRequest {
  const labels = p.labels.map((l) => l.name)
  const stage = prStages.find((s) => labels.includes('stage:' + s)) ?? null
  const owner = labels.find((l) => l.startsWith('owner:'))?.slice(6) ?? null
  return {
    id: 'github-' + repository.toLowerCase().replace('/', '--') + '-' + p.number,
    title: p.title,
    description: p.body ?? '',
    stage,
    owner,
    branch: p.head.ref,
    base: p.base.ref,
    contextId: null,
    worktree: null,
    github: {
      repository,
      number: p.number,
      url: 'https://github.com/' + repository + '/pull/' + p.number,
      head: p.head.sha,
      draft: p.draft,
      labels,
      author: p.user?.login ?? ''
    },
    merged: p.merged_at !== null,
    closed: p.state === 'closed',
    blockers: labels.includes('blocked') ? ['blocked'] : [],
    tickets: [],
    favorite: false,
    notes: [],
    approval: null,
    local: false
  }
}

export async function list(
  gh: GitHubCall,
  repository: string
): Promise<PrReply<{ items: PullRequest[]; login: string | null }>> {
  const me = v.safeParse(user, await api(gh, 'user'))
  if (!me.success) return { reason: 'offline' }
  const byNumber = new Map<number, PullRequest>()
  for (let page = 1; page <= 1000; page++) {
    const result = await api(
      gh,
      'repos/' + repository + '/pulls?state=all&sort=created&direction=asc&per_page=50&page=' + page,
      '--jq',
      'map({number,title,body,draft,state,merged_at,user:{login:.user.login},labels:[.labels[]|{name}],head:{ref:.head.ref,sha:.head.sha,repo:.head.repo|if . then {full_name} else null end},base:{ref:.base.ref,sha:.base.sha,repo:{full_name:.base.repo.full_name}}})'
    )
    const pulls = v.safeParse(v.array(pull), result)
    if (!pulls.success) return { reason: 'offline' }
    for (const row of pulls.output) {
      if (row.base.repo?.full_name.toLowerCase() !== repository.toLowerCase() || byNumber.has(row.number))
        return { reason: 'conflict' }
      byNumber.set(row.number, item(repository, row))
    }
    if (pulls.output.length < 50) return { value: { items: Array.from(byNumber.values()), login: me.output.login } }
  }
  return { reason: 'unsupported' }
}

async function current(gh: GitHubCall, repository: string, pr: PullRequest) {
  const number = pr.github?.number
  if (
    !number ||
    !Number.isSafeInteger(number) ||
    number < 1 ||
    pr.github?.repository.toLowerCase() !== repository.toLowerCase()
  )
    return
  return readPull(gh, repository, number)
}

export async function readPull(gh: GitHubCall, repository: string, number: number) {
  const parsed = v.safeParse(pull, await api(gh, 'repos/' + repository + '/pulls/' + number))
  if (
    parsed.success &&
    parsed.output.number === number &&
    parsed.output.base.repo?.full_name.toLowerCase() === repository.toLowerCase()
  )
    return parsed.output
}

const checks = v.object({
  check_runs: v.array(v.object({ name: v.string(), status: v.string(), conclusion: v.nullable(v.string()) }))
})
const roots = v.array(
  v.object({
    id: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
    user: v.nullable(user),
    body: v.string(),
    in_reply_to_id: v.nullish(v.number())
  })
)
function discussion(account: unknown, repository: string, row: Entry, inline: unknown) {
  if (!v.is(user, account)) return {}
  const threads = v.is(roots, inline)
    ? inline
        .filter((comment) => !comment.in_reply_to_id)
        .map((c) => ({ id: c.id, title: '#' + c.id + ' · ' + (c.user?.login ?? '—') + ' · ' + c.body.slice(0, 120) }))
    : []
  return {
    discussion: {
      repository,
      number: row.number,
      head: row.head.sha,
      login: account.login,
      description: row.body ?? '',
      threads
    }
  }
}
const notes = v.array(v.object({ user: v.nullable(user), body: v.string() }))
const files = v.array(v.object({ filename: v.string(), patch: v.optional(v.string()) }))
const commits = v.array(v.object({ sha, commit: v.object({ message: v.string() }) }))

export async function online(
  gh: GitHubCall,
  repository: string,
  pr: PullRequest,
  local?: PrInspection
): Promise<PrReply<PrInspection>> {
  const row = await current(gh, repository, pr)
  if (!row) return local ? { value: local } : { reason: 'offline' }
  if (local && (local.head !== row.head.sha || local.base !== row.base.sha)) return { value: local }
  return reviewData(gh, repository, row, local)
}
async function reviewData(gh: GitHubCall, repository: string, row: Entry, local?: PrInspection) {
  const root = 'repos/' + repository + '/'
  const path = root + 'pulls/' + row.number
  const [account, runs, thread, inline, patches, history] = await Promise.all([
    api(gh, 'user'),
    api(gh, root + 'commits/' + row.head.sha + '/check-runs?per_page=100'),
    api(gh, root + 'issues/' + row.number + '/comments?per_page=100'),
    api(gh, path + '/comments?per_page=100'),
    local ? undefined : api(gh, path + '/files?per_page=100'),
    local ? undefined : api(gh, path + '/commits?per_page=100')
  ])
  const status = v.safeParse(checks, runs)
  const comments = [thread, inline].flatMap((data) => {
    const parsed = v.safeParse(notes, data)
    return parsed.success ? parsed.output.map((c) => (c.user?.login ?? '—') + ' · ' + c.body) : []
  })
  const info = local ?? {
    head: row.head.sha,
    base: row.base.sha,
    repository,
    dirty: false,
    diff: v.is(files, patches) ? patches.map((f) => f.filename + '\n' + (f.patch ?? '…')).join('\n') : '',
    commits: v.is(commits, history) ? history.map((c) => c.sha.slice(0, 8) + ' ' + c.commit.message) : []
  }
  return {
    value: {
      ...info,
      ...discussion(account, repository, row, inline),
      comments,
      checks: status.success ? status.output.check_runs.map((c) => c.name + ' · ' + (c.conclusion ?? c.status)) : []
    }
  }
}

const refHash = v.object({ object: v.object({ sha }) })
export async function publish(
  gh: GitHubCall,
  repository: string,
  pr: PullRequest,
  action: PrWrite
): Promise<PrReply<PullRequest>> {
  if (pr.github || !pr.branch || !pr.base) return { reason: 'invalid' }
  const root = 'repos/' + repository + '/'
  const lookup = async (name: string) => {
    const encoded = name.split('/').map(encodeURIComponent).join('/')
    const result = v.safeParse(refHash, await api(gh, root + 'git/ref/heads/' + encoded))
    return result.success ? result.output.object.sha : undefined
  }
  const [head, base] = await Promise.all([lookup(pr.branch), lookup(pr.base)])
  if (head !== action.head || base !== action.base) return { reason: 'stale' }
  const result = v.safeParse(
    pull,
    await api(
      gh,
      root + 'pulls',
      '-X',
      'POST',
      '-f',
      'base=' + pr.base,
      '-f',
      'head=' + pr.branch,
      '-f',
      'title=' + pr.title,
      '-f',
      'body=' + pr.description,
      '-F',
      'draft=true'
    )
  )
  if (!result.success) return { reason: 'unavailable' }
  return confirmedDraft(result.output, pr, repository, head)
}
function confirmedDraft(p: Entry, pr: PullRequest, repository: string, head: string): PrReply<PullRequest> {
  if (
    !p.draft ||
    p.head.repo?.full_name.toLowerCase() !== repository.toLowerCase() ||
    p.head.sha !== head ||
    p.base.ref !== pr.base ||
    p.head.ref !== pr.branch ||
    p.base.repo?.full_name.toLowerCase() !== repository.toLowerCase()
  )
    return { reason: 'conflict' }
  return { value: { ...pr, github: item(repository, p).github } }
}

export async function mergeRemote(
  gh: GitHubCall,
  repository: string,
  pr: PullRequest,
  action: PrWrite
): Promise<PrReply<PullRequest>> {
  const row = await current(gh, repository, pr)
  if (!row) return { reason: 'offline' }
  if (row.state !== 'open' || row.draft || row.labels.some((l) => l.name === 'blocked')) return { reason: 'blocked' }
  if (!sameBranches(row, pr, action)) return { reason: 'stale' }
  const result = await api(
    gh,
    'repos/' + repository + '/pulls/' + row.number + '/merge',
    '-X',
    'PUT',
    '-f',
    'sha=' + action.head,
    '-f',
    'merge_method=' + (action.strategy ?? 'squash')
  )
  if (!v.is(v.object({ merged: v.literal(true) }), result)) return { reason: 'conflict' }
  return { value: { ...pr, merged: true, closed: true } }
}

export function sameBranches(row: Entry, pr: PullRequest, expected: { head: string; base: string }) {
  return (
    row.head.sha === expected.head &&
    row.base.sha === expected.base &&
    row.head.ref === pr.branch &&
    row.base.ref === pr.base
  )
}
