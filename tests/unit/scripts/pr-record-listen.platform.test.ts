/** Ein Verweis im Ordner der Akten hält keine Liste auf (native-pull-requests/28): Unter Windows darf nicht jeder einen anlegen. */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recordFolder } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 60_000 })
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-verweise-'))
  folder = recordFolder(dir, {
    'pr-gut.md': '---\nschema_version: 3\nid: pr-gut\ntitle: T\nstage: design\nbranch: pr-gut\n---\nText\n'
  })
  mkdirSync(join(dir, 'sitzungen'))
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (script: string, ...args: string[]) =>
  spawnSync(process.execPath, [join(process.cwd(), script), ...args], { cwd: dir, encoding: 'utf8' })

describe.skipIf(process.platform === 'win32')('ein Verweis namens pr-….md', () => {
  it.each([
    ['tot', 'fehlt.md'],
    ['auf eine Akte, dem /idea nicht folgt', 'pr-gut.md']
  ])('hält /idea nicht auf und wird genannt: %s', (_, target) => {
    symlinkSync(join(folder, target), join(folder, 'pr-defekt.md'))
    const { status, stderr, stdout } = run('.claude/skills/idea/idea.mjs', 'list')
    expect(stderr).toMatch(/pr-defekt\.md: Verweis.*, übersprungen/)
    expect(status).toBe(0)
    expect(JSON.parse(stdout)).toMatchObject([{ id: 'pr-gut' }])
  })

  it('hält pr:sitzungen nicht auf und wird genannt, wenn er tot ist', () => {
    symlinkSync(join(folder, 'fehlt.md'), join(folder, 'pr-defekt.md'))
    const args = ['pr-gut', '--no-gh', '--json', '--projects', join(dir, 'sitzungen')]
    const { status, stderr, stdout } = run('scripts/dev/pr-sessions.mjs', ...args)
    expect(stderr).toMatch(/pr-defekt\.md: \S.*ENOENT.*, übersprungen/)
    expect(status).toBe(0)
    expect(JSON.parse(stdout)).toMatchObject({ pr: { head: 'pr-gut' } })
  })
})
