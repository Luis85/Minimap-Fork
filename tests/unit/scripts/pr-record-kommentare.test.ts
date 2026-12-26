/**
 * Kommentare im Kopf einer Akte bleiben bei jedem schreibenden Aufruf von `claim-pr/pr-record.mjs` an ihrem Feld oder
 * Listeneintrag (native-pull-requests/32). Dieselben Fälle für die App stehen in
 * `tests/unit/main/pull-requests/comments-stay.test.ts`.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse, stringify } from 'yaml'
import { commented, commentPlaces, headOf, pathsIn, uncommented } from '../shared/commented-head.testutil'

vi.setConfig({ testTimeout: 60_000 })
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
let dir: string
let folder: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-kommentare-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

type Fields = Record<string, unknown>
const since = '2026-12-01T00:00:00Z'
const id = 'pr-x-1234567'
const own = {
  ...{ schema_version: 3, id, title: 'Titel #1', stage: 'ideation', assignees: ['luis', 'mia'] },
  claim: { status: 'claimed', since, pending_assignees: ['ole'], eigen: { tief: ['a', 'b'] } },
  collaborators: ['kim', 'rae'],
  blocked_by: [
    { ref: '#7', kind: 'pr', reason: 'wartet # noch', since },
    { ref: '#8', kind: 'pr', reason: null, since },
    { ref: '#9', kind: 'pr', reason: null, since }
  ],
  ...{ arbeitsstand: 'stand-1', branch: 'zweig', base: 'main', worktree: 'wt', created_at: since, updated_at: since },
  github: null,
  text: 'eins\n# zwei\ndrei\n',
  leer: [],
  auch_leer: {}
}
const github = {
  ...{ number: 5, url: 'https://github.com/o/r/pull/5', node_id: 'PR_x', state: 'open', draft: true, author: 'luis' },
  ...{ assignees: ['luis'], labels: ['stage:ideation', 'eigen'], milestone: null, head_sha: 'abc' },
  reviews: [
    { by: 'kim', state: 'approved', at: since },
    { by: 'rae', state: 'commented', at: since }
  ],
  checks: { passing: 1, failing: 0, pending: 0, skipped: 0, failing_names: ['alt'] },
  synced_at: since
}
const linked = { ...own, github }
const pull = {
  ...{ number: 5, url: github.url, id: 'PR_x', state: 'OPEN', isDraft: true, title: 'Neuer Titel' },
  author: { login: 'luis' },
  assignees: [{ login: 'luis' }],
  labels: [{ name: 'neu' }, { name: 'eigen' }],
  ...{ headRefOid: 'def', headRefName: 'zweig', baseRefName: 'main' },
  latestReviews: [
    { author: { login: 'rae' }, state: 'APPROVED', submittedAt: since },
    { author: { login: 'kim' }, state: 'APPROVED', submittedAt: since }
  ],
  body: 'Text.'
}
const row = {
  number: 5,
  html_url: github.url,
  state: 'open',
  labels: [{ name: 'eigen' }],
  assignees: [{ login: 'kim' }]
}
const set = (...args: string[]) => ['--set', '--id', id, ...args]

const textOf = (head: unknown) => `---\n${stringify(head, { lineWidth: 0 })}---\n\n# Titel\n\nText.\n`

/** Fährt den Aufruf an einer einzelnen Akte mit diesem Text und liefert den danach; Zeiten von jetzt heißen `jetzt`. */
function after(text: string, args: string[], input: unknown = '', name = `${id}.md`): string {
  for (const old of readdirSync(folder)) rmSync(join(folder, old), { recursive: true })
  writeFileSync(join(folder, name), text)
  const ran = spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
  expect(ran.stderr).toBe('')
  expect(ran.status).toBe(0)
  const names = readdirSync(folder)
  expect(names).toHaveLength(1)
  return readFileSync(join(folder, names[0]!), 'utf8').replace(/\d{4}-\d\d-\d\dT[\d:]+\.\d{3}Z/g, 'jetzt')
}

/** Aufruf, Akte davor, Eingabe und die Wege, die er entfernt (samt allem darin). */
const calls: [string, string[], Fields, unknown, string[]][] = [
  ['--set --stage', set('--stage', 'design'), own, '', []],
  ['--set --assignee', set('--assignee', 'luis'), own, '', ['/assignees[mia]']],
  ['--set --event released', set('--event', 'released'), own, '', ['/assignees[luis]', '/assignees[mia]']],
  ['--set --contributor', set('--contributor', 'ole'), own, '', []],
  ['--set --worktree', set('--worktree', 'anders'), own, '', []],
  ['--set --block', set('--block', '#1', '--reason', 'neu'), own, '', []],
  ['--set --block mit neuem Grund', set('--block', '#8', '--reason', 'neu # 2'), own, '', []],
  ['--set --unblock', set('--unblock', '#8'), own, '', ['/blocked_by[#8]']],
  ['--set --unblock all', set('--unblock', 'all'), own, '', ['/blocked_by[#7]', '/blocked_by[#8]', '/blocked_by[#9]']],
  ['--set an einer verknüpften Akte', set('--stage', 'design'), linked, '', []],
  ['--triage', ['--triage'], linked, [row], ['/github/labels[stage:ideation]', '/github/assignees[luis]']],
  ['--sync', ['--sync'], linked, pull, ['/github/labels[stage:ideation]', '/github/checks/failing_names[alt]']],
  [
    'der Aufruf mit PR ohne Schalter',
    [],
    linked,
    pull,
    ['/github/labels[stage:ideation]', '/github/checks/failing_names[alt]']
  ],
  ['--sync beim Verknüpfen', ['--sync'], own, pull, ['/assignees']]
]

/** Die Kommentare, die an einem der Wege oder darin stehen, fehlen; alle anderen stehen, wo sie sagen. */
function expectPlaces(before: string, text: string, gone: string[], renamed: (path: string) => string = (p) => p) {
  const pathOf = (comment: string) => /@\S+ ?(.*)$/.exec(comment)![1]!
  const isGone = (path: string) =>
    gone.some((one) => path === one || (/^[/[]/.test(path.slice(one.length)) && path.startsWith(one)))
  const expected = commentPlaces(headOf(before))
    .map(({ comment }) => comment)
    .filter((comment) => !isGone(pathOf(comment)))
  const found = commentPlaces(headOf(text))
  expect(found.map(({ comment }) => comment).sort()).toEqual(expected.sort())
  const moved = found.filter(({ comment, place }) => pathOf(place) !== renamed(pathOf(comment)))
  expect(moved).toEqual([])
}

describe('Kommentare im Kopf einer Akte', () => {
  it('stellt das Ticket nach: über der zweiten Zeile und hinter dem Titel', () => {
    const text = textOf(own)
      .replace('\nid:', '\n# Hinweis\nid:')
      .replace(/^title: .*$/m, '$& # am Titel')
    const now = after(text, set('--stage', 'design'))
    expect(now).toContain(
      'schema_version: 3\n# Hinweis\nid: "pr-x-1234567"\ntitle: "Titel #1" # am Titel\nstage: "design"\n'
    )
  })

  it.each(calls)('bleiben bei %s, und zweimal ändert nichts mehr', (_name, args, head, input, gone) => {
    const before = commented(textOf(head))
    const now = after(before, args, input)
    expectPlaces(before, now, gone)
    // Dieselben Werte wie ohne Kommentare, sogar dieselben Zeilen.
    expect(uncommented(now)).toBe(after(textOf(head), args, input))
    expect(after(now, args, input)).toBe(now)
  })

  it.each([
    ['verknüpft, schon zugewiesen', github, 'luis', '/github/assignees[luis]'],
    ['verknüpft, noch offen', github, 'uwe', '/claim/pending_assignees[uwe]'],
    ['lokal', null, 'uwe', '/assignees[uwe]']
  ])('ziehen bei --migrate aus Fassung 2 mit dem Feld um (%s)', (_name, hub, owner, target) => {
    const before = commented(textOf({ ...own, schema_version: 2, owner, github: hub }))
    const now = after(before, ['--migrate'])
    expectPlaces(before, now, [], (path) => (path === '/owner' ? target : path))
    expect(uncommented(now)).toBe(after(textOf({ ...own, schema_version: 2, owner, github: hub }), ['--migrate']))
  })

  it('ziehen bei --migrate aus Fassung 1 mit dem Feld um', () => {
    const { synced_at, ...flat } = github
    const head = {
      ...{ schema_version: 1, ...flat, title: 'Titel', head: 'zweig', base: 'main', created_at: since, synced_at },
      ...{ updated_at: since, eigen: ['x'], claim: { owner: 'luis', status: 'claimed', since, worktree: 'wt' } }
    }
    const before = commented(textOf(head))
    const now = after(before, ['--migrate'], '', '5-titel.md')
    const top = ['schema_version', 'title', 'base', 'created_at', 'eigen', 'claim']
    expectPlaces(before, now, [], (path) => {
      if (path === '/head') return '/branch'
      if (path === '/claim/worktree') return '/worktree'
      if (path === '/claim/owner') return '/github/assignees[luis]'
      return !path || top.some((name) => path.startsWith(`/${name}`)) ? path : `/github${path}`
    })
    expect(uncommented(now)).toBe(after(textOf(head), ['--migrate'], '', '5-titel.md'))
  })

  it('gehen auch aus eingeklappten Abschnitten und Listen nicht verloren', () => {
    const text = textOf(own)
      .replace(
        /^collaborators:\n(?: .*\n)+/m,
        'collaborators: [ # Liste\n  # über kim\n  kim, # kim\n  rae # rae\n] # zu\n'
      )
      .replace(/^auch_leer: .*$/m, 'auch_leer: { # leer\n  }')
      .replace(/^claim:\n(?: .*\n)+/m, `claim: {status: claimed, since: "${since}"} # Anspruch\n`)
    const now = headOf(after(text, set('--stage', 'design')))
    expect(now).toContain('\n# Liste\ncollaborators: # zu\n  # über kim\n  - "kim" # kim\n  - "rae" # rae\n')
    expect(now).toContain('\nauch_leer: {} # leer\n')
    expect(now).toContain('\nclaim: # Anspruch\n  status: "claimed"\n')
  })

  it('# in einem Text bleibt Teil des Werts', () => {
    const now = parse(headOf(after(commented(textOf(own)), set('--stage', 'design')))) as typeof own
    expect(now).toMatchObject({ title: own.title, text: own.text, blocked_by: own.blocked_by })
  })

  it('bleiben auch mit CRLF und BOM', () => {
    const text = `\uFEFF${commented(textOf(own)).replaceAll('\n', '\r\n')}`
    const now = after(text, set('--stage', 'design'))
    expect(now).toBe(after(commented(textOf(own)), set('--stage', 'design')))
    expect(pathsIn(headOf(now))).toContain('/blocked_by[#7]/reason')
  })
})
