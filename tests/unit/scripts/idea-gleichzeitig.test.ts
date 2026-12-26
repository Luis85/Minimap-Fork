/**
 * `/idea` schreibt die Akte seiner Idee unter derselben Sperre wie `claim-pr/pr-record.mjs` und überschreibt keine
 * fremde Änderung (native-pull-requests/30): beide Skripte als Prozesse in einem echten Repository.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { RECORD_SCRIPT, contents, start, together, type Intervention } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })
const script = join(process.cwd(), '.claude/skills/idea/idea.mjs')
const person = { NAME: 'Test', EMAIL: 'test@example.invalid' }
let dir = ''
let main = ''
let root = ''
let folder = ''
let file = ''
let original = ''
let id = ''
let env: NodeJS.ProcessEnv = {}
const git = (...args: string[]) => execFileSync('git', args, { cwd: main, env: { ...process.env, ...env } })
const plan = () => join(dir, 'plan.json')
const idea = (step?: Intervention) =>
  start(script, ['start', '--id', 'suche', '--plan', plan()], { cwd: main, env, ...(step && { plan: step }) })

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-idee-gleichzeitig-'))
  main = join(dir, 'projekt')
  env = { MINIMAP_IDEA_PROFILE: join(dir, 'profil') }
  for (const role of ['AUTHOR', 'COMMITTER'])
    for (const [key, value] of Object.entries(person)) env[`GIT_${role}_${key}`] = value
  for (const name of ['profil', 'projekt/.minimap', 'projekt/node_modules', 'projekt/.scratch/suche/issues'])
    mkdirSync(join(dir, name), { recursive: true })
  writeFileSync(join(main, '.minimap/workflow.json'), '{"epics":[]}')
  writeFileSync(join(main, '.scratch/suche/spec.md'), '---\ntitle: Suche\n---\n\n# Suche\n')
  writeFileSync(join(main, '.scratch/suche/issues/01-ablauf.md'), '# 01: Ablauf\n\n**Status:** needs-triage\n')
  git('init', '-q', '-b', 'main')
  git('add', '.minimap', '.scratch')
  git('commit', '-qm', 'Start')
  git('clone', '-q', '--bare', main, join(dir, 'remote'))
  git('remote', 'add', 'origin', join(dir, 'remote'))
  const made = await start(script, ['start', '--id', 'suche', '--title', 'Suche'], { cwd: main, env }).ran
  expect(made.status, made.stderr).toBe(0)
  const first = JSON.parse(made.stdout) as { id: string; pr: string; worktree: string }
  id = first.id
  root = first.worktree
  file = join(root, first.pr)
  folder = join(file, '..')
  writeFileSync(plan(), JSON.stringify({ feature: 'suche', tickets: [{ file: '01-ablauf.md' }] }))
  const github = '{number: 7, url: u7, state: open, labels: [], assignees: []}'
  original = readFileSync(file, 'utf8').replace('github: null', `github: ${github}`)
  original = original.replace('schema_version: 3', 'schema_version: 2')
})
afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const pull = () => ({
  ...{ number: 7, id: 'PR_7', title: 'Suche', headRefName: 'idea/suche', url: 'u7', state: 'OPEN' },
  body: `<!-- minimap-pr: ${id} -->\n\n- \`.scratch/suche/issues/01-ablauf.md\``
})
const row = { number: 7, html_url: 'u7', state: 'open', labels: [{ name: 'stage:design' }], assignees: [] }
let count = 0
const halt = () => join(dir, `halt-${count++}`)
const TICKET = '01-ablauf.md'
const others = [
  ['--set', () => ['--set', '--id', id, '--block', 'grund'], () => '', 'ref: "grund"'],
  ['--sync', () => ['--sync', '--contributor', 'kim'], () => [pull()], '· kim\n'],
  ['ein PR', () => ['--contributor', 'kim'], pull, '· kim\n'],
  ['--triage', () => ['--triage'], () => [row], 'stage: "design"'],
  ['--migrate', () => ['--migrate'], () => '', 'schema_version: 3']
] as const

it.each(others)(
  'und %s zugleich behalten die Änderung jedes Aufrufs, der mit 0 endet',
  async (_, args, input, trace) => {
    const other = (step?: Intervention) =>
      start(RECORD_SCRIPT, [...args(), '--dir', root], { input: input(), ...(step && { plan: step }) })
    writeFileSync(file, original)
    // Erst liest die Idee und wartet, dann das andere Skript.
    const [ran, theirs] = await together(halt(), idea, () => other())
    expect(theirs).toMatchObject({ status: 0, stderr: '' })
    expect(readFileSync(file, 'utf8')).toContain(trace)
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain(`${file}: Inzwischen geändert`)

    writeFileSync(file, original)
    const [first, second] = await together(halt(), other, () => idea())
    expect(first).toMatchObject({ status: 0, stderr: '' })
    const text = readFileSync(file, 'utf8')
    expect(text).toContain(trace)
    if (second.status === 0) expect(text).toContain(TICKET)
    else expect(second.stderr).toContain(`${file}: Inzwischen geändert`)
    expect(readdirSync(folder)).toHaveLength(1)
  }
)

it('lässt eine fremde Änderung, eine gelöschte Akte und den alten Stand bei einem Fehler stehen', async () => {
  const name = file.slice(folder.length + 1)
  const foreign = original.replace('title: "Suche"', 'title: "Fremd"') + 'Fremder Text\n'
  for (const [step, after, reason] of [
    [{ at: 'write', files: { [file]: foreign } }, { [name]: foreign }, 'Inzwischen geändert'],
    [{ at: 'write', files: { [file]: null } }, {}, 'Inzwischen gelöscht'],
    [{ at: 'cut' }, { [name]: original }, 'ENOSPC'],
    [{ at: 'rename', code: 'EXDEV' }, { [name]: original }, 'EXDEV']
  ] as const) {
    writeFileSync(file, original)
    const ran = await idea(step).ran
    expect(contents(folder)).toEqual(after)
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain(`${file}: `)
    expect(ran.stderr).toContain(reason)
  }
})

it('fügt seine Zeilen unter dem Kopf an, auch wenn ein Kommentar darin wie eine Überschrift aussieht', async () => {
  const lines = '# Hinweis\n## Änderungen\n## Tickets\n## Kommentare'
  const text = original.replace(/^schema_version: .*$/m, `$&\n${lines}`).replace(/^title: .*$/m, '$& # am Titel')
  writeFileSync(file, text)
  expect(await idea().ran).toMatchObject({ status: 0, stderr: '' })
  const after = readFileSync(file, 'utf8')
  const headOf = (one: string) => one.slice(0, one.indexOf('\n---\n'))
  expect(headOf(after)).toBe(headOf(text))
  expect(after.slice(headOf(after).length)).toContain(TICKET)
})

it('läuft nach einem Abbruch vor dem Ersetzen wieder, und die Akte ist ganz', async () => {
  writeFileSync(file, original)
  expect((await idea({ at: 'rename', kill: true }).ran).status).not.toBe(0)
  expect(readFileSync(file, 'utf8')).toBe(original)
  const set = await start(RECORD_SCRIPT, ['--set', '--id', id, '--stage', 'design', '--dir', root]).ran
  expect(set).toMatchObject({ status: 0, stderr: '' })
  expect(readdirSync(folder)).toHaveLength(1)
})

it('legt neben einer beschädigten Akte für denselben Branch keine zweite an (E295)', async () => {
  const start2 = () => start(script, ['start', '--id', 'filter', '--title', 'Filter'], { cwd: main, env }).ran
  const damaged = '---\nschema_version: 3\nid: pr-alt\ntitle: Alt\nbranch: idea/filter\n}\n---\nText\n'
  mkdirSync(join(main, '.minimap/pull-requests'), { recursive: true })
  writeFileSync(join(main, '.minimap/pull-requests/pr-alt.md'), damaged)
  git('add', '.minimap/pull-requests')
  git('commit', '-qm', 'Beschädigte Akte')
  git('push', '-q', 'origin', 'main')
  const ran = await start2()
  expect(ran.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
  expect(ran.status).toBe(1)
  const made = join(main, '.claude/worktrees/idea-filter/.minimap/pull-requests')
  expect(contents(made)).toEqual({ 'pr-alt.md': damaged })
  // Nach der Reparatur läuft derselbe Aufruf weiter.
  writeFileSync(join(made, 'pr-alt.md'), damaged.replace('\n}', '').replace('idea/filter', 'anders'))
  expect(await start2()).toMatchObject({ status: 0, stderr: '' })
  expect(readdirSync(made)).toHaveLength(2)
})
