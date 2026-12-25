/**
 * Wer eine Liste der Akten zeigt (`npm run pr:sitzungen`, `idea.mjs list`), übergeht eine beschädigte und nennt sie auf
 * stderr (native-pull-requests/28): als Prozess in einem eigenen Git-Ordner.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.setConfig({ testTimeout: 60_000 })
let dir = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-listen-'))
  mkdirSync(join(dir, '.minimap', 'pull-requests'), { recursive: true })
  mkdirSync(join(dir, 'sitzungen'))
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir })
  put('pr-gut', 'schema_version: 3\ngithub: null')
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
const put = (id: string, lines: string) =>
  writeFileSync(
    join(dir, '.minimap', 'pull-requests', `${id}.md`),
    `---\nid: ${id}\ntitle: T\nstage: design\nbranch: ${id}\n${lines}\n---\nText\n`
  )
const run = (script: string, ...args: string[]) => {
  const ran = spawnSync(process.execPath, [join(process.cwd(), script), ...args], { cwd: dir, encoding: 'utf8' })
  return { ...ran, data: ran.status === 0 ? (JSON.parse(ran.stdout) as unknown) : undefined }
}

const damaged: [name: string, lines: string][] = [
  ['Fassung 4 mit doppeltem Schlüssel', 'schema_version: 4\neigen: 1\neigen: 2'],
  ['offenes Anführungszeichen', 'schema_version: 3\neigen: "offen'],
  ['Fassung 2, die sich nicht heben lässt', 'schema_version: 2\ngithub: offen']
]

describe('eine beschädigte Akte in einer Liste', () => {
  it.each(damaged)('übergeht pr:sitzungen und nennt sie: %s', (_, lines) => {
    put('pr-defekt', lines)
    const args = ['pr-gut', '--no-gh', '--json', '--projects', join(dir, 'sitzungen')]
    const { status, stderr, data } = run('scripts/dev/pr-sessions.mjs', ...args)
    expect(stderr).toMatch(/pr-defekt\.md: \S/)
    expect(stderr).not.toContain('    at ')
    expect(status).toBe(0)
    expect(data).toMatchObject({ pr: { head: 'pr-gut' } })
  })
  it.each([...damaged, ['Stand auf GitHub als Zahl', 'schema_version: 3\ngithub: {number: 7, state: 5}']])(
    'übergeht /idea und zeigt die übrigen: %s',
    (_, lines) => {
      put('pr-defekt', lines)
      const { status, stderr, data } = run('.claude/skills/idea/idea.mjs', 'list')
      expect(status).toBe(0)
      if (!lines.includes('state: 5')) expect(stderr).toMatch(/pr-defekt\.md: \S/)
      expect(data).toMatchObject([{ id: 'pr-gut' }])
    }
  )
  it('nennt eine Akte der Fassung 4 ohne Schaden nicht', () => {
    put('pr-azure', 'schema_version: 4')
    expect(run('.claude/skills/idea/idea.mjs', 'list')).toMatchObject({ stderr: '', data: [{ id: 'pr-gut' }] })
  })
})

describe('eine Datei namens pr-….md, die sich nicht als Akte lesen lässt', () => {
  const sessions = () => ['pr-gut', '--no-gh', '--json', '--projects', join(dir, 'sitzungen')]
  const path = (name: string) => join(dir, '.minimap', 'pull-requests', name)
  const link = (target: string) => symlinkSync(target, path('pr-defekt.md'))
  const broken: [name: string, make: () => void][] = [
    ['ein Ordner', () => mkdirSync(path('pr-defekt.md'))],
    ['ohne Kopf', () => writeFileSync(path('pr-defekt.md'), 'Text\n')],
    ['kein UTF-8', () => writeFileSync(path('pr-defekt.md'), Buffer.from('---\nid: ä\n---\n', 'latin1'))]
  ]
  // Verweise darf unter Windows nicht jeder anlegen.
  if (process.platform !== 'win32') broken.push(['ein toter Verweis', () => link(join(dir, 'fehlt.md'))])

  it.each(broken)('hält die übrigen nicht auf und wird genannt: %s', (_, make) => {
    make()
    for (const [script, args] of [
      ['scripts/dev/pr-sessions.mjs', sessions()],
      ['.claude/skills/idea/idea.mjs', ['list']]
    ] as const) {
      const { status, stderr, data } = run(script, ...args)
      expect(stderr).toMatch(/pr-defekt\.md: \S.*, übersprungen/)
      expect(stderr).not.toContain('    at ')
      expect(status).toBe(0)
      expect(data).toMatchObject(args[0] === 'list' ? [{ id: 'pr-gut' }] : { pr: { head: 'pr-gut' } })
    }
  })

  it.skipIf(process.platform === 'win32')('ebenso ein Verweis, dem /idea nicht folgt', () => {
    link(path('pr-gut.md'))
    const { status, stderr, data } = run('.claude/skills/idea/idea.mjs', 'list')
    expect(stderr).toMatch(/pr-defekt\.md: Verweis.*, übersprungen/)
    expect(status).toBe(0)
    expect(data).toMatchObject([{ id: 'pr-gut' }])
  })
})

it('/idea zeigt eine Akte ohne Branch neben einem losgelösten Worktree', () => {
  const env = { GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.invalid' }
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: dir,
      env: { ...process.env, ...env, GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.invalid' }
    })
  git('commit', '-q', '--allow-empty', '-m', 'Start')
  git('worktree', 'add', '-q', '--detach', join(dir, 'lose'))
  writeFileSync(
    join(dir, '.minimap', 'pull-requests', 'pr-ohne.md'),
    '---\nschema_version: 3\nid: pr-ohne\ntitle: T\nstage: design\n---\nText\n'
  )
  const { status, stderr, data } = run('.claude/skills/idea/idea.mjs', 'list')
  expect(stderr).toBe('')
  expect(status).toBe(0)
  expect(data).toMatchObject([{ id: 'pr-gut' }, { id: 'pr-ohne' }])
  expect(data).not.toMatchObject([{}, { worktree: expect.anything() as unknown }])
})
