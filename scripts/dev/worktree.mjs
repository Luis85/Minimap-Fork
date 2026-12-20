// Worktrees anlegen, entfernen und aufräumen, mit verlinktem node_modules:
//   npm run worktree:add -- <branch> [--from <ref>] [--install]
//   npm run worktree:remove -- <pfad|branch> [--delete-branch [--base <ref>]]
//   npm run worktree:tidy -- [--base <ref>] [--apply]
// Der Ordner heißt wie der Branch (`feature/x` → `.claude/worktrees/feature-x`), damit Ordner und Branch zusammenfinden.
// node_modules ist eine Verknüpfung auf den Hauptcheckout (Windows: Junction). Entfernen löst sie zuerst, sonst löscht
// `git worktree remove` das node_modules des Hauptcheckouts mit. Aufräumen zeigt nur Kandidaten; erst `--apply` entfernt.
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, rmdirSync, statSync, symlinkSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseWorktrees, tidyCandidates, worktreeFolder } from '../lib/worktree-plan.mjs'

const [command, ...rest] = process.argv.slice(2)
const flag = (name) => rest.includes(`--${name}`)
const option = (name) => {
  const index = rest.indexOf(`--${name}`)
  return index >= 0 ? rest[index + 1] : undefined
}
const positional = rest.filter((arg, i) => !arg.startsWith('--') && !['--from', '--base'].includes(rest[i - 1] ?? ''))

/** Beendet mit Meldung, ohne Stacktrace. @param {string} message @returns {never} */
function refuse(message) {
  console.error(message)
  process.exit(1)
}

/** @param {string[]} args @param {{ cwd?: string, quiet?: boolean }} [options] */
function git(args, options = {}) {
  const result = spawnSync('git', args, { cwd: options.cwd ?? process.cwd(), encoding: 'utf8' })
  return { ok: result.status === 0, out: (result.stdout ?? '').trim(), err: (result.stderr ?? '').trim() }
}

function worktrees() {
  const list = git(['worktree', 'list', '--porcelain'])
  return list.ok ? parseWorktrees(list.out) : refuse(list.err || 'git worktree list ist fehlgeschlagen')
}

/** Pfad des Hauptcheckouts (erster Eintrag von `git worktree list`). @returns {string} */
function mainCheckout() {
  return worktrees()[0]?.path ?? refuse('Kein Hauptcheckout gefunden')
}

/** Löst eine node_modules-Verknüpfung, ohne ihr Ziel anzufassen. Ein echter Ordner bleibt. @param {string} tree */
function unlinkModules(tree) {
  const link = join(tree, 'node_modules')
  let stat
  try {
    stat = lstatSync(link)
  } catch {
    return 'none'
  }
  if (!stat.isSymbolicLink()) return 'folder'
  try {
    unlinkSync(link)
  } catch {
    rmdirSync(link)
  }
  return 'unlinked'
}

/** @param {string} tree @param {boolean} install */
function linkModules(tree, install) {
  const source = join(mainCheckout(), 'node_modules')
  if (install || !existsSync(source)) {
    const npm = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install'], {
      cwd: tree,
      stdio: 'inherit',
      shell: process.platform === 'win32'
    })
    return npm.status === 0 ? 'installiert' : refuse('npm install ist fehlgeschlagen')
  }
  symlinkSync(source, join(tree, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
  return `verlinkt auf ${source}`
}

function add() {
  const [branch] = positional
  const folder = branch && worktreeFolder(branch)
  if (!folder) refuse('Aufruf: npm run worktree:add -- <branch> [--from <ref>] [--install]')
  const path = join(mainCheckout(), '.claude', 'worktrees', folder)
  if (existsSync(path)) refuse(`${path} gibt es schon`)
  const exists = git(['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]).ok
  const from = option('from')
  if (exists && from) refuse(`Branch ${branch} gibt es schon; --from gilt nur für einen neuen Branch`)
  const made = git(exists ? ['worktree', 'add', path, branch] : ['worktree', 'add', '-b', branch, path, from ?? 'HEAD'])
  if (!made.ok) refuse(made.err)
  console.log(`Worktree ${path} (Branch ${branch})`)
  console.log(`node_modules ${linkModules(path, flag('install'))}`)
  console.log('Agenten wechseln mit EnterWorktree (path) hinein; jeder Shell-Aufruf beginnt mit cd in diesen Ordner.')
}

/** @param {string} path @param {string | undefined} branch @param {boolean} deleteBranch */
function removeTree(path, branch, deleteBranch) {
  if (existsSync(path)) {
    const modules = unlinkModules(path)
    const removed = git(['worktree', 'remove', path])
    if (!removed.ok) return { ok: false, message: `${path}: ${removed.err}` }
    if (modules === 'unlinked') console.log(`${path}: node_modules-Verknüpfung gelöst`)
  }
  if (deleteBranch && branch) {
    // Gelöscht wird nur ein Branch, der ganz im Basisbranch liegt (`--base`, sonst HEAD des aufrufenden Checkouts).
    const base = option('base') ?? 'HEAD'
    if (!git(['merge-base', '--is-ancestor', branch, base]).ok)
      return { ok: false, message: `Branch ${branch} liegt nicht ganz in ${base}; bleibt` }
    const dropped = git(['branch', '-D', branch])
    if (!dropped.ok) return { ok: false, message: `Branch ${branch}: ${dropped.err}` }
  }
  return { ok: true, message: `${path} entfernt${deleteBranch && branch ? `, Branch ${branch} gelöscht` : ''}` }
}

function remove() {
  const [target] = positional
  if (!target) refuse('Aufruf: npm run worktree:remove -- <pfad|branch> [--delete-branch [--base <ref>]]')
  const tree = worktrees().find((t) => t.branch === target || resolve(t.path) === resolve(target))
  if (!tree) refuse(`Kein Worktree für ${target}`)
  if (tree.main) refuse('Den Hauptcheckout entfernt dieses Skript nicht')
  const result = removeTree(tree.path, tree.branch, flag('delete-branch'))
  return result.ok ? console.log(result.message) : refuse(result.message)
}

/** Ob der Index des Worktrees in den letzten `hours` Stunden geändert wurde. @param {string} path @param {number} hours */
function touchedWithin(path, hours) {
  const index = git(['rev-parse', '--git-path', 'index'], { cwd: path })
  try {
    return index.ok && Date.now() - statSync(resolve(path, index.out)).mtimeMs < hours * 3600 * 1000
  } catch {
    return false
  }
}

function tidy() {
  const base = option('base') ?? 'origin/main'
  const facts = (path) => ({
    dirty: git(['status', '--porcelain'], { cwd: path }).out !== '',
    merged: git(['merge-base', '--is-ancestor', 'HEAD', base], { cwd: path }).ok,
    recent: touchedWithin(path, 12)
  })
  const trees = worktrees()
  const root = join(mainCheckout(), '.claude', 'worktrees')
  const candidates = tidyCandidates(trees, { root, current: process.cwd(), facts })
  if (!candidates.length) return console.log(`Nichts aufzuräumen (Basis ${base}).`)
  for (const c of candidates)
    console.log(`${c.reason === 'merged' ? 'gemergt ' : 'verwaist'} ${c.path}${c.branch ? ` (${c.branch})` : ''}`)
  if (!flag('apply'))
    return console.log(`${candidates.length} Kandidaten. Entfernen mit: npm run worktree:tidy -- --apply`)
  let failed = 0
  for (const c of candidates.filter((c) => c.reason === 'merged')) {
    const result = removeTree(c.path, c.branch, false)
    if (!result.ok) failed++
    console.log(result.message)
  }
  git(['worktree', 'prune'])
  if (failed) refuse(`${failed} Worktrees nicht entfernt`)
}

const commands = { add, remove, tidy }
if (!command || !(command in commands)) refuse('Aufruf: node scripts/dev/worktree.mjs add|remove|tidy …')
commands[/** @type {keyof typeof commands} */ (command)]()
