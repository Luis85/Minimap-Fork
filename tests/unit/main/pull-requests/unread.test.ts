/**
 * Akten, die sich als Ganzes nicht lesen lassen (native-pull-requests/29, Kriterium 4): Sie bleiben in der Liste, mit
 * Datei und Grund, und nichts geht mit ihnen, bis die Datei repariert ist.
 */
import { describe, expect, it } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { projectPullRequests, scan } from '@src/main/pull-requests/files'
import { combine, loadState } from '@src/main/pull-requests/state'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import type { EnvironmentFiles, FolderEntry } from '@src/main/ports/environment-files'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { validDependencies } from '@src/shared/pr-dependencies'
import type { PrAction, PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { base, github, head, id, root, setup, ticket } from './unsavable.testutil'

const folder = '.minimap/pull-requests'
const file = `${folder}/pr-csv.md`
const conflict = (text: string) =>
  text.replace(/^title: .*$/m, '<<<<<<< HEAD\n$&\n=======\ntitle: Anderer Titel\n>>>>>>> feature/csv')

/** Je Weg, auf dem eine Akte früher still aus der Liste fiel: die kaputte Datei und der erwartete Grund. */
const faults: [name: string, broken: (text: string) => string, damage: Partial<PullRequest['damage']>][] = [
  ['ein Fehler vor id', (text) => text.replace('---\n', '---\n"offen\n'), { kind: 'syntax' }],
  ['Konfliktmarken um title', conflict, { kind: 'syntax' }],
  ['Konfliktmarken um die ganze Datei', (text) => `<<<<<<< HEAD\n${text}`, { kind: 'no-head' }],
  ['ein Kopf ohne Ende', (text) => text.replace('\n---\n', '\n'), { kind: 'no-head' }],
  ['eine leere Datei', () => '', { kind: 'no-head' }],
  ['ein zu großer Kopf', (text) => text.replace('\n---\n', `\n# ${'x'.repeat(70_000)}\n---\n`), { kind: 'too-large' }],
  ['eine zu große Datei', (text) => text + 'x'.repeat(1024 * 1024), { kind: 'too-large' }],
  ['ein fehlender Titel', (text) => text.replace(/^title: .*\n/m, ''), { kind: 'not-valid', field: 'title' }],
  [
    'eine unbekannte Stufe',
    (text) => text.replace(/^stage: .*$/m, 'stage: geplant'),
    { kind: 'not-valid', field: 'stage' }
  ],
  ['eine andere ID', (text) => text.replace(/^id: .*$/m, 'id: pr-andere'), { kind: 'other-id' }],
  [
    'eine neuere Fassung',
    (text) => text.replace(/^schema_version: .*$/m, 'schema_version: 5'),
    { kind: 'newer-version' }
  ]
]

/** Jede Aktion, die auf einen einzelnen Pull Request zielt. */
const actions: PrAction[] = [
  { kind: 'favorite', id },
  { kind: 'stage', id, stage: 'in-review' },
  { kind: 'edit', id, title: 'Neu', description: '', tickets: [] },
  { kind: 'schedule', id, tickets: [ticket] },
  { kind: 'assign', id, contextId: null },
  { kind: 'dependencies', id, request: { op: 'blockers', refs: ['#1'] } },
  { kind: 'approve', id, head, base },
  { kind: 'integrated', id, head, base },
  { kind: 'fastlane', id, on: true },
  { kind: 'push', id, head, base },
  { kind: 'publish', id, head, base, repository: 'user/repo', login: 'ann' },
  { kind: 'merge', id, head, base, repository: 'user/repo', login: 'ann' },
  { kind: 'remote', id, request: { op: 'pair', number: 42, repository: 'user/repo', head, base } }
] as PrAction[]

describe('nicht lesbare Akte', () => {
  it.each(faults)('%s: bleibt in der Liste, mit Datei und Grund', async (_name, broken, damage) => {
    const { text, write, shown, service } = await setup('')
    await write(broken(text))
    const { item } = await shown()
    expect(item).toMatchObject({ id, local: true, damage: { ...damage, file, unread: true } })
    expect(['CSV', id]).toContain(item.title)
    expect(item).toMatchObject({ branch: null, base: null, platform: null, blockers: [], tickets: [] })
    expect(await service.list(root)).toMatchObject({ value: { invalid: 1 } })
  })

  it('zeigt, was sich lesen ließ, und nennt die Zeile', async () => {
    const { text, write, shown } = await setup('')
    await write(text.replace(/^id: .*\n/m, '').replace('\n---\n', '\n"offen\n---\n'))
    expect((await shown()).item).toMatchObject({ title: 'CSV', description: 'Export' })
    await write(text.replace(/^title: .*$/m, 'title: 7'))
    // Die unmarkierte Zahl ist ein Titel (E335). Nur ein ausdrücklich typisierter Wert braucht den Ersatz.
    const { item } = await shown()
    expect(item).toMatchObject({ title: '7', stage: 'ideation', description: 'Export' })
    expect(item.damage).toBeUndefined()
    await write(text.replace(/^title: .*$/m, 'title: !!int 7'))
    expect((await shown()).item).toMatchObject({ title: id, stage: 'ideation', description: 'Export' })
    await write(text.replace('---\n', '---\n"offen\n'))
    expect((await shown()).item.damage?.line).toBeGreaterThan(1)
  })

  it.each(actions)('lehnt $kind ab, ohne Aufruf der Plattform und ohne die Datei zu ändern', async (action) => {
    const { text, write, now, change, shown, run, interact, claimWriter, packageTickets } = await setup('')
    const broken = conflict(text).replace(/^id: .*\n/m, '')
    await write(broken)
    const before = await shown()
    expect(await change(action)).toEqual({ reason: 'damaged' })
    expect(await now()).toBe(broken)
    expect(await shown()).toEqual(before)
    for (const call of [run, interact, claimWriter, packageTickets]) expect(call).not.toHaveBeenCalled()
  })

  it('hat weder Vergleich noch Ort', async () => {
    const { write, service } = await setup('')
    await write('')
    expect(await service.inspect(root, id)).toEqual({ reason: 'damaged' })
    expect(await service.inspect(root, id, undefined, true)).toEqual({ reason: 'damaged' })
    expect(await service.fetchCommits(root, id)).toEqual({ reason: 'damaged' })
    expect(await service.place(root, id)).toEqual({ reason: 'damaged' })
  })

  it('lässt sich nach der Reparatur ohne Neustart speichern', async () => {
    const { text, write, shown, change, now } = await setup('')
    await write(conflict(text))
    const before = await shown()
    await write(text)
    const after = await shown()
    expect(after.revision).not.toBe(before.revision)
    expect(after.item.damage).toBeUndefined()
    expect(await change({ kind: 'stage', id, stage: 'in-review' })).toMatchObject({ value: { invalid: 0 } })
    expect(await now()).toContain('stage: in-review')
  })
})

const draft = { contextId: 'work', title: 'Andere', description: '', branch: 'andere', base: 'main', tickets: [] }
const other = writeRecord(newRecord('pr-andere', draft))
const [second, third] = [absolutePath('/zwei'), absolutePath('/drei')]

/** Ein Projekt mit weiteren Arbeitskopien, jede mit eigenen Dateien; `late` antwortet zuletzt. */
function copies(contents: [folder: AbsolutePath, files: Record<string, string>][], late?: AbsolutePath) {
  const byRoot = new Map(contents.map(([at, texts]) => [at, memoryFiles(texts)]))
  const all = [...byRoot.keys()]
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: all.map((at, i) => `worktree ${at}\nHEAD ${head}\nbranch refs/heads/b${i}\n\n`).join('')
  })
  git.nativeFolders.list = async () => ({ value: all.map((path) => ({ path, key: path, busy: false })) })
  const files = {
    ...memoryFiles({}),
    list: async (...[at, ...rest]: Parameters<EnvironmentFiles['list']>) => {
      if (at === late) await new Promise((done) => setTimeout(done, 5))
      return byRoot.get(at)!.list(at, ...rest)
    },
    readText: (...[at, ...rest]: Parameters<EnvironmentFiles['readText']>) => byRoot.get(at)!.readText(at, ...rest)
  }
  return scan(files, root, git)
}

describe('Zählen und Zuordnen', () => {
  it('zählt keine Datei, die erkennbar keine Akte ist', async () => {
    const files = memoryFiles({
      [`${folder}/README.md`]: '# Akten\n\n```yaml\nschema_version: 3\n```\n',
      [`${folder}/vorlage.md`]: '---\nname: Vorlage\n---\nText\n',
      [`${folder}/pr-andere.md`]: other
    })
    const { records, unread, invalid } = await scan(files, root, fakeGit())
    expect([[...records.keys()], unread.size, invalid]).toEqual([['pr-andere'], 0, 0])
  })

  it('erkennt eine Akte mit eigenem Namen an Fassung oder ID', async () => {
    const files = memoryFiles({
      [`${folder}/eigene.md`]: '---\nschema_version: 3\n---\n',
      [`${folder}/nur-id.md`]: '---\nid: nur-id\n---\n',
      [`${folder}/konflikt.md`]: '<<<<<<< HEAD\n---\nschema_version: 3\n---\n',
      [`${folder}/vertippt.md`]: '-- -\nschema_version: 3\n---\n'
    })
    const { unread, invalid } = await scan(files, root, fakeGit())
    expect([[...unread.keys()].sort(), invalid]).toEqual([['eigene', 'konflikt', 'nur-id', 'vertippt'], 4])
  })

  it.each([
    ['outside', 'unreadable'],
    ['not-text', 'unreadable'],
    ['failed', 'unreadable'],
    ['too-large', 'too-large'],
    ['missing', undefined]
  ] as const)(
    'nennt eine Datei, die sich nicht öffnen lässt (%s), außer sie fehlt inzwischen',
    async (reason, kind) => {
      const files = { ...memoryFiles({ [`${folder}/eigene.md`]: other }), readText: async () => ({ reason }) }
      const { unread, invalid } = await scan(files, root, fakeGit())
      expect(unread.get('eigene')?.item.damage?.kind).toBe(kind)
      expect(invalid).toBe(kind ? 1 : 0)
    }
  )

  it('zeigt auch eine Akte, deren Namen Minimap nicht öffnet, und einen Ordner, der wie eine heißt', async () => {
    const memory = memoryFiles({ [`${folder}/x.txt`]: '' })
    const names: FolderEntry[] = [
      { name: 'pr-a\\b.md', kind: 'file' },
      { name: 'pr-ordner.md', kind: 'folder' },
      { name: 'bilder.md', kind: 'folder' }
    ]
    const { unread, invalid } = await scan({ ...memory, list: async () => names }, root, fakeGit())
    expect([[...unread.keys()], invalid]).toEqual([['pr-a\\b', 'pr-ordner'], 2])
    expect(unread.get('pr-a\\b')?.item.damage?.kind).toBe('unreadable')
  })

  it('zählt eine Akte einmal, auch wenn sie in jeder Arbeitskopie liegt, und nennt sonst den Ordner', async () => {
    const { unread, invalid } = await copies([
      [root, { [file]: '' }],
      [second, { [file]: '', [`${folder}/pr-neu.md`]: '' }]
    ])
    expect(invalid).toBe(2)
    expect(unread.get(id)?.item.damage).toEqual({ kind: 'no-head', file, unread: true })
    expect(unread.get('pr-neu')?.item.damage).toMatchObject({ folder: second })
  })

  it.each([second, third])('nennt immer denselben Ordner, auch wenn %s zuletzt antwortet', async (late) => {
    const broken = { [file]: '' }
    const { unread } = await copies(
      [
        [root, {}],
        [second, broken],
        [third, broken]
      ],
      late
    )
    expect(unread.get(id)?.item.damage).toMatchObject({ folder: third })
  })

  it('zeigt neben einer lesbaren Kopie keine zweite Zeile, nennt an ihr den Grund und sperrt sie', async () => {
    const place = `${folder}/pr-andere.md`
    const { records, unread, conflicts, invalid } = await copies([
      [root, { [place]: '' }],
      [second, { [place]: other }]
    ])
    expect([unread.size, [...conflicts], invalid]).toEqual([0, ['pr-andere'], 1])
    expect(records.get('pr-andere')?.item.damage).toEqual({ kind: 'no-head', file: place, shown: second })
  })

  it('verdeckt keinen Pull Request der Plattform mit derselben ID', async () => {
    const remote: PullRequest = { ...newRecord('github-user--repo-42', draft), platform: github, local: false }
    const files = memoryFiles({ [`${folder}/github-user--repo-42.md`]: '---\nid: github-user--repo-42\n---\n' })
    const { unread } = await scan(files, root, fakeGit())
    const state = { ...loadState(jsonPullRequests(memoryAppData().appData), 'project')!, remote: [remote] }
    const items = combine(
      state,
      [],
      [...unread.values()].map(({ item }) => item)
    )
    expect(items.map((item) => [item.id, item.local, item.platform?.number])).toEqual([
      ['github-user--repo-42', false, 42],
      [`${folder}/github-user--repo-42.md`, true, undefined]
    ])
  })

  it('ist kein neuer Blocker; einer, der schon in der Akte steht, darf bleiben', async () => {
    const { write, shown } = await setup('')
    await write('')
    const { item } = await shown()
    const pr = newRecord('pr-andere', draft)
    const request = { op: 'blockers' as const, refs: [id] }
    expect(validDependencies(pr, [pr, item], request)).toBe(false)
    expect(validDependencies({ ...pr, blockers: [id] }, [pr, item], request)).toBe(true)
  })

  it('fehlt auf der Projektkarte', async () => {
    const files = memoryFiles({ [file]: '', [`${folder}/pr-andere.md`]: other })
    expect((await projectPullRequests(files, root, fakeGit())).map((item) => item.id)).toEqual(['pr-andere'])
  })
})
