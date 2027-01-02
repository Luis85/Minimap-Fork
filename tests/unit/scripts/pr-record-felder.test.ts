/**
 * Kein schreibender Aufruf von `claim-pr/pr-record.mjs` verliert ein Feld einer Akte (native-pull-requests/27), und eine
 * Akte, die das Skript nicht lesen kann oder deren Fassung es nicht kennt, bleibt, wie sie ist (native-pull-requests/28).
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseRecord } from '@src/shared/pull-request-record'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse, stringify } from 'yaml'

vi.setConfig({ testTimeout: 60_000 })
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
let dir: string
let folder: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-felder-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: string[], input: unknown = '') =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
type Fields = Record<string, unknown>
const store = (name: string, head: unknown) =>
  writeFileSync(join(folder, name), `---\n${stringify(head)}---\n\n# Titel\n\nText.\n`)
const only = () => {
  const names = readdirSync(folder)
  expect(names).toHaveLength(1)
  return readFileSync(join(folder, names[0]!), 'utf8')
}
const headIn = (text: string) => parse(/^---\n([\s\S]*?)\n---\n/.exec(text)![1]!) as Fields

/** Gibt jedem Abschnitt, auf jeder Ebene, Felder mit, die das Skript nicht kennt. */
function plant(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(plant)
  if (typeof value !== 'object' || value === null) return value
  const known = Object.entries(value).map(([key, field]) => [key, plant(field)])
  return {
    ...Object.fromEntries(known),
    eigen: 'bleibt',
    'ein: Schlüssel #1': [{ tief: [1, [true, null]] }],
    null: '~'
  }
}

/** Jeder einzelne Wert unter seinem Weg; eine leere Sammlung zählt als Wert. */
function leaves(value: unknown, path = ''): [string, unknown][] {
  if (typeof value !== 'object' || value === null || !Object.keys(value).length) return [[path, value]]
  return Object.entries(value).flatMap(([key, field]) => leaves(field, path ? `${path}/${key}` : key))
}

/** Die Wege, deren Wert nach dem Aufruf fehlt oder ein anderer ist. */
function changed(before: unknown, after: unknown): string[] {
  const now = new Map(leaves(after))
  return leaves(before)
    .filter(([path, value]) => JSON.stringify(now.get(path)) !== JSON.stringify(value))
    .map(([path]) => path)
}

const since = '2026-12-01T00:00:00Z'
const own = {
  schema_version: 3,
  id: 'pr-x-1234567',
  title: 'Titel',
  stage: 'ideation',
  claim: { status: 'claimed', since },
  collaborators: ['kim'],
  blocked_by: [
    { ref: '#7', kind: 'pr', reason: 'wartet', since },
    { ref: '#8', kind: 'pr', reason: null, since }
  ],
  tickets: ['.scratch/kosten/issues/07-export.md'],
  arbeitsstand: 'stand-1',
  branch: 'zweig',
  base: 'main',
  worktree: '.claude/worktrees/x',
  created_at: since,
  updated_at: since,
  local_merged_at: since
}
const github = {
  number: 5,
  url: 'https://github.com/o/r/pull/5',
  node_id: 'PR_x',
  state: 'open',
  draft: true,
  author: 'luis',
  assignees: ['luis'],
  labels: ['stage:ideation'],
  milestone: null,
  head_sha: 'abc',
  mergeable: 'mergeable',
  reviews: [{ by: 'kim', state: 'approved', at: since }],
  checks: { passing: 1, failing: 0, pending: 0, skipped: 0, failing_names: [] },
  synced_at: since
}
const local = plant({ ...own, assignees: ['luis'], github: null }) as Fields
const linked = plant({ ...own, github }) as Fields
/** Derselbe Stand, wie `gh pr view` ihn meldet. */
const pull = {
  number: 5,
  url: github.url,
  id: 'PR_x',
  state: 'OPEN',
  isDraft: true,
  title: 'Titel',
  author: { login: 'luis' },
  assignees: [{ login: 'luis' }],
  labels: [{ name: 'stage:ideation' }],
  headRefOid: 'abc',
  headRefName: 'zweig',
  baseRefName: 'main',
  mergeable: 'MERGEABLE',
  latestReviews: [{ author: { login: 'kim' }, state: 'APPROVED', submittedAt: since }],
  statusCheckRollup: [{ name: 'ci', conclusion: 'SUCCESS' }],
  body: 'Text.'
}
const row = { number: 5, html_url: github.url, state: 'open', labels: [{ name: 'neu' }], assignees: [{ login: 'kim' }] }
const set = (...args: string[]) => ['--set', '--id', own.id, ...args]

/** Aufruf, Akte davor, Eingabe und was der Aufruf außer `updated_at` ändern darf. */
const calls: [string, string[], Fields, unknown, string[]][] = [
  ['--set --stage', set('--stage', 'design'), local, '', ['stage']],
  ['--set --assignee', set('--assignee', 'kim'), local, '', ['assignees/0', 'claim/since']],
  ['--set --event released', set('--event', 'released'), local, '', ['assignees/0', 'claim/status', 'claim/since']],
  ['--set --contributor', set('--contributor', 'mia'), local, '', []],
  ['--set --worktree', set('--worktree', 'anders'), local, '', ['worktree']],
  ['--set --block', set('--block', '#9', '--reason', 'neu'), local, '', []],
  ['--set --block mit neuem Grund', set('--block', '#8', '--reason', 'neu'), local, '', ['blocked_by/1/reason']],
  ['--set --block ohne Grund', set('--block', '#8'), local, '', []],
  ['--set an einer verknüpften Akte', set('--stage', 'design'), linked, '', ['stage']],
  ['--triage', ['--triage'], linked, [row], ['github/labels/0', 'github/assignees/0', 'claim/since']],
  ['--sync', ['--sync'], linked, pull, ['github/synced_at']],
  ['der Aufruf mit PR ohne Schalter', [], linked, pull, ['github/synced_at']],
  // Diese Akte ist lokal gemergt: Über den Branch fände der Abgleich sie nicht (A4), über ihre ID schon.
  ['--sync beim Verknüpfen', ['--sync', '--id', own.id], local, pull, ['assignees/0', 'github']]
]

describe('Felder einer Akte', () => {
  it.each(calls)('bleiben bei %s bis auf die gesetzten', (_name, args, before, input, allowed) => {
    store(`${own.id}.md`, before)
    const ran = run(args, input)
    expect(ran.stderr).toBe('')
    expect(ran.status).toBe(0)
    const text = only()
    expect(changed(before, headIn(text)).sort()).toEqual([...allowed, 'updated_at'].sort())
    expect(parseRecord(text)?.item.merged).toBe(true)
  })

  it('bleiben beim Lösen eines Blockers, der andere samt seinen Feldern', () => {
    store(`${own.id}.md`, local)
    expect(run(set('--unblock', '#7')).status).toBe(0)
    const after = headIn(only())
    expect(after['blocked_by']).toEqual((local['blocked_by'] as unknown[]).slice(1))
    expect(changed({ ...local, blocked_by: 0, updated_at: 0 }, { ...after, blocked_by: 0, updated_at: 0 })).toEqual([])
  })

  it('behalten einen Blocker, der keinen Verweis trägt', () => {
    store(`${own.id}.md`, { ...own, github: null, blocked_by: ['frei notiert', { grund: 'x' }] })
    expect(run(set('--stage', 'design')).status).toBe(0)
    expect(headIn(only())['blocked_by']).toEqual(['frei notiert', { grund: 'x' }])
  })

  it('behalten die besonderen Zahlen von YAML', () => {
    store(`${own.id}.md`, { ...own, github: null, zahlen: [Infinity, -Infinity, NaN, 1e300, -0.5] })
    expect(run(set('--stage', 'design')).status).toBe(0)
    expect(headIn(only())['zahlen']).toEqual([Infinity, -Infinity, NaN, 1e300, -0.5])
  })

  it.each([
    ['verknüpft', github],
    ['lokal', null]
  ])('nimmt --migrate aus Fassung 2 mit (%s)', (_name, github) => {
    const before = plant({ ...own, schema_version: 2, owner: 'luis', assignees: ['kim'], github }) as Fields
    store(`${own.id}.md`, before)
    expect(run(['--migrate']).status).toBe(0)
    const after = headIn(only())
    // `owner` steht danach in den Zuweisungen oder ist es auf GitHub schon.
    expect(changed(before, after).sort()).toEqual([...(github ? [] : ['assignees/0']), 'owner', 'schema_version'])
    if (!github) expect(after['assignees']).toEqual(['luis', 'kim'])
    expect(parseRecord(only())?.item.merged).toBe(true)
  })

  it('nimmt --migrate aus Fassung 1 mit', () => {
    const { checks, reviews, ...flat } = github
    const before = plant({
      ...{ schema_version: 1, title: 'Titel', head: 'zweig', base: 'main', created_at: since, local_merged_at: since },
      ...{ ...flat, checks, reviews, updated_at: since, arbeitsstand: 'stand-1' },
      claim: { owner: 'luis', status: 'claimed', since, worktree: 'wt' }
    }) as Fields
    store('5-titel.md', before)
    expect(run(['--migrate']).status).toBe(0)
    const after = headIn(only())
    // Was Fassung 1 oben führte, steht danach unter `github`; der Rest von `claim` bleibt dort.
    const { head, claim, ...rest } = before
    const { owner, worktree, ...claimRest } = claim as Fields
    const hub = Object.keys({ ...github, updated_at: since })
    for (const [key, value] of Object.entries(rest))
      if (key !== 'schema_version')
        expect((hub.includes(key) ? after['github'] : after) as Fields).toHaveProperty([key], value)
    expect(after).toMatchObject({ branch: head, worktree, claim: claimRest, github: { assignees: [owner] } })
    expect(parseRecord(only())?.item.merged).toBe(true)
  })
})

const coupled = `title: Titel
branch: zweig
base: main
github: null
azure_devops:
  repository: o/p/r
  number: 12
`
const withHead = (head: string) => `---\n${head}\n---\n\n# Titel\n\nText.\n`
const version = (line: string) => withHead(`${line}\nid: ${own.id}\n${coupled.trimEnd()}`)
const crlf = (text: string) => text.replaceAll('\n', '\r\n')
const marked = { ...pull, body: `Text.\n\n<!-- minimap-pr: ${own.id} -->` }

/** Jeder Aufruf, der schreiben kann, und ob er wegen der gesperrten Akte scheitert; `--migrate` nur an einer beschädigten. */
const attempts: [string, string[], unknown, boolean][] = [
  ['--set', set('--stage', 'design'), '', true],
  ['--sync mit Markierung', ['--sync'], marked, true],
  ['--sync mit --id', ['--sync', '--id', own.id], pull, true],
  ['--sync auf demselben Branch', ['--sync'], pull, true],
  ['ohne Schalter mit Markierung', ['--assignee', 'kim'], marked, true],
  ['--new auf demselben Branch', ['--new', '--title', 'T', '--branch', 'zweig'], '', true],
  ['--migrate', ['--migrate'], '', false],
  ['--triage', ['--triage'], [row], true]
]

/** Fährt die Aufrufe gegen je eine frische Akte und nennt jeden, der sie ändert, eine zweite anlegt oder falsch endet. */
function broken(text: string | Buffer, list = attempts): string[] {
  const file = join(folder, `${own.id}.md`)
  return list.flatMap(([name, args, input, fails]) => {
    writeFileSync(file, text)
    const ran = run(args, input)
    const names = readdirSync(folder)
    const same = names.includes(`${own.id}.md`) && readFileSync(file).equals(Buffer.from(text))
    rmSync(folder, { recursive: true })
    mkdirSync(folder)
    const wrong = [
      !same && 'geändert',
      names.length !== 1 && `Ordner: ${names.join(', ')}`,
      (ran.status !== 0) !== fails && `endet mit ${ran.status}`,
      // `--new` nennt die Akte, die im Weg steht; alle anderen gehen den Ordner durch.
      !ran.stderr.includes(`${own.id}.md: `) && 'nennt die Akte nicht',
      ran.stderr.includes('    at ') && 'stürzt ab'
    ].filter(Boolean)
    return wrong.length ? [`${name}: ${wrong.join('; ')}`] : []
  })
}

describe('Akten, die nur Minimap schreibt oder die niemand lesen kann', () => {
  it.each([
    ['gewöhnlich', version('schema_version: 4')],
    ['Schlüssel in Anführungszeichen', version('"schema_version": 4')],
    ['Schlüssel in einfachen', version("'schema_version': 4")],
    ['Leerraum vor dem Doppelpunkt', version('schema_version : 4')],
    ['Leerraum danach und dahinter', version('schema_version:    4   ')],
    ['hexadezimal', version('schema_version: 0x4')],
    ['oktal', version('schema_version: 0o4')],
    ['mit Vorzeichen', version('schema_version: +4')],
    ['als Kommazahl', version('schema_version: 4.0')],
    ['mit Tag', version('schema_version: !!int 4')],
    ['mit Kommentar', version('# Azure\nschema_version: 4 # Azure')],
    ['auf der nächsten Zeile', version('schema_version:\n  4')],
    ['CRLF', crlf(version('schema_version: 4'))],
    ['BOM', `\uFEFF${version('schema_version: 4')}`],
    ['BOM und CRLF', `\uFEFF${crlf(version('"schema_version": 4'))}`],
    ['als Text', version("schema_version: '4'")],
    ['spätere Fassung', version('schema_version: 7')],
    ['keine Zahl', version('schema_version: neu')],
    ['Fassung 3 als Text', version('schema_version: "3"')],
    ['ohne Fassung', version('eigen: 1')],
    ['ohne Wert', version('schema_version:')],
    ['doppelter Schlüssel', version('schema_version: 3\nstage: design\nstage: ideation')],
    ['doppelte Fassung', version('schema_version: 4\nschema_version: 3')],
    ['doppelter Schlüssel in einem Block', version('schema_version: 3\nclaim:\n  status: open\n  status: claimed')],
    ['Konflikt beim Mergen', version('schema_version: 3\n<<<<<<< HEAD\nstage: a\n=======\nstage: b\n>>>>>>> main')],
    ['offene Anführungszeichen', version('schema_version: 3\nstage: "offen')],
    ['Kopf ohne Ende', version('schema_version: 3').replace('\n---\n\n', '\n\n')],
    ['Kopf als Liste', withHead('- schema_version: 3')],
    ['kein UTF-8', Buffer.from(version('schema_version: 3\nort: Köln'), 'latin1')],
    ['leere Datei', '']
  ])('bleiben Zeichen für Zeichen: %s', (_name, text) => {
    // Steht der Branch nirgends darin, legt `--new` an.
    const head = parseSafe(text)
    const readable = Buffer.from(text).toString('latin1').includes('zweig')
    const newer = [4, 7].some((known) => head?.['schema_version'] === known)
    const calls = attempts.map(([name, args, input, fails]): (typeof attempts)[number] => [
      ...([name, args, input] as const),
      name === '--migrate' ? !newer : fails
    ])
    expect(broken(text, readable ? calls : calls.filter(([name]) => !name.startsWith('--new')))).toEqual([])
  })

  /** Der Kopf, wenn er fehlerfrei ist. */
  function parseSafe(text: string | Buffer): Fields | undefined {
    if (typeof text !== 'string') return
    try {
      return headIn(text.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n'))
    } catch {
      return
    }
  }

  it('halten andere Pull Requests nicht auf, und die Liste läuft nach einem gescheiterten weiter', () => {
    writeFileSync(join(folder, `${own.id}.md`), version('schema_version: 4'))
    const other = { ...pull, number: 6, id: 'PR_y', headRefName: 'anders' }
    const ran = run(['--sync'], [marked, other])
    expect(ran.status).toBe(1)
    expect(ran.stdout.trim().split('\n')).toHaveLength(1)
    expect(readdirSync(folder)).toHaveLength(2)
    expect(readFileSync(join(folder, `${own.id}.md`), 'utf8')).toBe(version('schema_version: 4'))
  })

  it('nennt --id oder die Markierung auch über die ID im Kopf', () => {
    const text = version('schema_version: 4')
    writeFileSync(join(folder, 'anders-benannt.md'), text)
    for (const [args, input] of [
      [set('--stage', 'design'), ''],
      [['--sync'], { ...marked, headRefName: 'neu' }],
      [['--sync', '--id', own.id], { ...pull, headRefName: 'neu' }]
    ] as const) {
      const ran = run([...args], input)
      expect(ran.status).toBe(1)
      expect(ran.stderr).toContain('anders-benannt.md: Fassung 4')
      expect(readdirSync(folder)).toEqual(['anders-benannt.md'])
    }
  })

  it.each([
    ['kaputtem Kopf', withHead('schema_version: 3\nid: "offen')],
    ['fremder Fassung ohne Branch', withHead('schema_version: 7')]
  ])('legt neben einer Akte mit %s keine an, die dieselbe sein könnte, und ändert vorhandene weiter', (_name, text) => {
    writeFileSync(join(folder, 'pr-kaputt.md'), text)
    const ran = run(['--sync'], pull)
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain('pr-kaputt.md: ')
    expect(readdirSync(folder)).toEqual(['pr-kaputt.md'])
    store(`${own.id}.md`, linked)
    expect(run(['--sync'], pull).status).toBe(0)
  })

  it('lässt einen Text ohne Kopf, der keine Akte ist, neuen Akten nicht im Weg stehen', () => {
    writeFileSync(join(folder, 'README.md'), '# Akten\n')
    expect(run(['--sync'], pull).status).toBe(0)
    expect(readFileSync(join(folder, 'README.md'), 'utf8')).toBe('# Akten\n')
  })

  it('ersetzt beim Umbenennen keine andere Akte', () => {
    store('anders-benannt.md', { ...own, github: null })
    store(`${own.id}.md`, { ...own, id: 'pr-y-7654321', branch: 'y', github: null })
    const before = readdirSync(folder).map((name) => readFileSync(join(folder, name), 'utf8'))
    const ran = run(set('--stage', 'design'))
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain(`${own.id}.md: `)
    expect(readdirSync(folder).map((name) => readFileSync(join(folder, name), 'utf8'))).toEqual(before)
  })

  it.each([
    ['BOM', '\uFEFF', 'schema_version: 3'],
    ['Schreibweise', '', '"schema_version" : 0x3']
  ])('liest Fassung 3 in anderer Schreibweise wie sonst (%s)', (_name, start, line) => {
    const head = stringify({ ...own, github: null }).replace('schema_version: 3', line)
    const text = `${start}---\n${head}---\n\n# Titel\n`
    writeFileSync(join(folder, `${own.id}.md`), text)
    expect(run(['--migrate']).stdout).toBe('')
    expect(readFileSync(join(folder, `${own.id}.md`), 'utf8')).toBe(text)
    expect(run(set('--stage', 'design')).status).toBe(0)
    expect(headIn(only())).toMatchObject({ schema_version: 3, stage: 'design', local_merged_at: since })
  })
})

describe('Features (remote-control/324)', () => {
  const head = (extra: Fields = {}) => ({
    ...{ schema_version: 3, id: 'csv', title: 'Test', stage: 'design', branch: 'feature/csv', base: 'main' },
    ...extra
  })
  const featuresIn = () => parseRecord(only())?.item.features

  it('setzt und leert sie, ohne die Beschreibung anzufassen, und behält sie bei jedem anderen Schritt', () => {
    store('csv.md', head())
    expect(run(['--set', '--id', 'csv', '--stage', 'refinement']).status).toBe(0)
    expect(featuresIn()).toBeUndefined()
    expect(run(['--set', '--id', 'csv', '--features', 'kosten, git,kosten']).status).toBe(0)
    expect(run(['--set', '--id', 'csv', '--stage', 'design']).status).toBe(0)
    expect(featuresIn()).toEqual(['kosten', 'git'])
    expect(only()).toContain('\nText.\n')
    expect(run(['--set', '--id', 'csv', '--features', '']).status).toBe(0)
    expect(featuresIn()).toEqual([])
  })

  it('nimmt sie beim Anlegen und lehnt einen Pfad oder einen fehlenden Wert ab', () => {
    store('csv.md', head())
    const before = only()
    for (const wrong of [['.scratch/kosten'], ['..'], ['--stage', 'design']])
      expect(run(['--set', '--id', 'csv', '--features', ...wrong]).status).toBe(1)
    expect(only()).toBe(before)
    rmSync(join(folder, 'csv.md'))
    expect(run(['--new', '--title', 'Neu', '--branch', 'feature/neu', '--features', 'kosten']).status).toBe(0)
    expect(featuresIn()).toEqual(['kosten'])
  })
})
