/**
 * Ein Schritt ändert in der Akte nur, was er setzt (native-pull-requests/31): Der gemerkte Stand der Plattform gilt für
 * die Anzeige und kommt nicht in die Datei, ob er älter oder neuer ist als sie. Mit echten Dateien.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { absolutePath } from '@src/shared/brands'
import type { PrPlatform } from '@src/shared/pr-platform'
import type { PrAction, PullRequest } from '@src/shared/pull-requests'
import { azure, base, github, head, id, setup, ticket } from './unsavable.testutil'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-spiegel-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

type Fields = Record<string, unknown>
const headIn = (text: string) => parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!) as Fields
const [stored, remembered] = ['c'.repeat(40), 'd'.repeat(40)]

/** Je Plattform der Block in der Akte: einer mit allen Feldern, einer nur mit den nötigen. */
const blocks = {
  github: {
    full: `schema_version: 3
owner: Kim
arbeitsstand: work
assignees: [Datei]
github:
  number: 42
  url: https://github.com/user/repo/pull/42
  state: OPEN
  synced_at: 2026-12-24T10:00:00Z
  review_decision: APPROVED
  head_sha: ${stored}
  head_repository: fork/repo
  draft: false
  author: datei
  labels: [neu, stage:design]
  assignees: [Datei]
  merged_at: null`,
    sparse: `schema_version: 2
github: {number: 42, url: "https://github.com/user/repo/pull/42", state: open}`
  },
  'azure-devops': {
    full: `schema_version: 4
arbeitsstand: work
assignees: [Datei]
azure_devops:
  repository: nordlicht/App/app
  number: 12
  state: open
  draft: false
  head_sha: ${stored}
  eigen: bleibt`,
    sparse: `schema_version: 4
azure_devops: {repository: nordlicht/App/app, number: 12, state: open, draft: false, head_sha: null}`
  }
}
type Kind = keyof typeof blocks

const platforms: Record<Kind, PrPlatform> = { github, 'azure-devops': azure }
/** Wie die Plattform den Pull Request beim Abgleich nennt: Jeder Wert, den auch die Akte führt, ist ein anderer. */
const listed = (kind: Kind, more: Partial<PullRequest>): PullRequest => ({
  ...{ id: 'fern', title: 'Fern', description: 'Fern', stage: 'in-review', branch: 'fern', base: 'fern' },
  ...{ assignees: ['Gemerkt'], contextId: null, worktree: null, merged: false, closed: false, local: false },
  ...{ blockers: ['blocked'], tickets: [], favorite: false, notes: [], approval: null },
  platform: { ...platforms[kind], draft: true, head: remembered, labels: ['alt'], author: 'gemerkt' },
  ...more
})

const fileText = (lines: string) => `---
id: ${id}
title: CSV
branch: feature/csv
${lines}
---
# CSV

Export

## Kommentare

Ein Kommentar
`

/** Gleicht in der App ab, legt danach die Akte an Minimap vorbei ab und gibt den Dienst dazu. */
async function mirrored(lines: string, remote: PullRequest) {
  const root = absolutePath(folder)
  const app = await setup('eigen: 1', {}, root)
  app.sync.mockResolvedValue({ value: { items: [remote], login: 'Kim' } })
  expect(await app.service.sync(root, new AbortController().signal)).toHaveProperty('value')
  const text = fileText(lines)
  await app.write(text)
  // Wie die Adapter: der Pull Request, den sie bekamen, und darüber nur, was der Dienst nennt.
  app.interact.mockImplementation(async (_root, pr, request) => ({
    value: { ...pr, ...(request.op === 'pull' && { description: request.previous }), approval: null }
  }))
  return { ...app, text, root }
}

const local: [name: string, action: (kind: Kind) => PrAction, set: Fields][] = [
  ['Stufe', () => ({ kind: 'stage', id, stage: 'refinement' }), { stage: 'refinement' }],
  [
    'Titel, Text und Tickets',
    () => ({ kind: 'edit', id, title: 'Neu', description: 'Neu', tickets: [ticket] }),
    { title: 'Neu' }
  ],
  [
    'Blocker',
    () => ({ kind: 'dependencies', id, request: { op: 'blockers', refs: ['#1'] } }),
    { blocked_by: [{ ref: '#1', kind: 'pr', reason: null, since: expect.any(String) }] }
  ],
  ['Arbeitsstand', () => ({ kind: 'assign', id, contextId: null }), { arbeitsstand: null }],
  [
    'Beschreibung holen',
    (kind) => {
      const { repository, number } = platforms[kind]
      const at = { repository, number, login: 'ann', head: remembered }
      return { kind: 'remote', id, request: { op: 'pull', ...at, previous: 'Von dort', local: 'Export' } }
    },
    {}
  ]
]
/** Der Kopf nach dem Schritt: der davor und was er setzt; was schon fehlte und leer bleibt, fehlt weiter. */
const expected = (before: Fields, set: Fields) => ({
  ...before,
  ...Object.fromEntries(Object.entries(set).filter(([key, value]) => value !== null || key in before)),
  updated_at: expect.any(String)
})
const kinds = ['github', 'azure-devops'] as const
const ages = [
  ['älter', { updatedAt: Date.parse('2020-01-01') }],
  ['neuer', { updatedAt: Date.parse('2030-01-01') }]
] as const
const cases = kinds.flatMap((kind) =>
  (['full', 'sparse'] as const).flatMap((size) => ages.map(([age, more]) => ({ kind, size, age, more })))
)

describe.each(cases)('$kind, Kopf $size, gemerkter Stand $age', ({ kind, size, more }) => {
  const lines = blocks[kind][size]

  it.each(local)('lässt den Block und jedes andere Feld stehen: %s', async (_, action, set) => {
    const { text, now, change } = await mirrored(lines, listed(kind, more))
    expect(await change(action(kind))).toHaveProperty('value')
    const after = await now()
    expect(headIn(after!)).toStrictEqual(expected(headIn(text), set))
    expect(after).toContain('## Kommentare\n\nEin Kommentar\n')
  })

  it.each([
    ['dort geschlossen', { closed: true }, lines],
    ['dort gemergt', { closed: true, merged: true }, lines],
    ['in der Akte geschlossen', {}, lines.replace(/state: open/i, 'state: closed')]
  ])('schreibt auch dann nichts vom gemerkten Stand: %s', async (_, state, own) => {
    for (const [name, action, set] of local) {
      const { text, now, change } = await mirrored(own, listed(kind, { ...more, ...state }))
      const result = await change(action(kind))
      const after = (await now())!
      if ('reason' in result) expect(after, name).toBe(text)
      else expect(headIn(after), name).toStrictEqual(expected(headIn(text), set))
      expect('reason' in result, name).toBe(name !== 'Beschreibung holen')
      await rm(join(folder, '.minimap'), { recursive: true })
    }
  })

  it('lehnt eine neue Basis ab, und die Datei bleibt bytegleich', async () => {
    const { text, now, change } = await mirrored(lines, listed(kind, more))
    const retarget: PrAction = { kind: 'dependencies', id, request: { op: 'retarget', base: 'next' } }
    expect(await change(retarget)).toEqual({ reason: 'unsupported' })
    expect(await now()).toBe(text)
  })

  it('zeigt in der Liste weiter den Stand der Plattform', async () => {
    const { shown } = await mirrored(lines, listed(kind, more))
    const { item } = await shown()
    expect(item.platform).toMatchObject({ draft: true, head: remembered, labels: ['alt'], author: 'gemerkt' })
    expect(item.assignees).toEqual(kind === 'github' ? ['Gemerkt'] : size === 'full' ? ['Datei'] : [])
  })

  it('löst die Kopplung mit den Zuweisungen aus der Akte und trägt den gemerkten Merge ein', async () => {
    const { text, now, change, interact } = await mirrored(lines, listed(kind, { ...more, merged: true, closed: true }))
    interact.mockImplementation(async (_root, pr) => ({ value: { ...pr, platform: null, approval: null } }))
    const { repository, number } = platforms[kind]
    const unpair = { op: 'unpair', repository, number, login: 'ann', head: remembered } as const
    expect(await change({ kind: 'remote', id, request: unpair })).toHaveProperty('value')
    const after = headIn((await now())!)
    const { github: _github, azure_devops: _azure, ...before } = headIn(text)
    expect(after).toEqual({
      ...before,
      ...(kind === 'github' && { github: null, assignees: size === 'full' ? ['Datei'] : [] }),
      ...(kind === 'azure-devops' && { schema_version: 3 }),
      local_merged_at: expect.any(String),
      updated_at: expect.any(String)
    })
  })
})

describe.each(kinds)('Schritte, die auf der Plattform schreiben oder koppeln: %s', (kind) => {
  const key = kind === 'github' ? 'github' : 'azure_devops'
  const fresh: PrPlatform = { ...platforms[kind], draft: true, head, labels: ['dienst'], author: 'dienst' }
  const { repository, number } = platforms[kind]
  const pair = { op: 'pair', repository, number, login: 'ann', head, base } as const

  it.each<[string, PrAction]>([
    ['Veröffentlichen', { kind: 'publish', id, head, base }],
    ['Koppeln', { kind: 'remote', id, request: pair }]
  ])('trägt ein, was der Dienst nennt, nicht was gemerkt ist: %s', async (_, action) => {
    const app = await mirrored('schema_version: 3\nassignees: [Datei]', listed(kind, {}))
    app.run.mockImplementation(async (_root, pr) => ({ value: { ...pr, platform: fresh } }))
    app.interact.mockImplementation(async (_root, pr) => ({ value: { ...pr, platform: fresh, approval: null } }))
    const list = await app.service.list(app.root)
    if ('reason' in list) throw Error(list.reason)
    // Der gemerkte Pull Request steht bis dahin als zweiter in der Liste.
    expect(list.value.items).toHaveLength(2)
    expect(await app.service.change(app.root, list.value.revision, action)).toHaveProperty('value')
    expect(headIn((await app.now())!)[key]).toMatchObject({
      ...{ number, state: 'open', draft: true, head_sha: head },
      ...(kind === 'github' && { labels: ['dienst'], author: 'dienst', assignees: ['Datei'] })
    })
  })

  it('trägt beim Merge nur ihn ein, bei GitHub nichts', async () => {
    const { text, now, change } = await mirrored(blocks[kind].full, listed(kind, { platform: fresh }))
    expect(await change({ kind: 'approve', id, head, base })).toHaveProperty('value')
    expect(await change({ kind: 'merge', id, head, base })).toHaveProperty('value')
    const before = headIn(text)
    if (kind === 'github') expect(await now()).toBe(text)
    else
      expect(headIn((await now())!)).toStrictEqual({
        ...before,
        azure_devops: { ...(before[key] as Fields), state: 'merged', merged_at: expect.any(String) },
        updated_at: expect.any(String)
      })
  })
})
