// Worktrees anlegen, entfernen und aufräumen, mit verlinktem node_modules:
//   npm run worktree:list -- [--pr <nummer>]
//   npm run worktree:add -- <branch> [--from <ref>] [--install]
//   npm run worktree:add -- --pr <nummer> [<name>] [--install]
//   npm run worktree:merge -- <branch> [--into <branch>] [--keep]
//   npm run worktree:remove -- <pfad|branch> [--delete-branch [--base <ref>]]
//   npm run worktree:tidy -- [--base <ref>] [--apply]
// Arbeit an einem PR: `--pr <nummer> <name>` legt `pr-<nummer>/<name>` vom Kopf-Branch des PRs an; ohne Namen den
// Worktree des Kopf-Branchs selbst. `merge` führt `pr-<nummer>/<name>` in den Worktree des Kopf-Branchs zusammen und
// entfernt danach Worktree und Branch (`--keep` behält sie). `list` zeigt je Worktree PR, Branch, Ordner und Stand.
// Der Ordner heißt wie der Branch (`feature/x` → `.claude/worktrees/feature-x`), damit Ordner und Branch zusammenfinden.
// node_modules ist eine Verknüpfung auf den Hauptcheckout (Windows: Junction). Entfernen löst sie zuerst, sonst löscht
// `git worktree remove` das node_modules des Hauptcheckouts mit. Aufräumen zeigt nur Kandidaten; erst `--apply` entfernt.
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, rmdirSync, statSync, symlinkSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { listLines, parseWorktrees, prBranch, prOf, tidyCandidates, worktreeFolder } from '../lib/worktree-plan.mjs'

const [command, ...rest] = process.argv.slice(2)
const flag = (name) => rest.includes(`--${name}`)
const option = (name) => {
  const index = rest.indexOf(`--${name}`)
  return index >= 0 ? rest[index + 1] : undefined
}
const valued = ['--from', '--base', '--pr', '--into']
const positional = rest.filter((arg, i) => !arg.startsWith('--') && !valued.includes(rest[i - 1] ?? ''))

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

/** Offene PRs (Nummer, Kopf-Branch); ohne `gh` eine leere Liste. @returns {{ number: number, headRefName: string }[]} */
function openPrs() {
  const result = spawnSync('gh', ['pr', 'list', '--state', 'open', '--limit', '500', '--json', 'number,headRefName'], {
    encoding: 'utf8'
  })
  try {
    return result.status === 0 ? JSON.parse(result.stdout) : []
  } catch {
    return []
  }
}

/** Kopf-Branch eines PRs, lokal vorhanden (aus `origin` geholt, falls nötig). @param {number} number */
function prHead(number) {
  const view = spawnSync('gh', ['pr', 'view', String(number), '--json', 'headRefName'], { encoding: 'utf8' })
  if (view.status !== 0) refuse(`PR #${number} nicht gefunden: ${(view.stderr ?? '').trim()}`)
  const head = JSON.parse(view.stdout).headRefName
  if (!git(['rev-parse', '--verify', '--quiet', `refs/heads/${head}`]).ok) {
    const fetched = git(['fetch', 'origin', `pull/${number}/head:${head}`])
    if (!fetched.ok) refuse(fetched.err)
  }
  return head
}

function add() {
  const pr = option('pr')
  if (pr !== undefined) return addForPr(Number(pr))
  const [branch] = positional
  create(branch, option('from'))
}

/** @param {number} number */
function addForPr(number) {
  const head = prHead(number)
  const [name] = positional
  if (!name) {
    const existing = worktrees().find((t) => t.branch === head)
    if (existing) return console.log(`Kopf-Branch ${head} von #${number} liegt schon in ${existing.path}`)
    return create(head, undefined)
  }
  const branch = prBranch(number, name)
  if (!branch) refuse('Aufruf: npm run worktree:add -- --pr <nummer> [<name>]')
  create(branch, head)
}

/** @param {string | undefined} branch @param {string | undefined} from */
function create(branch, from) {
  const folder = branch && worktreeFolder(branch)
  if (!folder) refuse('Aufruf: npm run worktree:add -- <branch> [--from <ref>] [--install]')
  const path = join(mainCheckout(), '.claude', 'worktrees', folder)
  if (existsSync(path)) refuse(`${path} gibt es schon`)
  const exists = git(['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]).ok
  if (exists && from) refuse(`Branch ${branch} gibt es schon; --from gilt nur für einen neuen Branch`)
  const made = git(exists ? ['worktree', 'add', path, branch] : ['worktree', 'add', '-b', branch, path, from ?? 'HEAD'])
  if (!made.ok) refuse(made.err)
  console.log(`Worktree ${path} (Branch ${branch})`)
  console.log(`node_modules ${linkModules(path, flag('install'))}`)
  console.log('Agenten wechseln mit EnterWorktree (path) hinein; jeder Shell-Aufruf beginnt mit cd in diesen Ordner.')
}

/**
 * @param {string} path @param {string | undefined} branch @param {boolean} deleteBranch
 * @param {string} [base] Basis, in der der Branch ganz liegen muss, bevor er gelöscht wird (sonst `--base` oder HEAD)
 */
function removeTree(path, branch, deleteBranch, base = option('base') ?? 'HEAD') {
  if (existsSync(path)) {
    const modules = unlinkModules(path)
    const removed = git(['worktree', 'remove', path])
    if (!removed.ok) return { ok: false, message: `${path}: ${removed.err}` }
    if (modules === 'unlinked') console.log(`${path}: node_modules-Verknüpfung gelöst`)
  }
  if (deleteBranch && branch) {
    // Gelöscht wird nur ein Branch, der ganz im Basisbranch liegt.
    if (!git(['merge-base', '--is-ancestor', branch, base]).ok)
      return { ok: false, message: `Branch ${branch} liegt nicht ganz in ${base}; bleibt` }
    const dropped = git(['branch', '-D', branch])
    if (!dropped.ok) return { ok: false, message: `Branch ${branch}: ${dropped.err}` }
  }
  return { ok: true, message: `${path} entfernt${deleteBranch && branch ? `, Branch ${branch} gelöscht` : ''}` }
}

function merge() {
  const [branch] = positional
  if (!branch) refuse('Aufruf: npm run worktree:merge -- <branch> [--into <branch>] [--keep]')
  const into = option('into') ?? (prOf(branch, []) ? prHeadOf(branch) : undefined)
  if (!into) refuse(`Wohin? ${branch} ist kein pr-<nummer>/…-Branch; --into <branch> angeben`)
  const trees = worktrees()
  const target = trees.find((t) => t.branch === into)
  if (!target) refuse(`Kein Worktree hat ${into} ausgecheckt (npm run worktree:add -- ${into})`)
  if (git(['status', '--porcelain'], { cwd: target.path }).out) refuse(`${target.path} hat offene Änderungen`)
  const source = trees.find((t) => t.branch === branch)
  if (source && git(['status', '--porcelain'], { cwd: source.path }).out) refuse(`${source.path} hat offene Änderungen`)
  const merged = git(['merge', '--no-ff', '--no-edit', branch], { cwd: target.path })
  if (!merged.ok)
    refuse(`Zusammenführen in ${target.path} gestoppt; Konflikte dort lösen:\n${merged.out}\n${merged.err}`)
  console.log(`${branch} in ${into} zusammengeführt (${target.path})`)
  if (flag('keep')) return
  const result = source
    ? removeTree(source.path, branch, true, into)
    : { ok: git(['branch', '-D', branch]).ok, message: `Branch ${branch} gelöscht` }
  return result.ok ? console.log(result.message) : refuse(result.message)
}

/** Kopf-Branch des PRs eines `pr-<nummer>/…`-Branchs. @param {string} branch */
function prHeadOf(branch) {
  const part = prOf(branch, [])
  return part ? prHead(part.number) : undefined
}

function list() {
  const filter = option('pr')
  const prs = openPrs()
  const rows = worktrees().map((tree) => {
    const pr = prOf(tree.branch, prs)
    const upstream =
      pr?.role === 'part' ? prs.find((p) => p.number === pr.number)?.headRefName : `${tree.branch}@{upstream}`
    const counts =
      tree.branch && upstream
        ? git(['rev-list', '--left-right', '--count', `${upstream}...HEAD`], { cwd: tree.path })
        : undefined
    const [behind, ahead] = counts?.ok ? counts.out.split(/\s+/).map(Number) : []
    return {
      path: tree.path,
      ...(tree.branch ? { branch: tree.branch } : {}),
      ...(pr ? { pr } : {}),
      dirty: existsSync(tree.path) && git(['status', '--porcelain'], { cwd: tree.path }).out !== '',
      ...(ahead === undefined ? {} : { ahead, behind: behind ?? 0 })
    }
  })
  const shown = filter ? rows.filter((row) => row.pr?.number === Number(filter)) : rows
  for (const line of listLines(shown, join(mainCheckout(), '.claude', 'worktrees'))) console.log(line)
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

const commands = { add, list, merge, remove, tidy }
if (!command || !(command in commands)) refuse('Aufruf: node scripts/dev/worktree.mjs add|list|merge|remove|tidy …')
commands[/** @type {keyof typeof commands} */ (command)]()
