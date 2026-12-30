// Vorbereitung eines Worktrees mit der Installation des Hauptordners (remote-control/156), mit echtem git und npm an
// einem eigenen kleinen Projekt im Temp-Ordner, ohne Netz.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { prepareModules, whyNotShared } from '../../../scripts/lib/worktree-modules.mjs'

const windows = process.platform === 'win32'
let base: string
let main: string
let count = 0

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8' })
const npm = (cwd: string, ...args: string[]) =>
  execFileSync('npm', [...args, '--offline', '--no-audit', '--no-fund', `--cache=${join(base, 'cache')}`], {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: 'test' }
  })
const json = (path: string, value: object) => writeFileSync(path, JSON.stringify(value))

/** Ein Paket als Archiv; sein Programm und sein Inhalt nennen die Fassung. */
function pack(name: string, version: string, dependencies: Record<string, string> = {}): string {
  const folder = join(base, 'packages', `${name.replace('/', '-')}-${version}`)
  mkdirSync(folder, { recursive: true })
  json(join(folder, 'package.json'), {
    name,
    version,
    dependencies,
    main: 'index.js',
    bin: { [tool(name)]: 'index.js' }
  })
  writeFileSync(join(folder, 'index.js'), `#!/usr/bin/env node\nmodule.exports = '${name}@${version}'\n`)
  const [file] = npm(folder, 'pack', '--silent').trim().split('\n')
  return `file:${join(folder, file!)}`
}
const tool = (name: string) => name.replace('@', '').replace('/', '-')

/** Jede Datei unter `node_modules` mit Inhalt; so fällt jede Änderung auf. */
function contents(folder: string): Record<string, string> {
  const modules = join(folder, 'node_modules')
  return Object.fromEntries(
    readdirSync(modules, { recursive: true, encoding: 'utf8' })
      .filter((name) => !lstatSync(join(modules, name)).isDirectory())
      .map((name) => [name, readFileSync(join(modules, name), 'utf8')])
  )
}
const packages = { a1: '', b1: '', b2: '', c1: '' }

function worktree(): string {
  const path = join(base, `tree-${count++}`)
  git(main, 'worktree', 'add', '-q', '--detach', path)
  return path
}
const log = vi.fn()
const install = vi.fn((tree: string) => {
  npm(tree, 'ci')
  return true
})
const prepare = (tree: string) => prepareModules({ main, tree, windows: false, install, log })
const loaded = (tree: string, name: string) =>
  execFileSync(process.execPath, ['-p', `require('${name}')`], { cwd: tree, encoding: 'utf8' }).trim()

// Unter Windows installiert das Skript immer selbst.
describe.skipIf(windows)('Worktree mit der Installation des Hauptordners', () => {
  let before: Record<string, string>
  beforeAll(() => {
    base = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-worktree-modules-')))
    packages.b1 = pack('b', '1.0.0')
    packages.b2 = pack('b', '2.0.0')
    packages.a1 = pack('a', '1.0.0', { b: packages.b1 })
    packages.c1 = pack('@s/c', '1.0.0')
    main = join(base, 'main')
    mkdirSync(main)
    json(join(main, 'package.json'), {
      name: 'probe',
      version: '1.0.0',
      dependencies: { a: packages.a1, b: packages.b2, '@s/c': packages.c1 }
    })
    writeFileSync(join(main, '.gitignore'), 'node_modules\n')
    git(main, 'init', '-q')
    npm(main, 'install')
    mkdirSync(join(main, 'node_modules', '.cache'))
    writeFileSync(join(main, 'node_modules', '.cache', 'x'), 'x')
    git(main, 'add', '.')
    git(main, 'commit', '-qm', 'Anfang')
    before = contents(main)
  }, 60_000)
  beforeEach(() => vi.clearAllMocks())
  afterAll(() => rmSync(base, { recursive: true, force: true }))

  it('nutzt sie bei gleicher Lockdatei, auch Programme und verschachtelte Pakete, ohne zu installieren', () => {
    const tree = worktree()
    expect(prepare(tree)).toBe(true)
    expect(install).not.toHaveBeenCalled()
    expect(loaded(tree, 'b')).toBe('b@2.0.0')
    expect(loaded(tree, '@s/c')).toBe('@s/c@1.0.0')
    expect(existsSync(join(tree, 'node_modules', '.bin', 's-c'))).toBe(true)
    expect(existsSync(join(tree, 'node_modules', '.cache'))).toBe(false)
    expect(git(tree, 'status', '--porcelain')).toBe('')
  })

  it.each([[], ['--force']])('lässt den Hauptordner beim Entfernen des Worktrees ganz: %s', (...force) => {
    const tree = worktree()
    prepare(tree)
    if (force.length) writeFileSync(join(tree, 'offen.txt'), 'x')
    git(main, 'worktree', 'remove', ...force, tree)
    expect(existsSync(tree)).toBe(false)
    expect(contents(main)).toEqual(before)
  })

  it.each([
    ['npm ci', ['ci']],
    ['npm install', ['install']],
    ['npm install eines neuen Pakets unter demselben @namen', ['install', 'neu']],
    ['npm install einer anderen Fassung', ['install', 'b1']],
    ['npm uninstall', ['uninstall', 'a']],
    ['npm prune', ['prune']]
  ])('ändert den Hauptordner nicht: %s', (_name, [command, what]) => {
    const tree = worktree()
    prepare(tree)
    const added = what === 'neu' ? pack('@s/d', '1.0.0') : what === 'b1' ? packages.b1 : what
    npm(tree, command!, ...(added ? [added] : []))
    expect(contents(main)).toEqual(before)
    if (what === 'neu') expect(loaded(tree, '@s/d')).toBe('@s/d@1.0.0')
    if (what === 'b1') expect(loaded(tree, 'b')).toBe('b@1.0.0')
    if (command !== 'uninstall') expect(loaded(tree, 'a')).toBe('a@1.0.0')
  })

  it('installiert selbst, wenn die Lockdatei anders ist', () => {
    const tree = worktree()
    npm(tree, 'install', '--package-lock-only', packages.b1)
    expect(prepare(tree)).toBe(true)
    expect(install).toHaveBeenCalledExactlyOnceWith(tree)
    expect(loaded(tree, 'b')).toBe('b@1.0.0')
    expect(contents(main)).toEqual(before)
  })

  it('löst eine Verknüpfung des ganzen Ordners, bevor npm installiert', () => {
    const tree = worktree()
    npm(tree, 'install', '--package-lock-only', packages.b1)
    symlinkSync(join(main, 'node_modules'), join(tree, 'node_modules'), 'dir')
    prepare(tree)
    expect(install).toHaveBeenCalledOnce()
    expect(contents(main)).toEqual(before)
  })

  it('meldet, wenn die Installation scheitert, und rührt den Hauptordner selbst nie an', () => {
    const tree = worktree()
    writeFileSync(join(tree, 'package-lock.json'), '{}')
    expect(prepareModules({ main, tree, windows: false, install: () => false, log })).toBe(false)
    expect(prepare(main)).toBe(false)
    expect(install).not.toHaveBeenCalled()
  })

  it('installiert unter Windows immer selbst', () => {
    const tree = worktree()
    prepareModules({ main, tree, windows: true, install, log })
    expect(install).toHaveBeenCalledOnce()
  })
})

it('kommt ohne ein installiertes Paket aus', () => {
  for (const file of ['lib/worktree-modules.mjs', 'install/prepare-worktree.mjs']) {
    const source = readFileSync(join(import.meta.dirname, '../../../scripts', file), 'utf8')
    const from = [...source.matchAll(/ from '([^']+)'/g)].map(([, name]) => name!)
    expect(from.filter((name) => !name.startsWith('node:') && !name.startsWith('.'))).toEqual([])
  }
})

describe('whyNotShared', () => {
  let folder: string
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'minimap-shared-modules-'))
    return () => rmSync(folder, { recursive: true, force: true })
  })
  const entry = { version: '1.0.0', integrity: 'x' }
  function setup(wanted: object, installed: object | undefined, onDisk: string[] = []) {
    const [home, tree] = [join(folder, 'main'), join(folder, 'tree')]
    mkdirSync(join(home, 'node_modules'), { recursive: true })
    mkdirSync(tree)
    // Die Lockdatei des Hauptordners zählt nicht: Er kann auf einem anderen Branch stehen.
    json(join(home, 'package-lock.json'), { packages: {} })
    json(join(tree, 'package-lock.json'), { packages: { '': {}, ...wanted } })
    if (installed) json(join(home, 'node_modules', '.package-lock.json'), { packages: installed })
    for (const name of onDisk) mkdirSync(join(home, name), { recursive: true })
    return whyNotShared(home, tree)
  }
  const a = 'node_modules/a'

  it('passt, wenn alles so installiert ist; ein Paket für ein anderes System darf fehlen', () => {
    expect(setup({ [a]: entry, 'node_modules/mac': { ...entry, optional: true } }, { [a]: entry }, [a])).toBeUndefined()
  })
  it.each([
    ['nichts installiert', undefined, []],
    ['ein Paket fehlt', {}, []],
    ['eine andere Fassung', { [a]: { ...entry, version: '2.0.0' } }, [a]],
    ['von Hand gelöscht', { [a]: entry }, []],
    ['etwas zu viel', { [a]: entry, 'node_modules/b': entry }, [a, 'node_modules/b']]
  ])('passt nicht: %s', (_name, installed, onDisk) => {
    expect(setup({ [a]: entry }, installed, onDisk)).toContain('Hauptordner')
  })
  it('passt nicht ohne das Programm, das Electron nach der Installation holt', () => {
    const electron = { 'node_modules/electron': entry }
    expect(setup(electron, electron, ['node_modules/electron'])).toContain('electron')
  })
})
