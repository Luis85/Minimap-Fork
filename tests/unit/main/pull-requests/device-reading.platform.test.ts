/**
 * Was ein Gerät aus vielen Worktrees liest (performance/18): Je Durchgang ist jeder Pfad nur einmal geprüft, und was
 * gesperrt wird, fehlt im nächsten Durchgang, auch wenn sich an den Akten selbst nichts getan hat.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { pathPlatform } from '@src/main/adapters/platform'
import { repositoryView } from '@src/main/git/repository-view'
import { watchRecordFolders } from '@src/main/pull-requests/record-folders'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { dataFolderWorld, linkTo, type DataFolderWorld } from '@tests/files/data-folder-world'
import { recorded } from '@tests/support/pull-request-records'
import { pullRequestService } from '@tests/support/pull-request-service'

const LIMIT = { timeout: 60_000 }
const RECORDS = '.minimap/pull-requests'
const TICKETS = '.scratch/export/issues'
const TREES = ['eins', 'zwei', 'drei', 'vier']
const device = { kind: 'device' } as const

let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

/** Vier Worktrees und der Hauptordner, alle mit denselben Akten, die dieselben Tickets nennen. */
async function setup() {
  const tickets = ['01-a.md', '02-b.md'].map((name) => `${TICKETS}/${name}`)
  const ids = ['pr-a', 'pr-b', 'pr-c']
  const records = Object.assign({}, ...ids.map((id) => recorded(id, { title: `Titel ${id}`, tickets }).file))
  const credentials: string[] = []
  const made = await dataFolderWorld(
    'above',
    {},
    {
      credentials,
      beside: { '.git/HEAD': 'ref: refs/heads/main\n', ...records, ...Object.fromEntries(tickets.map((t) => [t, ''])) }
    }
  )
  world = made
  const { environment, rule, files, gitFiles } = made
  const worktrees: Record<string, AbsolutePath> = { main: environment }
  for (const name of TREES) {
    const tree = join(environment, '.claude', 'worktrees', name)
    worktrees[name] = absolutePath(tree)
    for (const [path, text] of Object.entries<string>(records)) {
      await mkdir(dirname(join(tree, path)), { recursive: true })
      await writeFile(join(tree, path), text)
    }
  }
  const watcher = fakeFileWatcher()
  const list = vi.fn()
  const guarded: typeof files.guarded = (closed) => {
    const seen = files.guarded!(closed)
    return { ...seen, list: (...call) => (list(call[0]), seen.list(...call)) }
  }
  /** Hält ein Lesen an, nachdem die Akten gelesen sind. */
  const branches = vi.fn(async (): Promise<undefined> => undefined)
  const service = pullRequestService({
    remote: { branches },
    files: { ...files, guarded },
    recordFolders: watchRecordFolders(watcher),
    git: {
      worktrees,
      view: (folder, viewer) => repositoryView(folder, { files: gitFiles, platform: pathPlatform }, viewer)
    }
  })
  const read = async () => {
    const answer = await service.readingFor(environment, device).list()
    if ('reason' in answer) throw new Error(answer.reason)
    return answer.value.items
  }
  const idsNow = async () => (await read()).map(({ id }) => id).sort()
  return { environment, credentials, data: made.data, rule, service, read, idsNow, list, branches }
}

it('fragt je Durchgang jeden Ordner nur einmal, gleich in wie vielen Worktrees die Akte liegt', LIMIT, async () => {
  const { rule, idsNow } = await setup()
  const single = vi.spyOn(rule, 'closedInRepository')
  const folders = vi.spyOn(rule, 'closedInRepositoryFolder')
  expect(await idsNow()).toEqual(['pr-a', 'pr-b', 'pr-c'])
  for (const asked of [single, folders]) {
    const questions = asked.mock.calls.map(([main, path]) => `${main}|${path}`)
    expect(questions).toEqual([...new Set(questions)])
  }
  expect(folders.mock.calls.filter(([, folder]) => folder === RECORDS)).toHaveLength(1)
  expect(single.mock.calls.filter(([, path]) => path.startsWith(RECORDS))).toEqual([])
})

it('eine Akte und ein Ticket, die zwischen zwei Durchgängen zu werden, fehlen ohne jede Meldung', LIMIT, async () => {
  const { environment, data, read, idsNow } = await setup()
  for (let i = 0; i < 3; i++) expect(await idsNow()).toEqual(['pr-a', 'pr-b', 'pr-c'])
  await writeFile(join(data, 'fremd.md'), 'x')
  for (const path of [`${RECORDS}/pr-b.md`, `${TICKETS}/02-b.md`]) {
    await rm(join(environment, path))
    await linkTo(join(data, 'fremd.md'), join(environment, path))
  }
  const items = await read()
  expect(items.map(({ id }) => id).sort()).toEqual(['pr-a', 'pr-c'])
  for (const { tickets } of items) expect(tickets).toEqual([`${TICKETS}/01-a.md`])
})

it('nennt die Liste der Zugangsdaten jetzt eine Akte, ist ihr Inhalt beim nächsten Abruf weg', LIMIT, async () => {
  const { read, service, environment, credentials } = await setup()
  for (let i = 0; i < 3; i++) await read()
  credentials.push('pr-b.md')
  expect(JSON.stringify(await read())).not.toContain('Titel pr-b')
  expect(JSON.stringify(await read())).toContain('Titel pr-a')
  expect(JSON.stringify(await service.list(environment))).not.toContain('Titel pr-b')
})

it('ohne Änderung liest ein erneuter Abruf keinen Worktree neu, für Gerät und Besitzer', LIMIT, async () => {
  const { read, service, environment, list } = await setup()
  await read()
  const first = await read()
  list.mockClear()
  expect(await read()).toEqual(first)
  await service.list(environment)
  expect(await service.places(environment)).toHaveProperty('value')
  expect(list).not.toHaveBeenCalled()
})

it('nach einer eigenen Änderung steht sie beim Nächsten da, ohne dass der Wächter sich meldet', LIMIT, async () => {
  const { service, environment, read } = await setup()
  for (let i = 0; i < 3; i++) await read()
  const listed = await service.list(environment)
  if ('reason' in listed) throw new Error(listed.reason)
  const moved = await service.change(environment, listed.value.revision, {
    kind: 'stage',
    id: 'pr-a',
    stage: 'refinement'
  })
  expect(moved).toHaveProperty('value')
  expect((await read()).find(({ id }) => id === 'pr-a')).toMatchObject({ stage: 'refinement' })
})

it('wer ändert, sieht selbst nach: Eine fremde Änderung ohne Meldung überschreibt niemand', LIMIT, async () => {
  const { service, environment, read } = await setup()
  for (let i = 0; i < 3; i++) await read()
  const listed = await service.list(environment)
  if ('reason' in listed) throw new Error(listed.reason)
  const path = join(environment, RECORDS, 'pr-a.md')
  const text = recorded('pr-a', { title: 'Von jemand anderem' }).file[`${RECORDS}/pr-a.md`]!
  await writeFile(path, text)
  const changes = [
    { kind: 'favorite', id: 'pr-a' },
    { kind: 'stage', id: 'pr-a', stage: 'refinement' }
  ] as const
  for (const change of changes)
    expect(await service.change(environment, listed.value.revision, change)).toEqual({ reason: 'stale' })
  expect(await readFile(path, 'utf8')).toBe(text)
})

it('wird eine Akte gesperrt, während noch gelesen wird, nennt sie keiner, der darauf wartet', LIMIT, async () => {
  const { credentials, read, branches, list } = await setup()
  await read()
  let go = () => {}
  branches.mockImplementationOnce(() => new Promise((done) => (go = () => done(undefined))))
  list.mockClear()
  const first = read()
  await vi.waitFor(() => expect(list).toHaveBeenCalled())
  await new Promise((done) => setTimeout(done, 100))
  credentials.push('pr-b.md')
  const second = read()
  await new Promise((done) => setTimeout(done, 20))
  go()
  for (const answer of [await second, await first]) expect(JSON.stringify(answer)).not.toContain('Titel pr-b')
})

it('ob ein Branch einen Pull Request bekommen darf, liest es frisch und nicht aus dem Gemerkten', LIMIT, async () => {
  const { service, environment, read, list } = await setup()
  for (let i = 0; i < 3; i++) await read()
  list.mockClear()
  await service.places(environment)
  expect(list).not.toHaveBeenCalled()
  await service.permits(environment, 'workspaces/kim')
  expect(list).toHaveBeenCalled()
  list.mockClear()
  await service.listNow(environment)
  expect(list).toHaveBeenCalled()
})
