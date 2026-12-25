/** Kein schreibender Aufruf von `claim-pr/pr-record.mjs` verliert ein Feld einer Akte (native-pull-requests/27). */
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
  ['--sync beim Verknüpfen', ['--sync'], local, pull, ['assignees/0', 'github']]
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
