import { createGitHubClient } from '@src/main/adapters/github-cli'
import { describe, it, expect, vi } from 'vitest'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { isFastlane } from '@src/shared/pr-labels'

const repository = 'org/example'
const head = 'a'.repeat(40)
const base = 'b'.repeat(40)
const root = 'repos/' + repository
function entry(number: number) {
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
const job = { id: 1, name: 'CI', status: 'completed', conclusion: 'success', head_sha: head, ...times }
const file = { filename: 'file', patch: '@@ -0,0 +1 @@\n+neu', additions: 1, deletions: 0 }
const comment = { id: 1, user: { login: 'Kim' }, body: 'Feedback', created_at: '2026-01-02T03:04:05Z' }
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
async function setup(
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
      value: { platform: null, approval: null }
    })
  })
})
describe('GitHub-PRs ohne Arbeitskopie', () => {
  it('erkennt das Label fastlane, das ein Agent mit gh gesetzt hat (workflows/87)', async () => {
    const labels = [{ name: 'ui' }, { name: 'fastlane' }]
    const { list } = await setup((path) => (path.includes('/pulls?') ? [{ ...entry(1), labels }, entry(2)] : undefined))
    expect(list.items.map(({ platform }) => isFastlane(platform?.labels ?? []))).toEqual([true, false])
  })
  it('lädt mehrere Seiten einschließlich fremder und gemergter PRs und liest den entfernten Prüfstand', async () => {
    const { git, pr, list, gh } = await setup()
    expect(list.items).toHaveLength(51)
    expect(list.items.at(-1)?.merged).toBe(true)
    expect(pr).toMatchObject({ stage: 'in-review', assignees: ['Kim', 'Alex'], local: false })
    expect(pr.updatedAt).toBe(Date.parse('2026-01-02T03:04:05Z'))
    expect(await git.inspect('env', pr)).toEqual({
      value: {
        head,
        base,
        repository,
        discussion: { login: 'Luis', number: 1, head, repository, description: 'Beschreibung', threads: [] },
        commits: ['aaaaaaaa Nachricht'],
        comments: ['Kim · Feedback'],
        messages: [{ author: 'Kim', body: 'Feedback', at: Date.parse(comment.created_at) }],
        diff: 'file\n' + file.patch,
        files: [{ path: 'file', added: 1, removed: 0, lines: 2, complete: true }],
        runs: [{ name: 'CI', result: 'success', ms: 150_000 }],
        login: 'Luis',
        checksPassed: true,
        checks: [{ name: 'CI', state: 'passed' }],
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
    const local = {
      ...pr,
      local: true,
      platform: null,
      notes: [{ text: 'Privat', createdAt: 1, head, resolved: false }]
    }
    gh.mockResolvedValueOnce({ object: { sha: head } })
      .mockResolvedValueOnce({ object: { sha: base } })
      .mockResolvedValueOnce({ login: 'Luis' })
      .mockResolvedValueOnce({ ...entry(1), draft: true, head: { ...entry(1).head, repo: { full_name: repository } } })
    expect(await createGitHubClient(gh).publish(repository, local, { ...action, kind: 'publish' })).toMatchObject({
      value: { id: pr.id, platform: { kind: 'github', number: 1, draft: true } }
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

describe('Schnelles Nachladen (remote-control/350)', () => {
  const asked = (gh: Awaited<ReturnType<typeof setup>>['gh']) => gh.mock.calls.map(([args]) => args[3]!)
  it('fragt Prüfungen, Diskussion und Konto schon neben dem Pull Request und keines davon doppelt', async () => {
    const row = Promise.withResolvers<unknown>()
    let held = false
    const { git, pr, gh } = await setup((path) => (held && path === root + '/pulls/1' ? row.promise : undefined))
    held = true
    gh.mockClear()
    const reading = git.inspect('env', pr)
    const early = ['/check-runs', '/status', '/issues/1/comments', '/pulls/1/comments', 'user']
    await vi.waitFor(() => expect(early.filter((part) => asked(gh).some((path) => path.includes(part)))).toEqual(early))
    held = false
    row.resolve(entry(1))
    expect(await reading).toMatchObject({ value: { checksPassed: true, comments: ['Kim · Feedback'] } })
    const once = asked(gh).filter((path) => path !== root + '/pulls/1')
    expect(new Set(once).size).toBe(once.length)
  })
  it('zeigt die Prüfungen des neuen Stands, wenn seit dem letzten Abgleich gepusht wurde', async () => {
    const { git, pr } = await setup()
    const old = { ...pr, platform: { ...pr.platform!, head: 'c'.repeat(40) } }
    expect(await git.inspect('env', old)).toMatchObject({ value: { head, checks: [{ name: 'CI', state: 'passed' }] } })
  })
  it('vergleicht auf dem Rechner, wenn beide Commits dort liegen, auch ohne den Branch', async () => {
    const { git, pr, gh } = await setup(undefined, (args) => {
      if (args.includes('diff')) return args.includes(base + '...' + head) ? 'diff --git a/file b/file\n' : undefined
      return args.includes('log') ? 'aaaaaaaa Nachricht\n' : undefined
    })
    const read = await git.inspect('env', pr)
    expect(read).toMatchObject({
      value: { diff: 'diff --git a/file b/file\n', commits: ['aaaaaaaa Nachricht'], dirty: false }
    })
    expect(asked(gh).some((path) => path.includes('/files'))).toBe(false)
  })
})
describe('Vollständiger Prüfstand vor Freigabe und Merge', () => {
  it('berücksichtigt auch die zweite Seite der Dateien, Kommentare und Checks', async () => {
    const { git, pr, action } = await setup((path) => {
      const count = path.endsWith('page=1') ? 100 : 1
      const page = Array.from({ length: count }, (_, i) => (count === 100 ? i + 1 : 101))
      if (path === root + '/pulls/1') return { ...entry(1), comments: 101, changed_files: 101, additions: 101 }
      if (path.includes('/check-runs'))
        return {
          total_count: 101,
          check_runs: page.map((id) => ({ ...job, id, conclusion: id === 101 ? 'failure' : 'success' }))
        }
      if (path.includes('/files')) return page.map((id) => ({ ...file, filename: 'file' + id }))
      if (path.includes('/issues/1/comments')) return page.map((id) => ({ ...comment, id }))
    })
    const answer = await git.inspect('env', pr)
    if ('reason' in answer) throw Error(answer.reason)
    expect(answer.value.diff).toContain('file101')
    expect(answer.value.comments).toHaveLength(101)
    expect(answer.value.checks).toHaveLength(101)
    expect(answer.value.checksPassed).toBe(false)
    expect(await git.run('env', pr, action)).toEqual({ reason: 'blocked' })
  })
  it.each([null, [], [file, file], [{ filename: 'file' }]].map((value) => ({ value })))(
    'verweigert eine fehlende oder abgeschnittene Dateiliste (%j)',
    async ({ value }) => {
      const { git, pr } = await setup((path) => (path.includes('/files') ? value : undefined))
      expect(await git.inspect('env', pr)).toEqual({ reason: 'unavailable' })
    }
  )
  it.each([
    ['ohne Diff (Bild, zu groß)', { filename: 'bild.png', additions: 0, deletions: 0 }],
    ['mit leerem Diff', { ...file, patch: '' }],
    ['mit abgeschnittenem Diff', { ...file, additions: 3 }]
  ])('eine Datei %s verdeckt die übrigen Angaben nicht und steht als unvollständig da', async (_name, broken) => {
    const second = { ...file, filename: 'zweite', previous_filename: 'früher' }
    const { git, pr } = await setup((path) => {
      if (path === root + '/pulls/1') return { ...entry(1), changed_files: 2, additions: 1 + broken.additions }
      return path.includes('/files') ? [broken, second] : undefined
    })
    const answer = await git.inspect('env', pr)
    if ('reason' in answer) throw Error(answer.reason)
    expect(answer.value).toMatchObject({
      incomplete: true,
      checks: [{ name: 'CI', state: 'passed' }],
      comments: ['Kim · Feedback'],
      files: [
        { path: broken.filename, added: broken.additions, complete: false },
        { path: 'zweite', from: 'früher', added: 1, removed: 0, lines: 2, complete: true }
      ]
    })
    expect(answer.value.diff).toContain('zweite\n' + file.patch)
  })
  it('hält den Prüfstand für unvollständig, wenn die Summe der Zeilen nicht zum PR passt', async () => {
    const { git, pr } = await setup((path) => (path === root + '/pulls/1' ? { ...entry(1), additions: 2 } : undefined))
    expect(await git.inspect('env', pr)).toMatchObject({ value: { incomplete: true } })
  })
  it('nennt zu einem Kommentar am Code Datei und Zeile, auch wenn die Zeile inzwischen fehlt', async () => {
    const at = { ...comment, id: 7, path: 'src/a.ts' }
    const { git, pr } = await setup((path) => {
      if (path === root + '/pulls/1') return { ...entry(1), review_comments: 2 }
      if (!path.includes('/pulls/1/comments')) return
      return [
        { ...at, line: 12 },
        { ...at, id: 8, line: null, original_line: 9 }
      ]
    })
    const answer = await git.inspect('env', pr)
    if ('reason' in answer) throw Error(answer.reason)
    expect(answer.value.messages?.map(({ place }) => place)).toEqual([undefined, 'src/a.ts:12', 'src/a.ts:9'])
  })
  it('rät keine Dauer, solange eine Prüfung läuft oder Zeiten fehlen', async () => {
    const running = { ...job, status: 'in_progress', conclusion: null, completed_at: null }
    const { git, pr } = await setup((path) =>
      path.includes('/check-runs') ? { total_count: 1, check_runs: [running] } : undefined
    )
    expect(await git.inspect('env', pr)).toMatchObject({ value: { runs: [{ name: 'CI', result: 'in_progress' }] } })
  })
  it('behält den lokalen Vergleich und nennt den Grund, wenn GitHub fehlt; weicht es ab, gilt GitHub', async () => {
    const { pr, gh } = await setup()
    const client = createGitHubClient(gh)
    const local = { head, base, diff: 'lokal', dirty: false, commits: [], checks: [], comments: [] }
    const other = await client.inspect(repository, pr, { own: { ...local, head: base } })
    expect(other).toMatchObject({
      value: { head, base, diff: 'file\n' + file.patch, messages: [{ body: 'Feedback' }] }
    })
    expect(other).not.toHaveProperty('value.remoteProblem')
    const complete = gh.getMockImplementation()!
    gh.mockImplementation(async (args) => (args[3]?.includes('/check-runs') ? undefined : complete(args)))
    // Ohne die Prüfungen bleibt die Diskussion lesbar; als Nachweis für eine Freigabe zählt das nicht.
    const partial = await client.inspect(repository, pr, { own: local })
    expect(partial).toMatchObject({ value: { diff: 'lokal', checks: [], messages: [{ body: 'Feedback' }] } })
    expect(partial).toMatchObject({ value: { remoteProblem: 'unavailable' } })
    expect(partial).not.toHaveProperty('value.checksPassed')
    gh.mockImplementation(async (args) => (args[3]?.includes('/comments') ? undefined : complete(args)))
    const silent = await client.inspect(repository, pr, { own: local })
    expect(silent).toMatchObject({ value: { runs: [{ name: 'CI' }], remoteProblem: 'unavailable' } })
    expect(silent).not.toHaveProperty('value.messages')
    expect(silent).not.toHaveProperty('value.checksPassed')
    gh.mockImplementation(async () => undefined)
    expect(await client.inspect(repository, pr, { own: local })).toEqual({
      value: { ...local, remoteProblem: 'signed-out' }
    })
  })
  /** Liest, während GitHub auf `part` nie antwortet. */
  async function readWithout(part: string) {
    const { pr, gh } = await setup()
    const complete = gh.getMockImplementation()!
    gh.mockImplementation((args) => (args[3]?.includes(part) ? new Promise(() => {}) : complete(args)))
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const limit = new AbortController()
      setTimeout(() => limit.abort(), 50)
      return limit.signal
    })
    try {
      return await createGitHubClient(gh).inspect(repository, pr, {})
    } finally {
      timeout.mockRestore()
    }
  }
  it('zeigt die Prüfungen, auch wenn die Diskussion hängt', async () => {
    const answer = await readWithout('/comments')
    expect(answer).toMatchObject({ value: { runs: [{ name: 'CI' }], remoteProblem: 'unavailable' } })
    expect(answer).not.toHaveProperty('value.messages')
    expect(answer).not.toHaveProperty('value.checksPassed')
  })
  it('zeigt Prüfungen und Diskussion, auch wenn die Dateien hängen; ein Nachweis ist das nicht', async () => {
    const answer = await readWithout('/files')
    expect(answer).toMatchObject({
      value: { runs: [{ name: 'CI' }], messages: [{ body: 'Feedback' }], diffMissing: true }
    })
    expect(answer).not.toHaveProperty('value.checksPassed')
  })
  it('lädt Dateien, die zu spät kommen, weiter, auch wenn niemand mehr wartet, und holt sie nicht neu', async () => {
    const { pr, gh } = await setup()
    const complete = gh.getMockImplementation()!
    let come = () => {}
    const held = new Promise<void>((resolve) => (come = resolve))
    let reads = 0
    let own: AbortSignal | undefined
    const call = async (args: string[], signal?: AbortSignal) => {
      if (args[3]?.includes('/files')) {
        reads++
        own = signal
        await held
      }
      // Wie das echte Programm: Endet sein Signal, gibt es keine Antwort.
      return signal?.aborted ? undefined : complete(args)
    }
    // Die Frist der Antwort ist gleich um, die des Abrufs nicht.
    const limits: number[] = []
    const ends = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
      limits.push(ms)
      const limit = new AbortController()
      if (ms > 8_000) return ends.signal
      setTimeout(() => limit.abort(), 50)
      return limit.signal
    })
    const client = createGitHubClient(call)
    // Wie in der App: Sobald niemand mehr wartet, bricht der geteilte Abruf ab.
    const inspect = () => {
      const reader = new AbortController()
      return client.inspect(repository, pr, {}, reader.signal).finally(() => reader.abort())
    }
    try {
      expect(await inspect()).toMatchObject({ value: { diffMissing: true } })
      await new Promise((resolve) => setTimeout(resolve))
      come()
      const answer = await inspect()
      expect(answer).toMatchObject({ value: { files: [{ path: 'file' }] } })
      expect(answer).not.toHaveProperty('value.diffMissing')
      expect(reads).toBe(1)
      expect(Math.max(...limits)).toBeGreaterThan(8_000)
      // Er endet an seiner eigenen Frist und an sonst nichts.
      expect(own?.aborted).toBe(false)
      ends.abort()
      expect(own?.aborted).toBe(true)
    } finally {
      timeout.mockRestore()
    }
  })
  it('liest auch mehr als 250 Commits: die Dateien stehen da, als Nachweis zählt es nicht', async () => {
    const { git, pr } = await setup((path) => {
      if (path === root + '/pulls/1') return { ...entry(1), commits: 1265 }
      if (!path.includes('/commits?')) return
      const page = Number(path.split('page=').at(-1))
      const count = page === 3 ? 50 : 100
      return Array.from({ length: count }, (_, index) => ({
        sha: String(page * 1000 + index).padStart(40, '0'),
        commit: { message: 'Nachricht' }
      }))
    })
    const answer = await git.inspect('env', pr)
    if ('reason' in answer) throw Error(answer.reason)
    expect(answer.value).toMatchObject({ files: [{ path: 'file' }], incomplete: true })
    expect(answer.value.commits).toHaveLength(250)
  })
  it('fragt bei mehr als 3000 Dateien nicht nach ihnen und zeigt den Rest', async () => {
    const { git, pr, gh } = await setup((path) =>
      path === root + '/pulls/1' ? { ...entry(1), changed_files: 3001 } : undefined
    )
    const answer = await git.inspect('env', pr)
    expect(answer).toMatchObject({ value: { diffMissing: true, messages: [{ body: 'Feedback' }] } })
    expect(answer).not.toHaveProperty('value.checksPassed')
    expect(gh.mock.calls.some(([args]) => args[3]?.includes('/files'))).toBe(false)
  })
  it('holt die Seiten einer großen Dateiliste nebeneinander, in ihrer Reihenfolge', async () => {
    const { pr, gh } = await setup()
    const complete = gh.getMockImplementation()!
    let running = 0
    let most = 0
    gh.mockImplementation(async (args) => {
      const path = args[3] ?? ''
      if (path === root + '/pulls/1') return { ...entry(1), changed_files: 1950, additions: 1950 }
      if (!path.includes('/files')) return complete(args)
      const page = Number(path.split('page=').at(-1))
      most = Math.max(most, ++running)
      // Spätere Seiten antworten zuerst.
      await new Promise((resolve) => setTimeout(resolve, 21 - page))
      running -= 1
      const count = page === 20 ? 50 : 100
      return Array.from({ length: count }, (_, index) => ({ ...file, filename: `f${(page - 1) * 100 + index}` }))
    })
    const answer = await createGitHubClient(gh).inspect(repository, pr, {})
    if ('reason' in answer) throw Error(answer.reason)
    expect(answer.value.files?.map(({ path }) => path)).toEqual(Array.from({ length: 1950 }, (_, index) => `f${index}`))
    expect(most).toBe(6)
  })
  it('unterscheidet offline und nicht angemeldet', async () => {
    const { git, pr, gh } = await setup()
    gh.mockImplementation(async (args) => (args[0] === 'auth' ? true : undefined))
    expect(await git.inspect('env', pr)).toEqual({ reason: 'offline' })
    gh.mockImplementation(async () => undefined)
    expect(await git.inspect('env', pr)).toEqual({ reason: 'signed-out' })
  })
  it.each([
    { total_count: 0, check_runs: [] },
    { total_count: 2, check_runs: [job] },
    { total_count: 1, check_runs: [{ ...job, status: 'in_progress' }] }
  ])('verweigert den Merge ohne vollständige grüne Checks (%j)', async (response) => {
    const { git, pr, action } = await setup((path) => (path.includes('/check-runs') ? response : undefined))
    expect(await git.run('env', pr, action)).toEqual({ reason: 'blocked' })
  })
  it('verweigert den Merge nach einem Kontowechsel', async () => {
    const { git, pr, action } = await setup()
    expect(await git.run('env', pr, { ...action, login: 'Eve' })).toEqual({ reason: 'forbidden' })
  })
})
