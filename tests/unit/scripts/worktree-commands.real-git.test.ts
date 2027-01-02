// `npm run worktree:add` mit echtem Git und echtem npm (delivery-system/45): Ein Branch kann von Fremden stammen. Ihn
// auszuchecken darf weder seine Installationsskripte starten noch die Pakete des Hauptordners ändern.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = resolve('scripts/dev/worktree.mjs')
const PROCESSES = 60_000

let base = ''
let repo = ''
let marker = ''

const git = (...args: string[]): string =>
  execFileSync('git', ['-c', 'user.name=Probe', '-c', 'user.email=probe@example.invalid', ...args], {
    cwd: repo,
    encoding: 'utf8'
  })
const add = (...args: string[]) =>
  spawnSync(process.execPath, [SCRIPT, 'add', ...args], { cwd: repo, encoding: 'utf8' })
const tree = (name: string): string => join(repo, '.claude', 'worktrees', name)
const installed = (): string => readFileSync(join(repo, 'node_modules', '.package-lock.json'), 'utf8')

/** Ein Projekt, dessen `postinstall` eine Spur hinterlässt. */
function project(): void {
  const postinstall = `node -e "require('fs').writeFileSync(process.env.SPUR,'x')"`
  writeFileSync(
    join(repo, 'package.json'),
    JSON.stringify({ name: 'kasse', version: '1.0.0', scripts: { postinstall } })
  )
  const root = { name: 'kasse', version: '1.0.0', hasInstallScript: true }
  const lock = { name: 'kasse', version: '1.0.0', lockfileVersion: 3, requires: true, packages: { '': root } }
  writeFileSync(join(repo, 'package-lock.json'), JSON.stringify(lock))
}

beforeEach(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-worktree-add-')))
  repo = join(base, 'projekt')
  marker = join(base, 'spur')
  process.env['SPUR'] = marker
  mkdirSync(repo)
  git('init', '-q', '-b', 'main')
  writeFileSync(join(repo, '.gitignore'), 'node_modules\n.claude/worktrees\n')
  project()
  git('add', '-A')
  git('commit', '-qm', 'Projekt')
  // Im Hauptordner liegt ein Paket, das kein Branch verlangt: Die Pakete passen also nicht.
  mkdirSync(join(repo, 'node_modules', 'alt'), { recursive: true })
  writeFileSync(
    join(repo, 'node_modules', '.package-lock.json'),
    JSON.stringify({ packages: { 'node_modules/alt': { version: '1.0.0' } } })
  )
})
afterEach(() => {
  delete process.env['SPUR']
  rmSync(base, { recursive: true, force: true })
})

describe('worktree:add mit fremdem Branch', { timeout: PROCESSES }, () => {
  it('installiert passende Pakete, ohne ein Skript des Branches zu starten, und nennt den Weg zum Nachholen', () => {
    git('branch', 'fremd')
    const { status, stdout } = add('fremd')
    expect(status).toBe(0)
    expect(existsSync(marker)).toBe(false)
    expect(stdout).toContain('npm ci')
    expect(execFileSync('git', ['status', '--porcelain'], { cwd: tree('fremd'), encoding: 'utf8' })).toBe('')
  })

  it('startet die Skripte nur mit --install', () => {
    git('branch', 'eigen')
    expect(add('eigen', '--install').status).toBe(0)
    expect(existsSync(marker)).toBe(true)
  })

  it('lässt bei einem Branch ohne package.json die Pakete des Hauptordners in Ruhe, auch mit --install', () => {
    git('checkout', '-q', '-b', 'kanal')
    git('rm', '-q', 'package.json', 'package-lock.json')
    git('commit', '-qm', 'Nur Nachrichten')
    git('checkout', '-q', 'main')
    git('branch', 'kanal-2', 'kanal')
    const before = installed()
    for (const args of [['kanal'], ['kanal-2', '--install']]) expect(add(...args).status).toBe(0)
    expect(installed()).toBe(before)
    expect(existsSync(join(repo, 'node_modules', 'alt'))).toBe(true)
    expect(existsSync(marker)).toBe(false)
    expect(existsSync(join(tree('kanal'), 'node_modules'))).toBe(false)
  })
})
