/**
 * Der Branch eines Pull Requests liegt auf dem Rechner anders als bei GitHub (remote-control/312): Gezeigt wird immer der
 * Stand von GitHub, samt Prüfungen und Diskussion. Mit echtem Git: `github` ist ein zweites Repository, in das ein
 * anderer Rechner schreibt.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { spawnGit } from '@src/main/adapters/platform/git-launch'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import type { PullRequest } from '@src/shared/pull-requests'
import { realGitRepo } from '../git/real-git'

const repository = 'org/example'
const time = '2026-01-02T03:04:05Z'
const pr: PullRequest = {
  ...{ id: 'p', title: 'T', description: '', branch: 'thema', base: 'main', assignees: [], stage: null },
  ...{ contextId: null, worktree: null, merged: false, closed: false, local: true, notes: [], blockers: [] },
  ...{ tickets: [], favorite: false, approval: null },
  platform: { kind: 'github', repository, number: 1, url: 'u', head: '', draft: false, labels: [], author: 'Kim' }
}

/** Der Pull Request, wie GitHub ihn beschreibt. */
const detail = (head: string, base: string, files: number): unknown => {
  const place = { repo: { full_name: repository } }
  return {
    ...{ number: 1, comments: 1, review_comments: 0, commits: 1, changed_files: files },
    ...{ additions: files, deletions: 0, title: 'T', updated_at: time, body: '', draft: false },
    ...{ state: 'open', merged_at: null, user: { login: 'Kim' }, assignees: [], labels: [] },
    ...{ head: { sha: head, ref: 'thema', ...place }, base: { sha: base, ref: 'main', ...place } }
  }
}
/** Prüfungen, Kommentare und Commits zu seinem Kopf. */
function aroundHead(path: string, head: string): unknown {
  if (path.includes('/check-runs')) {
    const run = { id: 1, name: 'CI', status: 'completed', conclusion: 'success', head_sha: head }
    return { total_count: 1, check_runs: [{ ...run, started_at: time, completed_at: time }] }
  }
  if (path.includes('/status?')) return { sha: head, total_count: 0, statuses: [] }
  if (path.includes('/issues/1/comments')) return [{ id: 1, user: { login: 'Kim' }, body: 'Gut so', created_at: time }]
  if (path.includes('/commits?')) return [{ sha: head, commit: { message: 'von GitHub' } }]
  return []
}

/** Ein Rechner (`here`) und GitHub samt dem anderen Rechner (`there`), zu Beginn auf demselben Stand. */
async function setup() {
  const { repo: here, git, env } = await realGitRepo()
  const there = `${here}-github`
  mkdirSync(there)
  const at = (folder: string) => {
    const call = async (...args: string[]) => {
      const user = ['-c', 'user.name=a', '-c', 'user.email=a@b.c']
      return (await git('-C', folder, ...user, ...args)).trim()
    }
    async function commit(name: string): Promise<string> {
      writeFileSync(join(folder, name), `${name}\n`)
      await call('add', '-A')
      await call('commit', '-qm', name)
      return call('rev-parse', 'HEAD')
    }
    return { git: call, commit }
  }
  const [mine, other] = [at(here), at(there)]
  await other.git('init', '-q', '-b', 'main')
  await other.commit('start')
  await other.git('switch', '-qc', 'thema')
  await other.commit('eins')
  // `origin` nennt GitHub; geholt wird aus dem zweiten Ordner.
  const fetch = () => mine.git('fetch', '-q', there, '+refs/heads/*:refs/remotes/origin/*')
  await mine.git('remote', 'add', 'origin', `git@github.com:${repository}.git`)
  await fetch()
  await mine.git('branch', '-f', 'main', 'refs/remotes/origin/main')
  await mine.git('switch', '-q', '--no-track', '-c', 'thema', 'refs/remotes/origin/thema')

  const asked: string[] = []
  const gh = async (args: string[]): Promise<unknown> => {
    const path = args[3] ?? ''
    asked.push(args.join(' '))
    if (path === 'user') return { login: 'Kim' }
    if (args[0] === 'auth') return true
    const head = await other.git('rev-parse', 'thema')
    const base = await other.git('rev-parse', 'main')
    const files = (await other.git('diff', '--name-only', `${base}...${head}`)).split('\n').filter(Boolean)
    if (path.endsWith('/pulls/1')) return detail(head, base, files.length)
    if (path.includes('/files'))
      return files.map((filename) => ({ filename, patch: `@@ -0,0 +1 @@\n+${filename}`, additions: 1, deletions: 0 }))
    return aroundHead(path, head)
  }
  const port = createPullRequestGit(
    { runGit: (args, options) => spawnGit('git', args, { ...options, env }) },
    createGitHubClient(gh)
  )
  /** Alles, was sich durch Lesen nicht ändern darf. */
  const untouched = async () => [
    await mine.git('for-each-ref', '--format=%(refname) %(objectname)'),
    await mine.git('status', '--porcelain=v2', '--branch'),
    await mine.git('rev-parse', 'HEAD')
  ]
  /** Liest beides: was sofort dasteht und was danach von GitHub kommt. */
  async function read() {
    const before = await untouched()
    const [quick, whole] = [await port.local!(here, pr), await port.inspect(here, pr)]
    expect(await untouched()).toEqual(before)
    if ('reason' in quick) throw Error(quick.reason)
    if ('reason' in whole) throw Error(whole.reason)
    return { quick: quick.value, whole: whole.value }
  }
  /** Der volle Stand gehört zum Commit bei GitHub, mit Prüfungen und Diskussion, und nennt kein Problem. */
  async function showsGithub() {
    const { quick, whole } = await read()
    expect(whole).toMatchObject({
      ...{ head: await other.git('rev-parse', 'thema'), base: await other.git('rev-parse', 'main') },
      ...{ runs: [{ name: 'CI' }], messages: [{ body: 'Gut so' }], checksPassed: true }
    })
    expect(whole).not.toHaveProperty('remoteProblem')
    return { quick, whole }
  }
  return { here, mine, other, fetch, port, read, showsGithub, asked }
}

it('zeigt den Stand von GitHub und sagt, dass er weiter ist, wenn der lokale Branch nur älter ist', async () => {
  const { other, fetch, showsGithub, asked } = await setup()
  await other.commit('zwei')
  await fetch()
  const { quick, whole } = await showsGithub()
  for (const seen of [quick, whole]) {
    expect(seen.diff).toContain('+zwei')
    expect(seen.apart).toEqual({ ahead: 0, further: true })
  }
  // Was geholt ist, liest der Rechner selbst.
  expect(asked.some((call) => call.includes('/files'))).toBe(false)
})

it('zeigt ihn auch, wenn er noch nicht geholt ist', async () => {
  const { other, showsGithub } = await setup()
  await other.commit('zwei')
  const { quick, whole } = await showsGithub()
  expect(quick.diff).not.toContain('+zwei')
  expect(whole.diff).toContain('+zwei')
  expect(whole.apart).toEqual({ ahead: 0, further: true })
})

it('stört sich nicht daran, wenn nur das Ziel lokal älter ist', async () => {
  const { other, fetch, showsGithub } = await setup()
  await other.git('switch', '-q', 'main')
  await other.commit('drüben')
  await fetch()
  const { whole } = await showsGithub()
  expect(whole.diff).toContain('+eins')
  expect(whole.diff).not.toContain('drüben')
  expect(whole).not.toHaveProperty('apart')
})

it.each([
  ['und GitHub steht noch', false],
  ['und GitHub ist inzwischen weiter', true]
])('zählt eigene Commits, die noch nicht auf GitHub sind, %s', async (_, moved) => {
  const { mine, other, fetch, showsGithub } = await setup()
  await mine.commit('hier-1')
  await mine.commit('hier-2')
  if (moved) await other.commit('zwei')
  const early = await showsGithub()
  await fetch()
  for (const { quick, whole } of [early, await showsGithub()])
    for (const seen of [quick, whole]) {
      // Was noch nicht geholt ist, weiß der Rechner allein nicht.
      const further = moved && (seen === whole || seen.head === whole.head)
      expect(seen.apart).toEqual({ ahead: 2, ...(further && { further: true }) })
      expect(seen.diff).not.toContain('+hier-1')
    }
})

it('sagt, wenn der Branch auf GitHub umgeschrieben wurde, und zählt nur, was dort nie war', async () => {
  const { mine, other, fetch, showsGithub } = await setup()
  const rewrite = async () => {
    await other.git('reset', '-q', '--hard', 'main')
    await other.commit('anders')
    await fetch()
  }
  await rewrite()
  expect((await showsGithub()).whole.apart).toEqual({ ahead: 0, rewritten: true })
  await mine.commit('hier')
  const { whole } = await showsGithub()
  expect(whole.apart).toEqual({ ahead: 1, rewritten: true })
  expect(whole.diff).toContain('+anders')
})

it('hält beim Schreiben am lokalen Branch fest: Ein anderer Stand bei GitHub reicht nicht zum Mergen', async () => {
  const { here, other, fetch, port, showsGithub, asked } = await setup()
  await other.commit('zwei')
  await fetch()
  const { head, base } = (await showsGithub()).whole
  const merge = { kind: 'merge', id: pr.id, head, base, repository, login: 'Kim' } as const
  expect(await port.run(here, pr, merge)).toEqual({ reason: 'stale' })
  expect(asked.some((call) => call.includes('/merge'))).toBe(false)
})

it('lässt eine offene Änderung in der Arbeitskopie weiter gegen eine Freigabe sprechen', async () => {
  const { here, other, read } = await setup()
  await other.commit('zwei')
  writeFileSync(join(here, 'offen'), 'neu')
  expect((await read()).whole).toMatchObject({ dirty: true })
})
