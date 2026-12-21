import { describe, it, expect, vi } from 'vitest'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { publish } from '@src/main/adapters/git-cli/pr-remote'
const repository = 'org/example'
const head = 'a'.repeat(40)
const base = 'b'.repeat(40)
const root = 'repos/' + repository
function entry(number: number) {
  return {
    number,
    title: 'CSV',
    body: 'Beschreibung',
    draft: false,
    state: 'open',
    merged_at: null,
    user: { login: 'Kim' },
    labels: [{ name: 'stage:in-review' }, { name: 'owner:Kim' }],
    head: { sha: head, ref: 'feature', repo: { full_name: 'kim/example' } },
    base: { sha: base, ref: 'main', repo: { full_name: repository } }
  }
}
async function setup() {
  const gh = vi.fn(async (args: string[]): Promise<unknown> => {
    const path = args[3]!
    if (path === 'user') return { login: 'Luis' }
    if (path.includes('/pulls?'))
      return path.endsWith('page=1')
        ? Array.from({ length: 50 }, (_, i) => entry(i + 1))
        : [{ ...entry(51), state: 'closed', merged_at: '2026-01-01' }]
    if (path === root + '/pulls/1') return entry(1)
    if (path.endsWith('/merge')) return { merged: true }
    if (path.includes('/check-runs'))
      return { check_runs: [{ name: 'CI', status: 'completed', conclusion: 'success' }] }
    if (path.includes('/issues/1/comments')) return [{ user: { login: 'Kim' }, body: 'Feedback' }]
    if (path.includes('/files')) return [{ filename: 'file', patch: '+neu' }]
    if (path.includes('/commits?')) return [{ sha: head, commit: { message: 'Nachricht' } }]
    return []
  })
  const runGit = vi.fn(async () => ({ exitCode: 0, stdout: 'git@github.com:' + repository + '.git\n', stderr: '' }))
  const git = createPullRequestGit({ runGit }, gh)
  const list = await git.sync('env')
  if ('reason' in list) throw Error(list.reason)
  const pr = list.value.items[0]!
  const action = { kind: 'merge', id: pr.id, head, base, repository } as const
  return { git, gh, pr, action, list: list.value }
}
describe('Bestätigte GitHub-Interaktion', () => {
  const version = { login: 'Luis', number: 1, head, repository }
  const post = { op: 'comment', ...version, body: 'Rückfrage', reply: null } as const
  it('sendet keine doppelten Kommentare und erhält private Notizen', async () => {
    const { git, pr, gh } = await setup()
    const publicComment = { id: 5, user: { login: 'Luis' }, body: post.body }
    gh.mockResolvedValueOnce({ login: 'Luis' }).mockResolvedValueOnce(entry(1)).mockResolvedValueOnce([publicComment])
    expect(await git.interact?.('env', pr, post)).toEqual({ value: pr })
    expect(gh.mock.calls.every(([args]) => !args.includes('POST'))).toBe(true)
  })
  it('antwortet nur auf einen vorhandenen Thread des PRs', async () => {
    const { git, pr, gh } = await setup()
    const reply = { ...post, reply: 12 }
    expect(await git.interact?.('env', pr, reply)).toEqual({ reason: 'missing' })
    gh.mockResolvedValueOnce({ login: 'Luis' })
      .mockResolvedValueOnce(entry(1))
      .mockResolvedValueOnce([{ id: 12, user: { login: 'Kim' }, body: 'Frage' }])
      .mockResolvedValueOnce({ id: 15, user: { login: 'Luis' }, body: post.body, in_reply_to_id: 12 })
    expect(await git.interact?.('env', pr, reply)).toEqual({ value: pr })
    expect(gh.mock.calls.at(-1)?.[0]).toContain(root + '/pulls/1/comments/12/replies')
  })
  it('verweigert geänderte Identität und veraltete Vorschau', async () => {
    const { git, pr, gh } = await setup()
    expect(await git.interact?.('env', pr, { ...post, login: 'other' })).toEqual({ reason: 'forbidden' })
    expect(await git.interact?.('env', pr, { ...post, head: base })).toEqual({ reason: 'stale' })
    const local = { ...pr, local: true, description: 'Lokal' }
    const sync = { op: 'push', ...version, previous: 'Vorher', local: 'Lokal' } as const
    expect(await git.interact?.('env', local, sync)).toEqual({ reason: 'conflict' })
    expect(gh.mock.calls.every(([args]) => !args.includes('-X'))).toBe(true)
    expect(await git.interact?.('env', local, { ...sync, op: 'pull', previous: 'Beschreibung' })).toMatchObject({
      value: { description: 'Beschreibung', approval: null }
    })
    expect(await git.interact?.('env', local, { ...version, op: 'unpair' })).toMatchObject({
      value: { github: null, approval: null }
    })
  })
})
describe('GitHub-PRs ohne Arbeitskopie', () => {
  it('lädt mehrere Seiten einschließlich fremder und gemergter PRs und liest den entfernten Prüfstand', async () => {
    const { git, pr, list, gh } = await setup()
    expect(list.items).toHaveLength(51)
    expect(list.items.at(-1)?.merged).toBe(true)
    expect(pr).toMatchObject({ stage: 'in-review', owner: 'Kim', local: false })
    expect(await git.inspect('env', pr)).toEqual({
      value: {
        head,
        base,
        repository,
        discussion: { login: 'Luis', number: 1, head, repository, description: 'Beschreibung', threads: [] },
        commits: ['aaaaaaaa Nachricht'],
        comments: ['Kim · Feedback'],
        diff: 'file\n+neu',
        checks: ['CI · success'],
        dirty: false
      }
    })
    expect(gh.mock.calls.every(([args]) => !args.includes('-X'))).toBe(true)
  })
  it('verweigert fremde Ziele, geänderte Basis, geänderte Quelle und externe Abschlüsse vor dem Schreiben', async () => {
    const { git, pr, action, gh } = await setup()
    expect(await git.run('env', pr, { ...action, repository: 'other/name' })).toEqual({ reason: 'forbidden' })
    expect(await git.run('env', pr, { ...action, base: head })).toEqual({ reason: 'stale' })
    expect(await git.run('env', pr, { ...action, head: base })).toEqual({ reason: 'stale' })
    gh.mockResolvedValueOnce({ ...entry(1), state: 'closed' })
    expect(await git.run('env', pr, action)).toEqual({ reason: 'blocked' })
    expect(gh.mock.calls.every(([args]) => !args.includes('-X'))).toBe(true)
    expect(await git.run('env', pr, action)).toMatchObject({ value: { merged: true } })
    expect(gh.mock.calls.at(-1)?.[0]).toContain('sha=' + head)
  })
  it('veröffentlicht nur die freigegebenen Felder und bewahrt die lokale Identität', async () => {
    const { pr, action, gh } = await setup()
    const local = { ...pr, local: true, github: null, notes: [{ text: 'Privat', createdAt: 1, head, resolved: false }] }
    gh.mockResolvedValueOnce({ object: { sha: head } })
      .mockResolvedValueOnce({ object: { sha: base } })
      .mockResolvedValueOnce({ ...entry(1), draft: true, head: { ...entry(1).head, repo: { full_name: repository } } })
    expect(await publish(gh, repository, local, { ...action, kind: 'publish' })).toMatchObject({
      value: { id: pr.id, github: { number: 1, draft: true } }
    })
    const payload = gh.mock.calls.at(-1)?.[0]
    expect(payload).toContain('body=Beschreibung')
    expect(payload?.join(' ')).not.toContain('Privat')
  })
  it('meldet den Ausfall statt eine Teilliste zu liefern', async () => {
    const { git, gh } = await setup()
    gh.mockResolvedValueOnce({ login: 'Luis' }).mockResolvedValueOnce(undefined)
    expect(await git.sync('env')).toEqual({ reason: 'offline' })
  })
})
