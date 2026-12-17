import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import * as v from 'valibot'
import { gitdirTarget } from '../../../../src/shared/git/git-location.ts'
import { parseWorktreeList } from '../../../../src/shared/git/worktree-output.ts'

const real = realpathSync.native
const pathRecord = v.pipe(v.string(), v.regex(/^[^\0\n\r]+\r?\n?$/))
const unavailable = { reason: 'unavailable' }
const conflict = { reason: 'conflict' }

// Nur das isolierte Testprojekt erzeugen und bewegen. Keine Konfiguration des Nutzers laden.
function fixture(base) {
  const empty = join(base, 'leer')
  mkdirSync(empty)
  const config = join(base, 'gitconfig')
  writeFileSync(config, '')
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_')))
  Object.assign(env, {
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: config,
    GIT_TEMPLATE_DIR: empty,
    GIT_AUTHOR_NAME: 'Minimap',
    GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'Minimap',
    GIT_COMMITTER_EMAIL: 'test@example.invalid',
    GIT_AUTHOR_DATE: '2000-01-01T00:00:00Z',
    GIT_COMMITTER_DATE: '2000-01-01T00:00:00Z'
  })
  function git(cwd, ...args) {
    const run = spawnSync('git', args, { cwd, encoding: 'utf8', env, windowsHide: true, timeout: 15000 })
    return run.status === 0 ? { value: run.stdout } : unavailable
  }
  function prepare(cwd, ...args) {
    const result = git(cwd, ...args)
    assert('value' in result, args.join(' '))
    return result.value
  }
  function independent(name) {
    const root = join(base, name)
    mkdirSync(root)
    prepare(root, 'init', '-q', '-b', 'main')
    prepare(root, 'commit', '-q', '--allow-empty', '-m', 'Gemeinsame Ausgangslage')
    return real(root)
  }
  const main = independent('Hauptordner')
  const other = independent('Unabhängig')
  const linked = ['Zweig eins', 'Zweig zwei'].map((name) => {
    const folder = join(base, name)
    prepare(main, 'worktree', 'add', '-q', '--detach', folder, 'HEAD')
    return real(folder)
  })
  assert.equal(prepare(main, 'rev-parse', 'HEAD'), prepare(other, 'rev-parse', 'HEAD'))
  return { main, other, linked, prepare, list: (root) => git(root, 'worktree', 'list', '--porcelain') }
}

function readPath(file) {
  const parsed = v.safeParse(pathRecord, readFileSync(file, 'utf8'))
  return parsed.success ? parsed.output.replace(/\r?\n$/, '') : undefined
}

// Nur der bereits lokal bestätigte Hauptordner darf den Git-Aufruf bestimmen.
function resolveInbox(mapping, context, list) {
  try {
    const { root, allowed, id } = mapping
    if (!allowed.includes(context) || real(context) !== context) return conflict
    if (real(root) !== root || !lstatSync(join(root, '.git')).isDirectory()) return unavailable
    const listing = list(root)
    if ('reason' in listing) return unavailable
    const entries = parseWorktreeList(listing.value)
    if (!entries?.length || entries[0].bare || real(entries[0].path) !== root) return conflict
    const item = entries.find((x) => resolve(x.path) === context)
    if (!item || item.bare || item.prunable) return conflict
    if (context !== root) {
      const dotGit = join(context, '.git')
      if (!lstatSync(dotGit).isFile()) return conflict
      const target = gitdirTarget(readPath(dotGit) ?? '')
      if (!target) return conflict
      const admin = real(resolve(context, target))
      if (dirname(admin) !== join(root, '.git', 'worktrees')) return conflict
      const parent = readPath(join(admin, 'commondir'))
      const backward = readPath(join(admin, 'gitdir'))
      if (
        !parent ||
        !backward ||
        real(resolve(admin, parent)) !== join(root, '.git') ||
        real(resolve(admin, backward)) !== dotGit
      )
        return conflict
    }
    return { value: { id, root, context } }
  } catch {
    return unavailable
  }
}

test('Zwei Worktrees teilen den bestätigten Stamm, eine Verschiebung sperrt bis zur erneuten Zuordnung', () => {
  const parent = resolve('artifacts')
  mkdirSync(parent, { recursive: true })
  const base = real(mkdtempSync(join(parent, 'inbox-23-')))
  try {
    const { main, linked, other, prepare, list } = fixture(base)
    const mapping = { id: 'inbox-A', root: main, allowed: [main, ...linked] }
    const second = { id: 'inbox-B', root: other, allowed: [other] }
    const resolveA = (context) => resolveInbox(mapping, context, list)
    for (const context of mapping.allowed)
      assert.deepEqual(resolveA(context), { value: { id: 'inbox-A', root: main, context } })
    assert.deepEqual(resolveInbox(second, other, list), { value: { id: 'inbox-B', root: other, context: other } })
    assert.deepEqual(resolveA(other), conflict)
    assert.deepEqual(
      resolveInbox(mapping, linked[0], () => unavailable),
      unavailable
    )

    // Ein kopierter Verweis auf den Nachbarn muss trotz gültigen Git-Verzeichnisses scheitern.
    const link = join(linked[1], '.git')
    const former = join(base, 'original.git')
    renameSync(link, former)
    writeFileSync(link, readFileSync(join(linked[0], '.git')))
    assert.deepEqual(resolveA(linked[1]), conflict)
    rmSync(link)
    renameSync(former, link)

    const inbox = (root) => join(root, '.minimap', 'chats')
    mkdirSync(inbox(main), { recursive: true })
    writeFileSync(join(inbox(main), 'beleg'), 'vorhanden')
    const moved = join(base, 'Neuer Hauptordner')
    renameSync(main, moved)
    for (const context of mapping.allowed) assert.deepEqual(resolveA(context), unavailable)
    assert.deepEqual(resolveA(moved), conflict)
    const rebound = { ...mapping, root: moved, allowed: [moved, ...linked] }
    for (const context of linked) assert('reason' in resolveInbox(rebound, context, list))
    // Nur im Versuch: Der Nutzer repariert sein Repo, danach bestätigt er den neuen Pfad.
    prepare(moved, 'worktree', 'repair')
    for (const context of linked) assert.deepEqual(resolveA(context), unavailable)
    for (const context of rebound.allowed)
      assert.deepEqual(resolveInbox(rebound, context, list), { value: { id: 'inbox-A', root: moved, context } })
    assert.equal(readFileSync(join(inbox(moved), 'beleg'), 'utf8'), 'vorhanden')
    for (const dir of [main, other, ...linked]) assert(!existsSync(inbox(dir)))
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
