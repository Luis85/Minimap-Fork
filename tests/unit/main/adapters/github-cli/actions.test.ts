import { it, expect, vi } from 'vitest'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import type { GitHubCall } from '@src/main/adapters/github-cli/command'
import { stackOrder } from '@src/shared/pr-dependencies'
const repository = 'org/project'
const head = 'a'.repeat(40)
const identity = { repository, number: 4, login: 'Ada', head }
const current = {
  id: 71,
  run_number: 14,
  run_attempt: 2,
  name: 'Prüfung',
  head_sha: head,
  event: 'push',
  status: 'completed',
  conclusion: 'failure',
  created_at: '2026-01-03'
}
const command = { ...identity, run: 71, attempt: 2 }
function setup() {
  const branch = { ref: 'main', sha: head, repo: { full_name: repository } }
  const pr = {
    number: 4,
    title: 'Ansicht',
    body: null,
    draft: false,
    state: 'open',
    merged_at: null,
    user: null,
    labels: [],
    base: branch,
    head: branch
  }
  const gh = vi.fn(async (args: string[]) => {
    if (args[0] === 'run') return 'token=geheim'
    const path = args[3]!
    if (path === 'user') return { login: 'Ada' }
    if (path.endsWith('/pulls/4')) return pr
    if (path.includes('head_sha=')) return { workflow_runs: [current], total_count: 1 }
    if (path.endsWith('/71')) return current
    return args.at(-1) === '--silent'
  })
  const request = createGitHubClient(gh).workflows!
  return { gh, request }
}
it('liest Läufe und maskiert die Fehlerausgabe des richtigen Versuchs', async () => {
  const { request } = setup()
  expect(await request(repository, { op: 'list', ...identity })).toMatchObject({
    value: { runs: [current], more: false }
  })
  expect(await request(repository, { ...command, op: 'logs' })).toMatchObject({ value: { text: 'token=•••' } })
})
it('nennt ohne Netz offline und ohne Anmeldung signed-out, nicht forbidden, auch vor einem Neustart', async () => {
  for (const [known, reason] of [
    [true, 'offline'],
    [undefined, 'signed-out']
  ] as const) {
    const request = createGitHubClient(async (args) => (args[0] === 'auth' ? known : undefined)).workflows!
    expect(await request(repository, { op: 'list', ...identity })).toEqual({ reason })
    expect(await request(repository, { ...command, op: 'logs' })).toEqual({ reason })
    expect(await request(repository, { ...command, op: 'rerun' })).toEqual({ reason })
  }
})
it.each(['rate-limit', 'offline', 'signed-out', 'unavailable'] as const)(
  'nennt den Grund von gh, an welchem Schritt es auch scheitert: %s',
  async (reason) => {
    const steps = { user: 'list', '/pulls/4': 'list', 'head_sha=': 'list', '/71': 'logs', run: 'logs' } as const
    for (const [step, op] of Object.entries(steps)) {
      const { gh } = setup()
      const failing: GitHubCall = async (args, _signal, failed) => {
        if (step !== 'run' && !args[3]!.includes(step)) return gh(args)
        if (step === 'run' && args[0] !== 'run') return gh(args)
        failed?.(reason)
        return undefined
      }
      const request = createGitHubClient(failing).workflows!
      const input = op === 'list' ? { ...identity, op } : { ...command, op }
      // Auch auf dem Weg mit Signal, den jeder Abruf nimmt.
      for (const signal of [undefined, new AbortController().signal])
        expect([step, await request(repository, input, signal)]).toEqual([step, { reason }])
    }
  }
)
it('stale heißt nur: GitHub hat geantwortet, und der Kopf ist ein anderer', async () => {
  const { request } = setup()
  const moved = { ...identity, head: 'b'.repeat(40) }
  expect(await request(repository, { op: 'list', ...moved })).toEqual({ reason: 'stale' })
})
it('vergleicht das Konto beim Lesen nur, wenn der Aufrufer eins nennt, und beginnt nach dem Abbruch nichts mehr', async () => {
  const { request, gh } = setup()
  const { login: _login, ...anyone } = identity
  expect(await request(repository, { op: 'list', ...anyone })).toMatchObject({ value: { runs: [current] } })
  expect(await request(repository, { op: 'list', ...anyone, login: 'Lin' })).toEqual({ reason: 'forbidden' })
  gh.mockClear()
  expect(await request(repository, { op: 'list', ...anyone }, AbortSignal.abort())).toHaveProperty('reason')
  expect(gh).not.toHaveBeenCalled()
})
it('verweigert fremde Konten, frühere Versuche und veränderte Köpfe vor dem Start', async () => {
  const { request, gh } = setup()
  for (const changed of [
    { login: 'Lin' },
    { repository: 'org/other' },
    { head: 'b'.repeat(40) },
    { attempt: 1 },
    { run: 7 }
  ]) {
    expect(await request(repository, { ...command, ...changed, op: 'rerun' })).toHaveProperty('reason')
  }
  expect(gh.mock.calls.some(([args]) => args.includes('POST'))).toBe(false)
  for (const op of ['failed', 'rerun'] as const)
    expect(await request(repository, { ...command, op })).toEqual({ value: { kind: 'queued' } })
  expect(gh.mock.calls.filter(([args]) => args.includes('POST')).map(([args]) => args[3])).toEqual([
    'repos/org/project/actions/runs/71/rerun-failed-jobs',
    'repos/org/project/actions/runs/71/rerun'
  ])
})
it('ordnet parallele Stufen, explizite Blocker und unauflösbare Kreise getrennt ein', () => {
  const make = (id: string, base: string, blockers: string[] = []) => ({
    id,
    branch: id,
    base,
    blockers,
    platform: null
  })
  const rows = stackOrder([make('c', 'a', ['b']), make('b', 'main'), make('a', 'main'), make('x', 'y'), make('y', 'x')])
  expect(rows.map((row) => [row.item.id, row.level])).toEqual([
    ['b', 1],
    ['a', 1],
    ['c', 2],
    ['x', null],
    ['y', null]
  ])
})
