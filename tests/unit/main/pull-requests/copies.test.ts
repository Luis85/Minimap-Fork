/** Eine Akte in mehreren Arbeitskopien (native-pull-requests/33): welche gilt, und was ohne Antwort geschieht. */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as fc from 'fast-check'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createPullRequests } from '@src/main/pull-requests'
import { persist, scan } from '@src/main/pull-requests/files'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { PrAction, PullRequest } from '@src/shared/pull-requests'
import { fakeGit } from '@tests/fakes/git'
import { exec, ok, repo } from './repo'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-kopien-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const id = 'pr-csv'
const name = `.minimap/pull-requests/${id}.md`
const draft = { contextId: 'work', title: 'CSV', description: 'Export', branch: 'csv', base: 'main', tickets: [] }
const record = (fields: Partial<PullRequest> = {}) => writeRecord({ ...newRecord(id, draft), ...fields })
const mine = record()
const others = record({ title: 'Andere Fassung' })
const broken = mine.replace('\n---\n', '\n}\nnotiz: a\n---\n')
/** Statt eines Textes: Unter dem Namen der Akte liegt ein Ordner. */
const FOLDER = '(Ordner)'
/** Kopien, die sich als Ganzes nicht lesen lassen (M2-86), und ihr Grund. */
const unreadable: [kind: string, text: string, reason: string][] = [
  ['unbekannte Stufe', mine.replace(/^stage: .*$/m, 'stage: geplant'), 'not-valid'],
  ['Kopf ohne Ende', mine.replace('\n---\n', '\n'), 'no-head'],
  ['zu groß', mine + 'x'.repeat(1024 * 1024), 'too-large'],
  ['ein Ordner statt der Datei', FOLDER, 'unreadable']
]
const isUnreadable = (text: string | undefined) => unreadable.some(([, one]) => one === text)

async function write(root: string, text: string) {
  await rm(join(root, name), { recursive: true, force: true })
  await mkdir(join(root, '.minimap', 'pull-requests', ...(text === FOLDER ? [`${id}.md`] : [])), { recursive: true })
  if (text !== FOLDER) await writeFile(join(root, name), text)
}
const read = (root: string) =>
  readFile(join(root, name), 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EISDIR') return FOLDER
    throw error
  })

interface Tree {
  /** Ohne Branch steht der Ordner auf einem losgelösten Commit. */
  branch?: string
  text?: string
  /** Git nennt ihn, Minimap kann ihn aber nicht lesen. */
  hidden?: true
}
/** Ordner mit je einer Kopie; der erste ist geöffnet. */
async function trees(list: Tree[]) {
  const roots = list.map((_, i) => absolutePath(join(folder, 'baum' + i)))
  for (const [i, { text }] of list.entries()) {
    await mkdir(roots[i]!)
    if (text !== undefined) await write(roots[i]!, text)
  }
  const git = fakeGit()
  const head = 'a'.repeat(40)
  git.workflow.listWorktrees = async () => ({
    value: list
      .map(
        ({ branch }, i) =>
          `worktree ${roots[i]}\nHEAD ${head}\n${branch ? `branch refs/heads/${branch}` : 'detached'}\n\n`
      )
      .join('')
  })
  git.nativeFolders.list = async () => ({
    value: roots.filter((_, i) => !list[i]!.hidden).map((path) => ({ path, key: path, busy: false }))
  })
  const open = () => scan(environmentFiles, roots[0]!, git)
  return { roots, open }
}
const main = { branch: 'main' }
const root = { branch: 'minimap/root' }

describe('Welche Kopie gilt', () => {
  it.each<[string, Tree[], number]>([
    [
      'Branch nirgends, gleiche Fassung',
      [
        { ...main, text: mine },
        { ...root, text: mine }
      ],
      0
    ],
    [
      'Branch nirgends, andere Fassung',
      [
        { ...main, text: mine },
        { ...root, text: others }
      ],
      0
    ],
    [
      'Branch im geöffneten Ordner',
      [
        { branch: 'csv', text: mine },
        { ...main, text: others }
      ],
      0
    ],
    [
      'Branch in einem anderen Ordner',
      [
        { ...main, text: others },
        { branch: 'csv', text: mine }
      ],
      1
    ],
    [
      'Branch im letzten von drei Ordnern',
      [
        { ...main, text: others },
        { ...root, text: broken },
        { branch: 'csv', text: mine }
      ],
      2
    ],
    [
      'Akte ohne Branch',
      [
        { ...main, text: record({ branch: null }) },
        { ...root, text: others.replace('branch: csv', 'branch: null') }
      ],
      0
    ],
    ['geöffneter Ordner ohne Branch', [{ text: mine }, { ...main, text: others }], 0],
    [
      'geöffnet ist ein Worktree',
      [
        { ...root, text: mine },
        { ...main, text: others }
      ],
      0
    ],
    [
      'der Ordner des Branches hat keine Kopie',
      [{ ...main, text: mine }, { ...root, text: others }, { branch: 'csv' }],
      0
    ],
    ['nur in zwei anderen Ordnern, gleich', [main, { ...root, text: mine }, { branch: 'x', text: mine }], 1],
    [
      'anderer Branch in der zweiten Fassung, beide nirgends',
      [
        { ...main, text: mine },
        { ...root, text: record({ branch: 'neu' }) }
      ],
      0
    ]
  ])('%s', async (_, list, expected) => {
    const { roots, open } = await trees(list)
    const { records, conflicts, invalid } = await open()
    expect(records.get(id)?.root).toBe(roots[expected])
    expect([[...conflicts], invalid, records.get(id)?.item.damage]).toEqual([[], 0, undefined])
  })

  it('liest zwei Worktrees mit demselben losgelösten Commit nicht als Fassungen', async () => {
    const { roots, open } = await trees([{ ...main, text: mine }, { text: others }, { text: broken }])
    const { records, conflicts } = await open()
    expect([records.get(id)?.root, conflicts.size]).toEqual([roots[0], 0])
  })

  it('nimmt eine heile Kopie im geöffneten Ordner und zeigt dort einen Schaden', async () => {
    const healthy = await trees([
      { ...main, text: mine },
      { ...root, text: broken }
    ])
    expect((await healthy.open()).records.get(id)?.item.damage).toBeUndefined()
    await write(healthy.roots[0]!, broken)
    await write(healthy.roots[1]!, mine)
    const { records, conflicts, invalid } = await healthy.open()
    expect(records.get(id)?.item.damage).toMatchObject({ kind: 'syntax', file: name })
    expect([conflicts.size, invalid]).toEqual([0, 0])
  })
})

describe('Ohne Antwort', () => {
  it.each<[string, Tree[], shown: number, second: number]>([
    ['zwei andere Ordner', [main, { ...root, text: mine }, { branch: 'x', text: others }], 1, 2],
    [
      'weder der Ordner des Branches noch der geöffnete hat eine Kopie',
      [main, { ...root, text: mine }, { branch: 'x', text: others }, { branch: 'csv' }],
      1,
      2
    ],
    [
      'der Ordner des Branches ist nicht zu lesen',
      [
        { ...main, text: mine },
        { ...root, text: others },
        { branch: 'csv', hidden: true }
      ],
      0,
      1
    ],
    [
      'anderer Branch, einer ausgecheckt',
      [
        { ...main, text: mine },
        { branch: 'neu', text: record({ branch: 'neu' }) }
      ],
      0,
      1
    ],
    [
      'erst die dritte Kopie ist anders',
      [main, { ...root, text: mine }, { branch: 'x', text: mine }, { branch: 'y', text: others }],
      1,
      3
    ]
  ])('nennt den zweiten Ordner und zählt nichts als nicht lesbar: %s', async (_, list, shown, second) => {
    const { roots, open } = await trees(list)
    const { records, conflicts, invalid } = await open()
    expect([records.get(id)?.root, [...conflicts], invalid]).toEqual([roots[shown], [id], 0])
    expect(records.get(id)?.item.damage).toEqual({
      ...{ kind: 'copies', file: name, folder: roots[second] },
      ...(shown > 0 && { shown: roots[shown] })
    })
  })

  it('zeigt neben einer Datei, die sich nicht lesen lässt, deren Schaden statt der zwei Fassungen', async () => {
    const list = [main, { ...root, text: mine }, { branch: 'x', text: others }, { branch: 'y', text: '' }]
    const { roots, open } = await trees(list)
    const { records, invalid } = await open()
    expect(records.get(id)?.item.damage).toEqual({
      ...{ kind: 'no-head', file: name, folder: roots[3], shown: roots[1] }
    })
    expect(invalid).toBe(1)
  })
})

describe('Neben einer Kopie, die sich nicht lesen lässt (M2-86)', () => {
  it.each(unreadable)('gilt die heile maßgebliche ohne Sperre: %s', async (_, text) => {
    const lists: [Tree[], number][] = [
      [
        [
          { ...main, text: mine },
          { ...root, text }
        ],
        0
      ],
      [
        [
          { ...main, text },
          { ...root, text: others },
          { branch: 'csv', text: mine }
        ],
        2
      ],
      [[{ ...main, text: mine }, { ...root, text }, { branch: 'csv' }], 0]
    ]
    for (const [list, leader] of lists) {
      const { roots, open } = await trees(list)
      const { records, conflicts, unread, invalid } = await open()
      expect(records.get(id)).toMatchObject({ root: roots[leader] })
      expect(records.get(id)?.item.damage).toBeUndefined()
      expect([conflicts.size, unread.size, invalid]).toEqual([0, 0, 0])
      for (const one of roots) await rm(one, { recursive: true })
    }
  })

  it.each(unreadable)('sperrt sie im maßgeblichen Ordner und ohne Antwort: %s', async (_, text, kind) => {
    const lists: [Tree[], damaged: number, shown: number][] = [
      [
        [
          { ...main, text },
          { ...root, text: mine }
        ],
        0,
        1
      ],
      [
        [
          { ...main, text: mine },
          { ...root, text: others },
          { branch: 'csv', text }
        ],
        2,
        0
      ],
      // Auch wenn die gezeigte Kopie selbst beschädigt ist: Zu reparieren ist die maßgebliche.
      [
        [
          { ...main, text: broken },
          { branch: 'csv', text }
        ],
        1,
        0
      ],
      [[main, { ...root, text: mine }, { branch: 'x', text }], 2, 1],
      [
        [
          { ...main, text: mine },
          { ...root, text },
          { branch: 'csv', hidden: true }
        ],
        1,
        0
      ]
    ]
    for (const [list, damaged, shown] of lists) {
      const { roots, open } = await trees(list)
      const { records, conflicts, invalid } = await open()
      expect([records.get(id)?.root, [...conflicts], invalid]).toEqual([roots[shown], [id], 1])
      expect(records.get(id)?.item.damage).toEqual({
        ...{ kind, file: name, ...(kind === 'not-valid' && { field: 'stage' }) },
        ...(damaged > 0 && { folder: roots[damaged] }),
        ...(shown > 0 && { shown: roots[shown] })
      })
      for (const one of roots) await rm(one, { recursive: true })
    }
  })

  it('sperrt sie im Ordner des anderen Branches, den sie sicher nennt', async () => {
    const [, text] = unreadable[0]!
    const renamed = text.replace('branch: csv', 'branch: neu')
    const { roots, open } = await trees([
      { ...main, text: mine },
      { branch: 'neu', text: renamed }
    ])
    const { records, conflicts } = await open()
    expect([records.get(id)?.item.damage, conflicts.size]).toMatchObject([{ kind: 'not-valid', folder: roots[1] }, 1])
    // Ist der Branch nirgends ausgecheckt, gilt wie bei zwei lesbaren Fassungen die im geöffneten Ordner.
    await write(roots[1]!, text)
    expect((await open()).conflicts.size).toBe(0)
  })
})

/** Der Ordner, dessen Fassung gilt, als Gegenprobe ohne den Dienst: der des Branches, sonst der geöffnete, sonst Gleichheit. */
function expectedLeader(list: readonly Tree[], present: readonly number[], at: number): number | undefined {
  const place = present.includes(at) ? at : 0
  if (present.includes(place)) return place
  return new Set(present.map((i) => list[i]!.text)).size === 1 ? present[0]! : undefined
}

/** Der Grund der Sperre: der Schaden der maßgeblichen Datei, ohne sie der erste unlesbare, sonst zwei Fassungen. */
function expectedDamage(list: readonly Tree[], present: readonly number[], leader: number | undefined) {
  const at = leader ?? present.find((i) => isUnreadable(list[i]!.text))
  if (at === undefined) return 'copies'
  return unreadable.find(([, text]) => text === list[at]!.text)?.[2]
}

/** Welche Kopien da und welche davon lesbar sind, und welche davon gilt. */
function expectedIn(list: readonly Tree[], at: number) {
  const present = list.flatMap(({ text }, i) => (text === undefined ? [] : [i]))
  const readable = present.filter((i) => !isUnreadable(list[i]!.text))
  const found = expectedLeader(list, present, at)
  const leader = readable.find((i) => i === found)
  // Die Akte steht einmal da: mit einer lesbaren Kopie als Datensatz, sonst als nicht lesbar.
  const counted = [readable.length ? 1 : 0, present.length && !readable.length ? 1 : 0]
  return { present, readable, leader, damage: expectedDamage(list, present, found), counted }
}

/** Die geltende Kopie trägt die Änderung; jede andere bleibt, wie sie war (`unchanged`). */
async function expectSaved(at: string, unchanged: string | undefined) {
  const text = await read(at)
  if (unchanged === undefined) expect(text).toContain('\nstage: design\n')
  else expect(text).toBe(unchanged)
}

const branchAt = (i: number, at: number) => (i === at ? 'csv' : `b${i}`)

it('Zufall: Es gilt der Ordner des Branches, sonst der geöffnete, sonst Gleichheit, und Speichern trifft nur ihn', async () => {
  const text = fc.constantFrom(undefined, mine, others, ...unreadable.map(([, one]) => one))
  const world = fc.record({ at: fc.nat(4), texts: fc.array(text, { minLength: 1, maxLength: 4 }) })
  const check = fc.asyncProperty(world, async ({ at, texts }) => {
    await rm(folder, { recursive: true, force: true })
    await mkdir(folder)
    const list = texts.map((text, i): Tree => ({ ...(text !== undefined && { text }), branch: branchAt(i, at) }))
    const { roots, open } = await trees(list)
    const { present, readable, leader, damage, counted } = expectedIn(list, at)
    const { records, unread } = await open()
    const source = records.get(id)
    expect([records.size, unread.size]).toEqual(counted)
    if (!source) return
    expect(source.root, JSON.stringify(list)).toBe(roots[leader ?? readable[0]!])
    expect(source.item.damage?.kind).toBe(damage)
    if (leader === undefined) return
    ok(await persist(environmentFiles, source.root, { ...source.item, stage: 'design' }, source))
    for (const i of present) await expectSaved(roots[i]!, i === leader ? undefined : list[i]!.text)
  })
  await fc.assert(check, { numRuns: 160, seed: 146 })
  // 160-mal echte Ordner: unter Last mehr als die üblichen 5 s.
}, 60_000)

/** Ein echtes Repo mit eingecheckter Akte und dem Arbeitsordner, den Minimap selbst anlegt. */
async function checkedIn(text: string, branches = ['minimap/root']) {
  const { root: opened, parts } = await repo(folder)
  await write(opened, text)
  // Git führt keinen leeren Ordner.
  if (text === FOLDER) await writeFile(join(opened, name, 'x'), '')
  const git = (...args: string[]) => exec('git', args, { cwd: opened })
  await git('add', '-A')
  await git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'Akte')
  const added = branches.map((_, i) => absolutePath(join(folder, 'workspaces' + i)))
  for (const [i, branch] of branches.entries()) await git('worktree', 'add', '-q', '-b', branch, added[i]!)
  const known = (paths: AbsolutePath[]) => ({ value: paths.map((path) => ({ path, key: path, busy: false })) })
  parts.git.nativeFolders.list = async () => known([opened, ...added])
  // Hier zählen nur die Ordner: Der Branch läge schon in main und gälte sonst als gemergt (ADR 0061).
  const pullRequestGit = { ...parts.ports.pullRequestGit, branches: async () => undefined }
  const service = createPullRequests({ ...parts, ports: { ...parts.ports, pullRequestGit } })
  const change = async (action: PrAction) => service.change(opened, ok(await service.list(opened)).revision, action)
  return { opened, added, service, change }
}

describe('Speichern über den Dienst', () => {
  it('ändert die Akte beliebig oft, die zweite Kopie nie (REL-146)', async () => {
    const { opened, added, service, change } = await checkedIn(mine)
    for (const stage of ['design', 'in-review', 'refinement'] as const) {
      const next = ok(await change({ kind: 'stage', id, stage }))
      expect(next).toMatchObject({ invalid: 0, items: [{ id, stage }] })
      expect(next.items[0]).not.toHaveProperty('damage')
      expect(await read(opened)).toContain(`\nstage: ${stage}\n`)
    }
    expect(await read(added[0]!)).toBe(mine)
    expect(ok(await service.list(opened)).items[0]?.stage).toBe('refinement')
  })

  it('ändert sie auch beliebig oft, wenn der Ordner ihres Branches keine Kopie hat', async () => {
    const { added, change } = await checkedIn(mine, ['minimap/root', 'csv'])
    await rm(join(added[1]!, name))
    for (const stage of ['design', 'in-review', 'refinement'] as const)
      expect(ok(await change({ kind: 'stage', id, stage })).items[0]).toMatchObject({ stage })
    expect(await read(added[0]!)).toBe(mine)
  })

  it('speichert nach der Reparatur ohne Neustart, auch mehrmals', async () => {
    const { opened, change } = await checkedIn(broken)
    expect(await change({ kind: 'stage', id, stage: 'design' })).toEqual({ reason: 'damaged' })
    expect(await read(opened)).toBe(broken)
    await write(opened, mine)
    for (const stage of ['design', 'in-review'] as const)
      expect(ok(await change({ kind: 'stage', id, stage })).items[0]).toMatchObject({ stage })
  })

  it.each([...unreadable, ['Syntax', broken, 'syntax'] as const])(
    'ändert nach der Reparatur im geöffneten Ordner beliebig oft, auch wenn workspaces/root den Schaden behält: %s',
    async (_, text) => {
      const { opened, added, service, change } = await checkedIn(text)
      expect(await change({ kind: 'stage', id, stage: 'design' })).toEqual({ reason: 'damaged' })
      await write(opened, mine)
      const listed = ok(await service.list(opened))
      expect(listed).toMatchObject({ invalid: 0, items: [{ id }] })
      expect(listed.items[0]).not.toHaveProperty('damage')
      for (const stage of ['design', 'in-review', 'refinement'] as const) {
        expect(ok(await change({ kind: 'stage', id, stage })).items[0]).toMatchObject({ stage })
        expect(await read(opened)).toContain(`\nstage: ${stage}\n`)
      }
      expect(await read(added[0]!)).toBe(text)
    }
  )

  it('schreibt ohne Antwort nichts und nennt einen eigenen Grund', async () => {
    const { opened, added, service, change } = await checkedIn(mine, ['minimap/root', 'x', 'csv'])
    for (const without of [opened, added[2]!]) await rm(join(without, name))
    await write(added[0]!, others)
    const actions: PrAction[] = [
      { kind: 'stage', id, stage: 'design' },
      { kind: 'edit', id, title: 'Neu', description: '', tickets: [] },
      { kind: 'assign', id, contextId: null },
      { kind: 'favorite', id }
    ]
    for (const action of actions) expect(await change(action), action.kind).toEqual({ reason: 'copies' })
    expect([await read(added[0]!), await read(added[1]!)]).toEqual([others, mine])
    expect(ok(await service.list(opened))).toMatchObject({
      ...{
        invalid: 0,
        items: [{ title: 'Andere Fassung', damage: { kind: 'copies', folder: added[1], shown: added[0] } }]
      }
    })
    // Gleichen sich beide, geht es weiter.
    await write(added[0]!, mine)
    expect(await change({ kind: 'stage', id, stage: 'design' })).toHaveProperty('value')
  })
})
