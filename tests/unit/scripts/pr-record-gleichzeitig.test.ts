/**
 * Kein Schreiber überschreibt still eine fremde Änderung an einer Akte, und eine halb geschriebene gibt es nie
 * (native-pull-requests/30): `claim-pr/pr-record.mjs` als Prozess, an einer festen Stelle angehalten oder gestört.
 */
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { recordsIn } from '@src/main/pull-requests/files'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { parseRecordFile } from '../../../scripts/lib/pr-record.mjs'
import {
  RECORD_SCRIPT,
  contents,
  recordFolder,
  start,
  together,
  type Intervention
} from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 120_000 })
let dir = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-gleichzeitig-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const original = `---
schema_version: 2
id: a
title: Test
branch: a
eigen: alt
github: {number: 7, url: u7, state: open, labels: [], assignees: []}
---
Text
`
/** Dieselbe Akte nach einer fremden Änderung in Kopf und Text. */
const foreign = original.replace('eigen: alt', 'eigen: fremd').replace('Text', 'Fremder Text')

interface Call {
  args: string[]
  input: unknown
  /** Was von diesem Aufruf in der Akte stehen muss. */
  trace: string
}
/** Die Aufrufe, die eine Akte ändern; `who` unterscheidet zwei gleiche. */
const calls: Record<string, (who: string) => Call> = {
  '--set': (who) => ({
    args: ['--set', '--id', 'a', '--block', `grund-${who}`],
    input: '',
    trace: `ref: "grund-${who}"`
  }),
  '--sync': (who) => ({ args: ['--sync', '--contributor', who], input: [pull], trace: `· ${who}\n` }),
  'ein PR': (who) => ({ args: ['--contributor', who], input: pull, trace: `· ${who}\n` }),
  '--triage': () => ({ args: ['--triage'], input: [row], trace: 'stage: "design"' }),
  '--migrate': () => ({ args: ['--migrate'], input: '', trace: 'schema_version: 3' })
}
const pull = {
  ...{ number: 7, id: 'PR_7', title: 'Test', headRefName: 'a', url: 'u7', state: 'OPEN' },
  body: '<!-- minimap-pr: a -->'
}
const row = { number: 7, html_url: 'u7', state: 'open', labels: [{ name: 'stage:design' }], assignees: [] }
const kinds = Object.keys(calls)
const run = ({ args, input }: Call, root: string, plan?: Intervention) =>
  start(RECORD_SCRIPT, [...args, '--dir', root], plan ? { input, plan } : { input })
const all = (folder: string) => Object.values(contents(folder)).join('')

describe('zwei Aufrufe zugleich', () => {
  // Heißt die Datei noch nicht wie ihre ID, benennt fast jeder Aufruf sie dabei um.
  it.each(['a.md', 'alt.md'])('behalten die Änderung jedes Aufrufs, der mit 0 endet (%s)', async (name) => {
    const pairs = kinds.flatMap((one) => kinds.map((other) => [one, other] as const))
    const lost: string[] = []
    const check = async ([one, other]: readonly [string, string]) => {
      const root = join(dir, `${one}${other}`)
      const folder = recordFolder(root, { [name]: original })
      const [first, second] = [calls[one]!('kim'), calls[other]!('rae')]
      const rans = await together(
        join(root, 'halt'),
        (plan) => run(first, root, plan),
        () => run(second, root)
      )
      const text = all(folder)
      for (const [i, call] of [first, second].entries())
        if (rans[i]!.status !== 0 || !text.includes(call.trace))
          lost.push(`${one} + ${other}: ${rans[i]!.stderr || call.trace}`)
      if (readdirSync(folder).length !== 1) lost.push(`${one} + ${other}: ${readdirSync(folder).join()}`)
    }
    while (pairs.length) await Promise.all(pairs.splice(0, 5).map(check))
    expect(lost).toEqual([])
  })

  it('legen für denselben Pull Request keine zweite Akte an', async () => {
    const folder = recordFolder(dir)
    const pulls = ['kim', 'rae'].map((who) => calls['--sync']!(who))
    const rans = await Promise.all(pulls.map((call) => run(call, dir, { at: 'write' }).ran))
    expect(rans.map((r) => r.status)).toEqual([0, 0])
    expect(readdirSync(folder)).toEqual(['a.md'])
    for (const { trace } of pulls) expect(all(folder)).toContain(trace)
  })

  it('bleiben auch zu acht alle erhalten', async () => {
    const folder = recordFolder(dir, { 'a.md': original })
    const eight = Array.from({ length: 8 }, (_, i) => calls['--set']!(`nr${i}`))
    const rans = await Promise.all(eight.map((call) => run(call, dir).ran))
    expect(rans.map((r) => r.stderr).join('')).toBe('')
    for (const { trace } of eight) expect(all(folder)).toContain(trace)
    expect(readdirSync(folder)).toEqual(['a.md'])
  })
})

describe.each(kinds)('ein fremdes Programm während %s', (kind) => {
  const call = calls[kind]!('kim')

  it.each(['a.md', 'alt.md'])('ändert Kopf und Text: Der Aufruf scheitert und lässt sie stehen (%s)', async (name) => {
    const folder = recordFolder(dir, { [name]: original })
    const file = join(folder, name)
    const ran = await run(call, dir, { at: 'write', files: { [file]: foreign } }).ran
    expect(contents(folder)).toEqual({ [name]: foreign })
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain(`${file}: Inzwischen geändert`)
    expect(ran.stdout).toBe('')
  })

  it.each(['a.md', 'alt.md'])('löscht die Akte: Sie entsteht nicht wieder (%s)', async (name) => {
    const folder = recordFolder(dir, { [name]: original })
    const ran = await run(call, dir, { at: 'write', files: { [join(folder, name)]: null } }).ran
    expect(contents(folder)).toEqual({})
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain(`${join(folder, name)}: Inzwischen gelöscht`)
  })
})

/** `--triage` lässt den Namen, wie er ist; die übrigen Aufrufe nennen die Datei nach ihrer ID. */
const renaming = kinds.filter((kind) => kind !== '--triage')

it.each(renaming)('lässt eine Datei stehen, die inzwischen unter dem neuen Namen liegt (%s)', async (kind) => {
  const folder = recordFolder(dir, { 'alt.md': original })
  const file = join(folder, 'a.md')
  const ran = await run(calls[kind]!('kim'), dir, { at: 'write', files: { [file]: 'fremd' } }).ran
  expect(contents(folder)).toEqual({ 'a.md': 'fremd', 'alt.md': original })
  expect(ran.status).toBe(1)
  expect(ran.stderr).toContain(`${file}: Inzwischen entstanden`)
})

const second = { at: 'rename', nth: 2 } as const
/** Je Aufruf seine Störungen; was erst nach dem Umbenennen geschieht, nur bei denen, die es tun. */
const during = <T extends readonly [string, string, Intervention]>(cases: readonly T[]) =>
  kinds.flatMap((kind) =>
    cases
      .filter(([, , plan]) => !plan.nth || renaming.includes(kind))
      .map(([name, file, plan]) => ({ name, kind, file, plan }))
  )

describe('ein Fehler beim Schreiben', () => {
  it.each(
    during([
      ['volle Platte', 'a.md', { at: 'cut' }],
      ['volle Platte vor dem Umbenennen', 'alt.md', { at: 'cut' }],
      ['das Ersetzen scheitert', 'a.md', { at: 'rename', code: 'EXDEV' }],
      ['das Umbenennen scheitert', 'alt.md', { at: 'rename', code: 'EXDEV', times: 1 }],
      ['das Ersetzen nach dem Umbenennen scheitert', 'alt.md', { ...second, code: 'EXDEV', times: 1 }]
    ])
  )('lässt den Ordner, wie er war: $name bei $kind', async ({ kind, file, plan }) => {
    const folder = recordFolder(dir, { [file]: original })
    const ran = await run(calls[kind]!('kim'), dir, plan).ran
    expect(contents(folder)).toEqual({ [file]: original })
    expect(ran.status).toBe(1)
    expect(ran.stderr).toMatch(/\.md: .*(ENOSPC|EXDEV)/)
    expect(ran.stderr).not.toContain('    at ')
  })

  it.each(
    during([
      ['vor dem Ersetzen', 'a.md', { at: 'rename', kill: true }],
      ['mitten im Schreiben', 'a.md', { at: 'cut', kill: true }],
      ['vor dem Umbenennen', 'alt.md', { at: 'rename', kill: true }],
      ['nach dem Umbenennen', 'alt.md', { ...second, kill: true }]
    ])
  )('und ein Abbruch $name bei $kind lassen die Akte ganz, der nächste Aufruf läuft', async ({ kind, file, plan }) => {
    const folder = recordFolder(dir, { [file]: original })
    const call = calls[kind]!('kim')
    expect((await run(call, dir, plan).ran).status).not.toBe(0)
    const names = readdirSync(folder)
    const records = names.filter((name) => name.endsWith('.md'))
    expect(records.map((name) => contents(folder)[name])).toEqual([original])
    // Was sonst liegen bleibt, ist versteckt, und `*.log` übergeht Git schon.
    for (const name of names) if (!records.includes(name)) expect(name).toMatch(/^\..*\.log$/)
    const readable = records[0] === 'a.md'
    const inApp = await recordsIn(recordMemory(environmentFiles), absolutePath(dir))
    expect(inApp).toMatchObject({ unread: !readable, items: readable ? [{ id: 'a' }] : [] })

    expect(await run(call, dir).ran).toMatchObject({ status: 0, stderr: '' })
    expect(readdirSync(folder)).toHaveLength(1)
    expect(all(folder)).toContain(call.trace)
  })
})

it('wiederholt das Ersetzen kurz, wenn ein Programm die Datei offen hält (Windows)', async () => {
  const folder = recordFolder(dir, { 'a.md': original })
  const call = calls['--set']!('kim')
  const ran = await run(call, dir, { at: 'rename', code: 'EPERM', times: 3 }).ran
  expect(ran).toMatchObject({ status: 0, stderr: '' })
  expect(contents(folder)['a.md']).toContain(call.trace)
  const before = contents(folder)
  const stuck = await run(calls['--set']!('rae'), dir, { at: 'rename', code: 'EPERM' }).ran
  expect(stuck.status).toBe(1)
  expect(stuck.stderr).toMatch(/a\.md: .*EPERM/)
  expect(contents(folder)).toEqual(before)
})

it('lässt eine neue Akte aus --new ganz oder gar nicht entstehen', async () => {
  const folder = recordFolder(dir)
  const call = { args: ['--new', '--title', 'Neu', '--branch', 'neu'], input: '', trace: '' }
  const ran = await run(call, dir, { at: 'cut' }).ran
  expect(ran.status).toBe(1)
  expect(ran.stderr).toContain('ENOSPC')
  expect(contents(folder)).toEqual({})
  const made = (await run(call, dir).ran).stdout.trim()
  expect(parseRecordFile(all(folder))?.meta.title).toBe('Neu')
  expect(readdirSync(folder)).toEqual([made.slice(folder.length + 1)])
})
