/**
 * Der Weg der Änderungen eines Chats auf GitHub (remote-control/212). In den Pull Request kommt nur, was in diesem
 * Worktree entstand: Beginnt sein Branch bei Commits, die der Hauptbranch nicht hat, geht nichts hinaus. Hooks und
 * Signaturen führt Minimap nicht aus: Verlangt ein Projekt sie, bleibt es beim Terminal (`publish-access.ts`).
 */
import { createHash } from 'node:crypto'
import { lstat, readlink } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import type { GitHubClient } from '../../ports/github-client'
import type { HostPlatform } from '../../ports/host-platform'
import type { IdeaPulls } from '../../ports/idea-publish'
import type { WorkPublish, WorkReply } from '../../ports/work-publish'
import { confirmedCommit } from './confirmed-commit'
import { remote } from './pr-local'
import { git, pushCommit, ready } from './publish-access'
import { identity, oid, type GitCall } from './publish-status'

type Order = Parameters<WorkPublish['publish']>[1]

/** So viele Pfade nennt ein Aufruf; mehr sprengten unter Windows die Befehlszeile. */
const AT_ONCE = 100

interface Work {
  branch: string
  head: string
  base: string
  url: string
  repository: string
  files: string[]
  /** Noch nicht committet: was Git schon kennt und was neu ist. */
  open: string[]
  added: string[]
  version: string
}

const listed = (output: string): string[] => output.split('\0').filter(Boolean)

function chunks(paths: readonly string[]): string[][] {
  const count = Math.ceil(paths.length / AT_ONCE)
  return Array.from({ length: count }, (_, at) => paths.slice(at * AT_ONCE, (at + 1) * AT_ONCE))
}

/** Wohin ein Verweis zeigt; `undefined`: Es ist keiner. */
async function linkAt(path: string): Promise<string | undefined> {
  const info = await lstat(path).catch(() => undefined)
  return info?.isSymbolicLink() ? readlink(path) : undefined
}

/** Ein neuer Verweis aus dem Worktree hinaus, etwa auf `node_modules` im Hauptordner, gehört nicht in den Pull Request. */
async function leadsOut(cwd: string, path: string): Promise<boolean> {
  const target = await linkAt(join(cwd, path))
  if (target === undefined) return false
  const inside = relative(cwd, resolve(dirname(join(cwd, path)), target))
  return isAbsolute(inside) || inside.split(/[\\/]/)[0] === '..'
}

/** Neue Dateien, ohne Ordner mit eigenem Repository und Verweise nach draußen. */
async function newFiles(run: GitCall, cwd: string): Promise<string[] | undefined> {
  const output = await run(cwd, ['ls-files', '-z', '--others', '--exclude-standard'])
  if (output === undefined) return undefined
  const paths = listed(output).filter((path) => !path.endsWith('/'))
  const out = await Promise.all(paths.map((path) => leadsOut(cwd, path)))
  return paths.filter((_, at) => !out[at])
}

/** Der Inhalt jeder offenen Änderung; was gelöscht ist, hat keinen. */
async function contents(run: GitCall, cwd: string, paths: readonly string[]): Promise<string[] | undefined> {
  const links = await Promise.all(paths.map((path) => linkAt(join(cwd, path))))
  const plain = paths.filter((_, at) => links[at] === undefined)
  const hashes = await Promise.all(chunks(plain).map((part) => run(cwd, ['hash-object', '--', ...part])))
  return hashes.includes(undefined) ? undefined : [...links.map((link) => link ?? ''), ...hashes.map(String)]
}

/** Der Hauptbranch, wie `origin` ihn zuletzt nannte. */
async function mainBranch(run: GitCall, cwd: string): Promise<string | undefined> {
  const named = (await run(cwd, ['symbolic-ref', '-q', 'refs/remotes/origin/HEAD']))?.trim()
  const names = [named?.replace(/^refs\/remotes\/origin\//, ''), 'main', 'master'].filter((name) => !!name) as string[]
  for (const name of names)
    if (await run(cwd, ['rev-parse', '-q', '--verify', `refs/remotes/origin/${name}^{commit}`])) return name
  return undefined
}

/** Der Commit, bei dem der Branch begann; ohne Aufzeichnung unbekannt. */
async function beginning(run: GitCall, cwd: string, branch: string): Promise<string | undefined> {
  const moves = await run(cwd, ['reflog', 'show', '--format=%H', `refs/heads/${branch}`, '--'])
  const began = moves?.trim().split('\n').at(-1)
  return began && oid.test(began) ? began : undefined
}

/** Ob alle Commits, die der Hauptbranch nicht hat, erst in diesem Branch entstanden. Ohne Aufzeichnung gilt: nein. */
async function ownCommits(run: GitCall, cwd: string, branch: string, base: string): Promise<boolean> {
  const ahead = await run(cwd, ['rev-list', '--count', `${base}..HEAD`, '--'])
  if (ahead?.trim() === '0') return true
  const began = await beginning(run, cwd, branch)
  if (!began) return false
  return (await run(cwd, ['merge-base', '--is-ancestor', began, base])) !== undefined
}

/** Was sich gegenüber `from` geändert hat, committet und offen, nur mit Namen. */
async function namesSince(run: GitCall, cwd: string, from: string) {
  const names = ['diff', '--name-only', '-z', '--no-renames', '--no-ext-diff', '--ignore-submodules=dirty']
  const [all, open, left, added] = await Promise.all([
    run(cwd, [...names, from, '--']),
    run(cwd, [...names, 'HEAD', '--']),
    run(cwd, [...names, '--diff-filter=d', 'HEAD', '--']),
    newFiles(run, cwd)
  ])
  if (all === undefined || open === undefined || left === undefined || !added) return undefined
  const files = [...new Set([...listed(all), ...listed(open), ...added])].toSorted()
  // Ein Name, der kein UTF-8 ist, ließe sich weder zeigen noch wiederfinden.
  if (files.some((path) => path.includes('\ufffd'))) return undefined
  return { files, open: listed(open), left: listed(left), added }
}

/** Dasselbe mit dem Inhalt der offenen Änderungen. */
async function changesSince(run: GitCall, cwd: string, from: string) {
  const found = await namesSince(run, cwd, from)
  const content = found && (await contents(run, cwd, [...found.left, ...found.added]))
  return content && { ...found, content }
}

/** Was der Branch selbst seit seinem Beginn änderte, ohne das, was ein Merge aus einem anderen mitbrachte. */
async function ownSince(run: GitCall, cwd: string, began: string): Promise<string[] | undefined> {
  // Nach einem Rebase beginnt er woanders, als die Aufzeichnung sagt.
  if ((await run(cwd, ['merge-base', '--is-ancestor', began, 'HEAD'])) === undefined) return undefined
  const own = ['log', '--first-parent', '--no-merges', '--format=', '--name-only', '-z', '--no-renames']
  const [found, touched] = await Promise.all([
    namesSince(run, cwd, began),
    run(cwd, [...own, '--no-ext-diff', `${began}..HEAD`, '--'])
  ])
  if (!found || touched === undefined) return undefined
  const mine = new Set([...listed(touched), ...found.open, ...found.added])
  return found.files.filter((file) => mine.has(file))
}

/** Wie viele Dateien der Branch ändert; dieselbe Zählung wie in `look`, wo daraus ein Pull Request werden kann. */
async function count(run: GitCall, cwd: string): Promise<number | undefined> {
  const [state, base] = await Promise.all([identity(run, cwd), mainBranch(run, cwd)])
  if (!state || !base || state.branch === base) return undefined
  const main = `refs/remotes/origin/${base}`
  if (!(await ownCommits(run, cwd, state.branch, main))) {
    const began = await beginning(run, cwd, state.branch)
    return began === undefined ? undefined : (await ownSince(run, cwd, began))?.length
  }
  const from = (await run(cwd, ['merge-base', main, state.head]))?.trim()
  return from ? (await namesSince(run, cwd, from))?.files.length : undefined
}

async function look(run: GitCall, github: Pick<GitHubClient, 'repositoryOf'>, cwd: string): Promise<WorkReply<Work>> {
  const [state, origin, base] = await Promise.all([
    identity(run, cwd),
    remote(run, cwd, [github]),
    mainBranch(run, cwd)
  ])
  if (!origin) return { reason: 'no-remote' }
  if (!state || !base || state.branch === base) return { reason: 'branch' }
  const { branch, head } = state
  const main = `refs/remotes/origin/${base}`
  const from = (await run(cwd, ['merge-base', main, head]))?.trim()
  if (!from) return { reason: 'branch' }
  if (!(await ownCommits(run, cwd, branch, main))) return { reason: 'foreign' }
  const changes = await changesSince(run, cwd, from)
  if (!changes) return { reason: 'commit' }
  const { files, open, added, content } = changes
  if (!files.length) return { reason: 'empty' }
  const version = createHash('sha256')
    .update(JSON.stringify([branch, head, from, files, content]))
    .digest('hex')
  const { url, repository } = origin
  return { value: { branch, head, base, url, repository, files, open, added, version } }
}

interface Parts {
  run: GitCall
  policy: GitCall
  pulls: IdeaPulls
  github: Pick<GitHubClient, 'repositoryOf'>
}

/** Die Pfade einer Ausgabe von `git diff --raw -z`. */
const rawPaths = (raw: string): string[] => raw.split('\0').filter((_, at) => at % 2 === 1)

/** Committet alle offenen Änderungen und nichts, was nicht gezeigt wurde. */
async function commit({ run, policy }: Parts, cwd: string, work: Work, order: Order): Promise<WorkReply<string>> {
  const { open, added, head } = work
  if (!open.length && !added.length) return { value: head }
  if ((await run(cwd, ['add', '--update', '--', '.'])) === undefined) return { reason: 'commit' }
  for (const part of chunks(added))
    if ((await run(cwd, ['add', '--', ...part])) === undefined) return { reason: 'commit' }
  const shown = new Set([...open, ...added])
  const matches = (raw: string) => rawPaths(raw).every((path) => shown.has(path))
  const done = await confirmedCommit(run, cwd, work, order.title, matches, order.allowed, policy)
  if ('hash' in done) return { value: done.hash }
  return { reason: done.reason === 'denied' ? 'gone' : done.reason === 'stale' ? 'changed' : 'commit' }
}

/** Ob das Ziel noch das gezeigte ist und das Projekt einen Commit und einen Push von hier zulässt. */
async function refusalAt({ run, policy, pulls }: Parts, cwd: string, work: Work, order: Order) {
  const push = (await run(cwd, ['remote', 'get-url', '--push', '--all', 'origin']))?.trim()
  if (push !== work.url) return 'no-remote'
  if (work.repository !== order.repository) return 'changed'
  if (!(await ready(policy, cwd, false)) || !(await ready(policy, cwd, true))) return 'policy'
  const info = await pulls.repository(work.repository)
  if ('reason' in info) return info.reason
  if (info.value.isPublic !== order.isPublic) return 'changed'
  // Der Hauptbranch heißt auf GitHub anders als hier bekannt: Dann stimmte die gezeigte Liste nicht.
  return info.value.base === work.base ? undefined : 'branch'
}

async function publish(parts: Parts, cwd: string, order: Order): Promise<WorkReply<number>> {
  const { run, pulls, github } = parts
  const found = await look(run, github, cwd)
  if ('reason' in found) return found
  const work = found.value
  const { branch, base, url, repository } = work
  const refusal = await refusalAt(parts, cwd, work, order)
  if (refusal) return { reason: refusal }
  const known = await pulls.find(repository, branch)
  if ('reason' in known) return known
  if (known.value) return { value: known.value.number }
  if (work.version !== order.version) return { reason: 'changed' }
  if (!order.allowed()) return { reason: 'gone' }
  const committed = await commit(parts, cwd, work, order)
  if ('reason' in committed) return committed
  if (!order.allowed()) return { reason: 'gone' }
  if ((await pushCommit(run, cwd, { url, head: committed.value, branch })) === undefined) return { reason: 'push' }
  if (!order.allowed()) return { reason: 'gone' }
  return pulls.create(repository, { base, branch, title: order.title, body: '' })
}

export function workPublish(
  platform: Pick<HostPlatform, 'runGit'>,
  github: Pick<GitHubClient, 'ideas' | 'repositoryOf'>
): WorkPublish | undefined {
  const { ideas: pulls } = github
  if (!pulls) return
  const run = git(platform)
  const parts: Parts = { run, policy: git(platform, true), pulls, github }
  return {
    async look(cwd) {
      try {
        const found = await look(run, github, cwd)
        return 'reason' in found ? found : { value: { files: found.value.files, version: found.value.version } }
      } catch {
        return { reason: 'commit' }
      }
    },
    async count(cwd) {
      try {
        return await count(run, cwd)
      } catch {
        return undefined
      }
    },
    async publish(cwd, order) {
      try {
        return await publish(parts, cwd, order)
      } catch {
        return { reason: 'github' }
      }
    }
  }
}
