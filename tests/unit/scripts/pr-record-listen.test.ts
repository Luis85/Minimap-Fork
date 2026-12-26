/**
 * Wer eine Liste der Akten zeigt (`npm run pr:sitzungen`, `idea.mjs list`), übergeht eine beschädigte und nennt sie auf
 * stderr (native-pull-requests/28): als Prozess in einem eigenen Git-Ordner.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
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
