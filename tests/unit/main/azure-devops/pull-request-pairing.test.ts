/** Koppeln mit Azure DevOps durch alle Schichten (azure-devops/10): Dienst, echtes Git, Datensatz; `az` ist gefälscht. */
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createAzurePullRequests } from '@src/main/azure-devops'
import { createPullRequests, sourcePlatform } from '@src/main/pull-requests'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { PrRemote } from '@src/shared/pr-remote'
import type { PrAction } from '@src/shared/pull-requests'
import { fakeAzureDevOps, fakeAzureWrites } from '@tests/fakes/azure-devops'
import { exec, ok, repo } from '../pull-requests/repo'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })
const AZURE = 'https://dev.azure.com/nordlicht/App/_git/app'
const REPOSITORY = 'nordlicht/App/app'

let folder: string
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-az-pair-')))
  // Eigene Einstellungen (etwa `filter.lfs`) verböten jeden lokalen Merge und verdeckten, was hier zu prüfen ist.
  const config = join(folder, 'gitconfig')
  await writeFile(config, '')
  vi.stubEnv('GIT_CONFIG_GLOBAL', config)
  vi.stubEnv('GIT_CONFIG_NOSYSTEM', '1')
})
afterEach(() => vi.unstubAllEnvs())
afterEach(() => rm(folder, { recursive: true, force: true, maxRetries: 5 }))

async function setup() {
  const { root, parts, contextId } = await repo(folder)
  const git = async (...args: string[]) => (await exec('git', args, { cwd: root, windowsHide: true })).stdout.trim()
  await git('remote', 'add', 'origin', AZURE)
  const azure = fakeAzureDevOps()
  const writes = fakeAzureWrites()
  // Die Verbindung schreibt den Namen anders als `origin`: Der Dienst unterscheidet Groß- und Kleinschreibung nicht.
  const place: { connection: { organization: string; project: string } | undefined } = {
    connection: { organization: 'Nordlicht', project: 'app' }
  }
  const source = createAzurePullRequests({
    azure,
    writes,
    readOrigin: () => git('remote', 'get-url', 'origin'),
    confirmed: async () => place.connection && { connection: place.connection }
  })
  const port = parts.ports.pullRequestGit.withPlatform!((env) => sourcePlatform(() => source, env as AbsolutePath))
  parts.git.nativeFolders.claimWriter = async () => ({ value: { dispose: () => undefined } })
  const service = createPullRequests({ ...parts, ports: { pullRequestGit: port } })
  const input = { title: 'CSV', description: 'Lokal', branch: 'feature/csv', base: 'main', tickets: [], contextId }
  const { id, worktree } = ok(await service.create(root, input))
  const file = join(worktree!, '.minimap', 'pull-requests', id + '.md')
  await writeFile(file, (await readFile(file, 'utf8')).replace('assignees: []', 'assignees: [Kim, Rae]'))
  const at = ['-C', worktree!, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid']
  const commit = async () => {
    await git(...at, 'add', '-A')
    await git(...at, 'commit', '-q', '-m', 'CSV')
    return git('rev-parse', 'feature/csv')
  }
  const head = await commit()
  const base = await git('rev-parse', 'main')
  azure.account.mockResolvedValue({ value: { id: 'ich', name: 'Kim' } })
  azure.branchTip.mockResolvedValue({ value: base })
  azure.pullRequestThreads.mockResolvedValue({ value: [] })
  azure.pullRequest.mockResolvedValue({
    value: {
      number: 12,
      title: 'CSV',
      description: 'Fern',
      status: 'active',
      draft: false,
      source: 'refs/heads/feature/csv',
      target: 'refs/heads/main',
      head,
      author: { id: 'andere', name: 'Alex Süd' },
      reviewers: [],
      labels: [],
      repository: 'app',
      project: 'App',
      fork: false
    }
  })
  const change = async (action: PrAction) => service.change(root, ok(await service.list(root)).revision, action)
  const remote = (request: PrRemote) => change({ kind: 'remote', id, request })
  const record = () => readFile(file, 'utf8')
  const item = async () => ok(await service.list(root)).items.find((pr) => pr.id === id)
  const calls = () =>
    [...Object.values(azure), ...Object.values(writes)].reduce((sum, { mock }) => sum + mock.calls.length, 0)
  const pair = { op: 'pair', repository: REPOSITORY, number: 12, head, base } as const
  const version = { repository: REPOSITORY, number: 12, head, login: 'Kim', account: 'ich' }
  const merge = { kind: 'merge', id, head, base } as const
  return {
    parts,
    commit,
    port,
    root,
    git,
    service,
    azure,
    writes,
    place,
    file,
    change,
    remote,
    record,
    item,
    calls,
    pair,
    version,
    merge,
    id,
    worktree: dirname(dirname(dirname(file)))
  }
}

it('koppelt und löst wieder; lokale Zuweisungen bleiben, und im Datensatz steht kein Name vom Dienst', async () => {
  const { remote, record, item, pair } = await setup()
  ok(await remote(pair))
  const text = await record()
  expect(text).toContain('schema_version: 4')
  expect(text).toMatch(/azure_devops:\n {2}repository: Nordlicht\/app\/app\n {2}number: 12\n {2}state: open/)
  expect(text).not.toMatch(/Alex|dev\.azure\.com|\bich\b/)
  expect(await item()).toMatchObject({
    assignees: ['Kim', 'Rae'],
    platform: { kind: 'azure-devops', number: 12, url: 'https://dev.azure.com/Nordlicht/app/_git/app/pullrequest/12' }
  })
  ok(await remote({ op: 'unpair', repository: REPOSITORY, number: 12 }))
  expect(await record()).toContain('schema_version: 3')
  expect(await record()).not.toContain('azure_devops')
  expect(await item()).toMatchObject({ assignees: ['Kim', 'Rae'], platform: null })
})
it('koppelt keinen Fork und keinen veralteten Stand; der Datensatz bleibt, wie er ist', async () => {
  const { azure, remote, record, pair } = await setup()
  const before = await record()
  expect(await remote({ ...pair, head: 'c'.repeat(40) })).toEqual({ reason: 'stale' })
  expect(azure.pullRequest).not.toHaveBeenCalled()
  const answer = await azure.pullRequest({} as never, 12, new AbortController().signal)
  if ('reason' in answer) throw Error(answer.reason)
  azure.pullRequest.mockResolvedValue({ value: { ...answer.value, fork: true } })
  expect(await remote(pair)).toEqual({ reason: 'forbidden' })
  expect(await record()).toBe(before)
})
it('kommentiert mit den Angaben der Rückfrage und holt die Beschreibung in den Datensatz', async () => {
  const { root, id, service, writes, remote, record, pair } = await setup()
  ok(await remote(pair))
  const { discussion } = ok(await service.inspect(root, id))
  expect(discussion).toMatchObject({ repository: REPOSITORY, login: 'Kim', account: 'ich', description: 'Fern' })
  const { description: previous, threads: _threads, ...version } = discussion!
  writes.comment.mockImplementation(async (_at, text) => ({ value: { author: 'ich', text } }))
  ok(await remote({ ...version, op: 'comment', body: 'Hallo', reply: null }))
  expect(writes.comment).toHaveBeenCalledOnce()
  expect(await remote({ ...version, op: 'push', previous, local: 'veraltet' })).toEqual({ reason: 'stale' })
  ok(await remote({ ...version, op: 'pull', previous, local: 'Lokal' }))
  expect(await record()).toContain('\nFern\n')
  expect(await record()).toContain('schema_version: 4')
})
it('gibt einen unbekannten Ausgang bis zum Aufrufer weiter', async () => {
  const { parts, writes, remote, pair, version } = await setup()
  ok(await remote(pair))
  const comment = { ...version, op: 'comment', body: 'Hallo', reply: null } as const
  writes.comment.mockResolvedValueOnce({ reason: 'maybe-written' })
  expect(await remote(comment)).toEqual({ reason: 'maybe-written' })
  writes.comment.mockRejectedValueOnce(new Error('weg'))
  expect(await remote(comment)).toEqual({ reason: 'maybe-written' })
  // Geschrieben, aber danach scheitert der eigene Stand.
  writes.comment.mockImplementationOnce(async (_at, text) => {
    vi.spyOn(parts.prProfile.records, 'change').mockImplementationOnce(() => {
      throw Error('Platte voll')
    })
    return { value: { author: 'ich', text } }
  })
  expect(await remote(comment)).toEqual({ reason: 'maybe-written' })
})

it('fragt bei fremdem origin oder unbestätigtem Projekt nichts, bleibt gekoppelt und mergt nicht lokal', async () => {
  const setting = await setup()
  const { port, root, id, git, service, place, change, remote, record, item, calls, pair, version, merge } = setting
  ok(await remote(pair))
  const [before, main, asked] = [await record(), await git('rev-parse', 'main'), calls()]
  for (const [origin, connection] of [
    ['https://dev.azure.com/nordlicht/App/_git/anderes', place.connection],
    ['https://github.com/x/y.git', place.connection],
    [AZURE, undefined]
  ] as const) {
    await git('remote', 'set-url', 'origin', origin)
    place.connection = connection
    await service.inspect(root, id)
    expect(await remote({ ...version, op: 'comment', body: 'Hallo', reply: null }), origin).toHaveProperty('reason')
    expect(await change(merge)).toEqual({ reason: 'unapproved' })
    // Auch am Dienst vorbei, also ohne die Prüfung der Freigabe.
    for (const repository of [REPOSITORY, 'x/y'])
      expect(await port.run(root, (await item())!, { ...merge, repository, login: 'Kim' })).toHaveProperty('reason')
    expect(await change({ ...merge, kind: 'integrated' })).toEqual({ reason: 'blocked' })
    expect((await item())?.platform?.kind).toBe('azure-devops')
  }
  expect(calls()).toBe(asked)
  expect(await git('rev-parse', 'main')).toBe(main)
  expect(await record()).toBe(before)
})
it('hält einen Datensatz mit bösartigen Angaben für ungültig: kein Aufruf, kein lokaler Merge', async () => {
  const { root, git, service, file, change, remote, record, calls, pair, merge } = await setup()
  ok(await remote(pair))
  const text = await record()
  const [main, asked] = [await git('rev-parse', 'main'), calls()]
  for (const [from, to] of [
    ['repository: Nordlicht/app/app', 'repository: "Nordlicht/app/@geheim.txt"'],
    ['repository: Nordlicht/app/app', 'repository: https://evil.example/app'],
    ['number: 12', 'number: --output=x']
  ] as const) {
    expect(text).toContain(from)
    await writeFile(file, text.replace(from, to))
    expect(ok(await service.list(root))).toMatchObject({ items: [], invalid: 1 })
    expect(await change(merge)).toEqual({ reason: 'missing' })
  }
  expect(await git('rev-parse', 'main')).toBe(main)
  expect(calls()).toBe(asked)
})
it.each(['älteren', 'unlesbaren'] as const)(
  'hält eine ältere Kopie neben einem unlesbaren Datensatz für einen Konflikt, geöffnet mit dem %s',
  async (opened) => {
    const { parts, git, service, remote, record, commit, pair, file, worktree, id } = await setup()
    const old = absolutePath(join(folder, 'alt'))
    await git('worktree', 'add', '-q', '-b', 'alt', old, 'feature/csv')
    const list = parts.git.nativeFolders.list
    parts.git.nativeFolders.list = async (env) => {
      const known = await list(env)
      return 'value' in known ? { value: [...known.value, { key: old, path: old, busy: false }] } : known
    }
    ok(await remote(pair))
    await writeFile(file, (await record()).replace('schema_version: 4', 'schema_version: 5'))
    const version = { id, head: await commit(), base: pair.base }
    const main = await git('rev-parse', 'main')
    const at = opened === 'älteren' ? old : absolutePath(worktree)
    for (const kind of ['approve', 'merge', 'publish'] as const) {
      const { revision } = ok(await service.list(at))
      expect(await service.change(at, revision, { ...version, kind }), kind).toEqual({ reason: 'conflict' })
    }
    expect(await git('rev-parse', 'main')).toBe(main)
  }
)
it('mergt einen gekoppelten PR auch nach der Freigabe nicht lokal', async () => {
  const { git, change, remote, item, pair, id, azure, commit } = await setup()
  ok(await remote(pair))
  const head = await commit()
  const answer = await azure.pullRequest({} as never, 12, new AbortController().signal)
  if ('reason' in answer) throw Error(answer.reason)
  azure.pullRequest.mockResolvedValue({ value: { ...answer.value, head } })
  const merge = { kind: 'merge', id, head, base: pair.base } as const
  azure.pullRequestPolicies.mockResolvedValue({ value: [{ name: 'Build', status: 'approved', required: true }] })
  azure.pullRequestRuns.mockResolvedValue({ value: [] })
  azure.pullRequestStatuses.mockResolvedValue({ value: [] })
  azure.pullRequestIteration.mockResolvedValue({ value: 1 })
  ok(await change({ ...merge, kind: 'approve' }))
  const main = await git('rev-parse', 'main')
  const action = { ...merge, repository: REPOSITORY, login: 'Kim', strategy: 'merge' } as const
  expect(await change(action)).toEqual({ reason: 'unsupported' })
  expect(await git('rev-parse', 'main')).toBe(main)
  expect((await item())?.id).toBe(id)
})
