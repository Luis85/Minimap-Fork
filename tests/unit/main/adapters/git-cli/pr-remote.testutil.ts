/** Ein Repository auf GitHub mit offenen und zusammengeführten Pull Requests, für die Tests des Lesens und Zusammenführens. */
import { vi } from 'vitest'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'

export const repository = 'org/example'
export const head = 'a'.repeat(40)
export const base = 'b'.repeat(40)
export const root = 'repos/' + repository
export function entry(number: number) {
  return {
    number,
    comments: 1,
    review_comments: 0,
    commits: 1,
    changed_files: 1,
    additions: 1,
    deletions: 0,
    title: 'CSV',
    updated_at: '2026-01-02T03:04:05Z',
    body: 'Beschreibung',
    draft: false,
    state: 'open',
    merged_at: null,
    user: { login: 'Kim' },
    assignees: [{ login: 'Kim' }, { login: 'Alex' }],
    labels: [{ name: 'stage:in-review' }, { name: 'owner:alt' }],
    head: { sha: head, ref: 'feature', repo: { full_name: 'kim/example' } },
    base: { sha: base, ref: 'main', repo: { full_name: repository } }
  }
}
const times = { started_at: '2026-01-02T03:00:00Z', completed_at: '2026-01-02T03:02:30Z' }
export const job = { id: 1, name: 'CI', status: 'completed', conclusion: 'success', head_sha: head, ...times }
export const file = { filename: 'file', patch: '@@ -0,0 +1 @@\n+neu', additions: 1, deletions: 0 }
export const comment = { id: 1, user: { login: 'Kim' }, body: 'Feedback', created_at: '2026-01-02T03:04:05Z' }
function reviewAnswer(path: string) {
  if (path.includes('/check-runs')) return { total_count: 1, check_runs: [job] }
  if (path.includes('/status?')) return { sha: head, total_count: 0, statuses: [] }
  if (path.includes('/issues/1/comments')) return [comment]
  if (path.includes('/files')) return [file]
  if (path.includes('/commits?')) return [{ sha: head, commit: { message: 'Nachricht' } }]
  return []
}
const origin = 'git@github.com:' + repository + '.git\n'
/** `known`: was `git` über `origin` hinaus beantwortet; alles andere gibt es auf diesem Rechner nicht. */
export async function setup(
  override?: (path: string) => unknown,
  known: (args: readonly string[]) => string | undefined = () => undefined
) {
  const gh = vi.fn(async (args: string[]): Promise<unknown> => {
    const path = args[3]!
    const custom = override?.(path)
    if (custom !== undefined) return custom
    if (path === 'user') return { login: 'Luis' }
    if (args[0] === 'auth') return true
    if (path.includes('/pulls?'))
      return path.endsWith('page=1')
        ? Array.from({ length: 50 }, (_, i) => entry(i + 1))
        : [{ ...entry(51), state: 'closed', merged_at: '2026-01-01' }]
    if (path === root + '/pulls/1') return entry(1)
    if (path.endsWith('/merge')) return { merged: true }
    return reviewAnswer(path)
  })
  const runGit = vi.fn(async (args: readonly string[]) => {
    const stdout = args.includes('get-url') ? origin : known(args)
    return { exitCode: stdout === undefined ? 1 : 0, stdout: stdout ?? '', stderr: '' }
  })
  const git = createPullRequestGit({ runGit }, createGitHubClient(gh))
  const list = await git.sync('env')
  if ('reason' in list) throw Error(list.reason)
  const pr = list.value.items[0]!
  const action = { kind: 'merge', id: pr.id, head, base, repository, login: 'Luis' } as const
  return { git, gh, pr, action, list: list.value }
}
