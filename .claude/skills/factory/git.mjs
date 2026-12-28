// Git für die Koordination: liest den Branch vom Remote, schreibt ihn ohne Force und hält je Beteiligtem einen eigenen
// Worktree. Den Arbeitsbaum des Nutzers fasst hier nichts an; eigene Refs stehen unter refs/factory/<nr>/.
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readState } from './packages.mjs'

/** Ein erwarteter Abbruch mit einer Meldung für den Aufrufer. */
export class Stop extends Error {}

const TRIES = 20
/** So oft darf ein Push scheitern, ohne dass sich am Remote etwas bewegt hat; dann liegt es nicht an einem Wettlauf. */
const STUCK = 3

/** So lange darf ein Aufruf über das Netz dauern: Eine hängende Verbindung oder eine Rückfrage von SSH hält sonst alles an. */
const REMOTE_LIMIT = 5 * 60_000
const REMOTE = ['ls-remote', 'fetch', 'push']

export const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
/** Wartet kurz und verschieden lang, damit zwei Schreiber nicht im Gleichtakt wieder zusammenstoßen. */
const pause = (attempt) => sleep(50 + Math.random() * 150 * (attempt + 1))

/**
 * Ruft git ohne Shell auf. Hooks des Klons laufen nicht mit: Sie erwarten das Projekt, hier liegt nur Markdown.
 * Ein Befehl, den Git ablehnt, wirft nicht, sondern meldet `ok: false`.
 */
export function tryGit(args, { cwd = process.cwd(), input, env, timeout = REMOTE_LIMIT } = {}) {
  const limit = REMOTE.includes(args[0]) ? { timeout } : {}
  const options = { cwd, input, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true, ...limit }
  const run = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { ...options, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...env } })
  if (run.error?.code === 'ETIMEDOUT') throw new Stop(`git ${args[0]}: Der Remote antwortet seit ${timeout / 1000} s nicht.`)
  if (run.error) throw new Stop(`git lässt sich nicht starten: ${run.error.message}`)
  // Eine Adresse kann Zugangsdaten tragen; die Meldung landet womöglich in einer Datei.
  return { ok: run.status === 0, out: run.stdout, err: run.stderr.trim().replace(/\/\/[^/@\s]+@/g, '//') }
}

export function git(args, options) {
  const { ok, out, err } = tryGit(args, options)
  if (!ok) throw new Stop(`git ${args[0]}: ${err}`)
  return out.trim()
}

/** @typedef {{ nr: string, remote: string, branch: string }} Place */

const branchOf = (nr) => `factory/${nr}/koordination`
const remotes = () => git(['remote']).split('\n').filter(Boolean)

/** Die Branches des Remotes, die auf eines der Muster passen: Name auf Commit. */
export function heads(remote, patterns) {
  const lines = git(['ls-remote', '--heads', remote, ...patterns.map((name) => `refs/heads/${name}`)]).split('\n')
  return new Map(lines.filter(Boolean).map((line) => [line.split('\t')[1].slice('refs/heads/'.length), line.split('\t')[0]]))
}

function known(name) {
  if (!remotes().includes(name)) throw new Stop(`Kein Remote „${name}“; es gibt: ${remotes().join(', ') || 'keines'}`)
  return name
}

/** Der Remote, der zu `<besitzer>/<name>` führt. */
export function remoteFor(repository, name) {
  if (name) return known(name)
  const end = `/${repository.toLowerCase()}`
  const url = (remote) => `/${git(['remote', 'get-url', remote]).toLowerCase().replace(/\\/g, '/').replace(/\/$/, '').replace(/\.git$/, '')}`
  const found = remotes().find((remote) => url(remote).replace(/:(?!\/)/g, '/').endsWith(end))
  if (found) return found
  throw new Stop(`Kein Remote führt zu ${repository}. Mit \`git remote add\` anlegen oder mit --remote nennen.`)
}

/** Findet den Remote mit dem Koordinationsbranch, wie er in diesem Klon auch heißt. @returns {Place} */
export function findPlace(nr, name) {
  const branch = branchOf(nr)
  if (name) return { nr, remote: known(name), branch }
  const failed = []
  const found = remotes().flatMap((remote) => {
    const { ok, out, err } = tryGit(['ls-remote', '--heads', remote, `refs/heads/${branch}`])
    if (!ok) failed.push(`${remote}: ${err}`)
    return ok && out.trim() ? [{ remote, commit: out.split('\t')[0] }] : []
  })
  if (new Set(found.map((one) => one.commit)).size > 1)
    throw new Stop(`${branch} gibt es verschieden auf ${found.map((one) => one.remote).join(', ')}; bitte --remote nennen.`)
  if (found.length) return { nr, remote: found[0].remote, branch }
  throw new Stop([`Den Branch ${branch} gibt es auf keinem Remote dieses Klons (${remotes().join(', ')}).`, ...failed].join('\n'))
}

export const newPlace = (nr, remote) => ({ nr, remote, branch: branchOf(nr) })

/** Holt Branches in eigene Refs und gibt ihre Commits zurück. Zwei Aufrufe im selben Klon können sich dabei sperren. */
export function fetch({ nr, remote }, names) {
  const ref = (name) => `refs/factory/${nr}/geholt/${name}`
  const args = ['fetch', '--quiet', '--no-tags', '--no-write-fetch-head', remote]
  for (let attempt = 1; ; attempt++) {
    const { ok, err } = tryGit([...args, ...names.map((name) => `+refs/heads/${name}:${ref(name)}`)])
    if (ok) return names.map((name) => git(['rev-parse', '--verify', `${ref(name)}^{commit}`]))
    if (attempt === STUCK) throw new Stop(`${names.join(', ')} lässt sich nicht von ${remote} holen: ${err}`)
    pause(attempt)
  }
}

export const contains = (commit, older, cwd) => tryGit(['merge-base', '--is-ancestor', older, commit], { cwd }).ok

/** Der Stand an einem Commit des Koordinationsbranchs, mit den Texten der Dateien. */
export function stateAt(nr, commit) {
  const names = git(['ls-tree', '-r', '-z', '--name-only', commit, '--', 'KOORDINATION.md', 'pakete/']).split('\0')
  const texts = names.filter(Boolean).map((name) => [name, tryGit(['cat-file', 'blob', `${commit}:${name}`]).out])
  const files = new Map(texts)
  return { commit, files, ...readState(nr, files) }
}

/** Baut einen Commit auf `parent` (ohne ihn verwaist), ohne einen Arbeitsbaum oder dessen Index zu berühren. */
export function commitFiles(parent, files, message) {
  const folder = mkdtempSync(join(tmpdir(), 'factory-'))
  const env = { GIT_INDEX_FILE: join(folder, 'index') }
  try {
    if (parent) git(['read-tree', parent], { env })
    for (const [path, text] of Object.entries(files)) {
      const blob = git(['hash-object', '-w', '--stdin'], { input: text })
      git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], { env })
    }
    const parents = parent ? ['-p', parent] : []
    return git(['commit-tree', git(['write-tree'], { env }), ...parents], { input: message })
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

/** Pusht ohne Force; `ok` ist falsch, wenn Git ablehnt. */
export const push = ({ remote }, commit, branch, cwd) => tryGit(['push', '--quiet', remote, `${commit}:refs/heads/${branch}`], { cwd })

/**
 * Wiederholt `step` am jeweils neuen Stand, bis er etwas zurückgibt. `step` bekommt den Commit des Remotes und gibt entweder
 * `{ value }` zurück oder `{ err }` nach einem abgelehnten Push.
 */
export function retry(place, step) {
  let [before, stuck] = ['', 0]
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const [commit] = fetch(place, [place.branch])
    stuck = commit === before ? stuck + 1 : 0
    before = commit
    const result = step(commit)
    if (!result.err) return result.value
    if (stuck + 1 >= STUCK) throw new Stop(`Der Push auf ${place.branch} scheitert, es ist nichts verloren: ${result.err}`)
    pause(attempt)
  }
  throw new Stop(`${place.branch} ändert sich zu schnell; bitte noch einmal aufrufen, es ist nichts verloren.`)
}

const commonDir = (cwd) => git(['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd })
export const rebasing = (cwd) =>
  ['rebase-merge', 'rebase-apply'].some((name) => existsSync(git(['rev-parse', '--path-format=absolute', '--git-path', name], { cwd })))
export const isDirty = (cwd) => git(['status', '--porcelain'], { cwd }) !== ''

/** Der Ordner eines Beteiligten im Hauptcheckout, damit zwei Sitzungen eines Rechners sich nicht in die Dateien schreiben. */
export function folderOf(nr, who) {
  const main = git(['worktree', 'list', '--porcelain']).split('\n')[0].slice('worktree '.length)
  return join(main, '.claude', 'worktrees', `factory-${nr}-${who}`)
}

export const oldFolder = (path) =>
  `${path} gehört zu einer früheren Koordination. Ungesichertes daraus retten, dann \`git worktree remove --force "${path}"\` und noch einmal aufrufen.`

/** Legt den Ordner an oder bringt ihn auf `commit`. Ungesicherte Änderungen und eigene Commits darin bleiben stehen. */
export function openFolder(nr, who, commit) {
  const path = folderOf(nr, who)
  if (!existsSync(path)) git(['worktree', 'add', '--quiet', '--force', '--detach', path, commit])
  else if (git(['rev-parse', '--show-prefix'], { cwd: path }) !== '' || commonDir(path) !== commonDir())
    throw new Stop(`${path} ist kein Worktree dieses Repositorys; bitte zur Seite legen.`)
  else if (!tryGit(['merge-base', 'HEAD', commit], { cwd: path }).ok) throw new Stop(oldFolder(path))
  else if (!rebasing(path) && !isDirty(path) && contains(commit, 'HEAD', path)) git(['checkout', '--quiet', '--detach', commit], { cwd: path })
  return path
}

const seenFile = (nr, who) => join(commonDir(), `factory-${nr}-${who}.json`)

/** Was ein Beteiligter auf diesem Rechner zuletzt gemeldet bekam; ohne oder mit kaputter Datei null. */
export function readSeen(nr, who) {
  try {
    const { commit, branches, session } = JSON.parse(readFileSync(seenFile(nr, who), 'utf8'))
    return /^[0-9a-f]{40,64}$/.test(commit) ? { commit, branches: { ...branches }, session: String(session) } : null
  } catch {
    return null
  }
}

export const newSession = () => randomUUID().slice(0, 8)
/** `session` steht im Trailer der eigenen Commits und unterscheidet Klone, die denselben Namen benutzen. */
export const writeSeen = (nr, who, session, commit, branches = {}) =>
  writeFileSync(seenFile(nr, who), JSON.stringify({ commit, branches, session }))
