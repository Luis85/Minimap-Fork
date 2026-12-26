/**
 * Welcher Worktree bei `--folder` zählt (RT4), mit echtem Git: nur einer, der heute auf das Repository der Umgebung
 * zurückzeigt, gleich, ob ein Fenster ihn beobachtet (`rootsOf`) oder nur Git ihn nennt (`linkedFolders`).
 */
import { mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { belongsToCaller, projectCheck } from '@src/main/agent-api'
import { isWorktreeOf } from '@src/main/git/checkout-ids'
import { linkedFolders } from '@src/main/git/worktree-list'
import { absolutePath } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'
import { codex } from '@tests/support/agent-api-example'
import { realGitRepo } from '../git/real-git'

const platform = pathPlatformFor(process.platform)
const SOMEONE = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org']

/** Ein Repository mit einem Commit und dem Worktree `a` daneben. `belongs` fragt mit und ohne Fenster dasselbe. */
async function scene() {
  const { repo, cli, git, gitMay } = await realGitRepo()
  await git(...SOMEONE, 'commit', '--allow-empty', '-m', 'Anfang')
  const a = `${repo}.worktrees/a`
  await git('worktree', 'add', '-b', 'a', a)
  const form = { platform, canonical: (path: string) => realpath(path).catch(() => undefined) }
  const folders = {
    ...form,
    isProject: projectCheck(form, () => []),
    isWorktree: (environment: string, folder: string) =>
      isWorktreeOf(environment, folder, { files: nodeGitFiles, platform })
  }
  const caller = { ...codex, environment: absolutePath(repo) }
  /** `watched`: was ein Fenster beobachtet, solange es den Wechsel noch nicht sah. */
  async function belongs(folder: string, watched = [a]): Promise<boolean> {
    const list = () => linkedFolders(repo, { cli, files: nodeGitFiles, platform })
    const closed = await belongsToCaller(folder, caller, { ...folders, linkedFolders: list })
    const open = await belongsToCaller(folder, caller, { ...folders, linkedFolders: list, rootsOf: () => watched })
    expect(open, `mit und ohne Fenster: ${folder}`).toBe(closed)
    return closed
  }
  const entry = join(repo, '.git/worktrees/a')
  return { repo, git, gitMay, a, entry, belongs }
}

it('ein echter Worktree zählt: am Ort, gesperrt, verschoben, repariert und über einen Verweis', async () => {
  const { repo, git, a, belongs } = await scene()
  mkdirSync(join(a, 'src'))
  expect(await belongs(join(a, 'src'))).toBe(true)
  await git('worktree', 'lock', a)
  expect(await belongs(a)).toBe(true)
  await git('worktree', 'unlock', a)
  const moved = `${repo}.woanders`
  await git('worktree', 'move', a, moved)
  expect(await belongs(moved)).toBe(true)
  expect(await belongs(a)).toBe(false)
  const byHand = `${repo}.von-hand`
  renameSync(moved, byHand)
  await git('worktree', 'repair', byHand)
  expect(await belongs(byHand)).toBe(true)
  symlinkSync(byHand, `${repo}.verweis`, 'junction')
  expect(await belongs(`${repo}.verweis`)).toBe(true)
}, 30_000)

it('relative Zeiger wie mit `extensions.relativeWorktrees` zählen, auch über einen Verweis', async () => {
  const { repo, a, entry, belongs } = await scene()
  writeFileSync(join(a, '.git'), `gitdir: ${relative(a, entry)}\n`)
  writeFileSync(join(entry, 'gitdir'), `${relative(entry, join(a, '.git'))}\n`)
  mkdirSync(`${repo}.tief/er`, { recursive: true })
  symlinkSync(a, `${repo}.tief/er/verweis`, 'junction')
  // Ohne die Liste von Git gefragt: Ein älteres Git liest den relativen Rückzeiger nicht.
  expect(await isWorktreeOf(repo, a, { files: nodeGitFiles, platform })).toBe(true)
  expect(await isWorktreeOf(repo, `${repo}.tief/er/verweis`, { files: nodeGitFiles, platform })).toBe(true)
  rmSync(join(a, '.git'))
  expect(await belongs(a)).toBe(false)
}, 30_000)

it('liegt am Ort des gelöschten Worktrees etwas anderes, zählt er nicht, auch gesperrt', async () => {
  const { repo, git, gitMay, a, entry, belongs } = await scene()
  const b = `${repo}.worktrees/b`
  await git('worktree', 'add', '-b', 'b', b)
  const other = await realGitRepo()
  await other.git(...SOMEONE, 'commit', '--allow-empty', '-m', 'Anfang')
  const fake = (target: string) => {
    mkdirSync(a)
    writeFileSync(join(a, '.git'), target)
  }
  /** Ein nachgebauter Eintrag außerhalb des Repositorys, der auf beide Seiten richtig zeigt. */
  const forged = `${repo}.nachgebaut/worktrees/a`
  mkdirSync(forged, { recursive: true })
  writeFileSync(join(forged, 'commondir'), join(repo, '.git'))
  writeFileSync(join(forged, 'gitdir'), join(a, '.git'))
  const replaced: Record<string, () => unknown> = {
    nichts: () => undefined,
    'leerer Ordner': () => mkdirSync(a),
    'nur Tickets': () => mkdirSync(join(a, '.scratch'), { recursive: true }),
    'neues Repository': () => other.git('init', a),
    Klon: () => other.git('clone', repo, a),
    'Worktree eines anderen Repositorys': () => other.git('worktree', 'add', '--detach', a),
    'leere .git-Datei': () => fake(''),
    '.git-Datei auf das Repository selbst': () => fake(`gitdir: ${join(repo, '.git')}`),
    '.git-Datei auf einen anderen Worktree': () => fake(`gitdir: ${join(repo, '.git/worktrees/b')}`),
    '.git-Datei auf einen nachgebauten Eintrag': () => fake(`gitdir: ${forged}`),
    'Verweis auf einen Ordner ohne Git': () => symlinkSync(`${repo}.nachgebaut`, a, 'junction')
  }
  for (const locked of [false, true]) {
    if (locked) writeFileSync(join(entry, 'locked'), '')
    for (const [name, make] of Object.entries(replaced)) {
      rmSync(a, { recursive: true, force: true })
      await gitMay('-C', other.repo, 'worktree', 'prune')
      await other.gitMay('worktree', 'prune')
      await make()
      expect(await belongs(a), name).toBe(false)
      expect(await belongs(join(a, '.')), name).toBe(false)
    }
  }
  expect(await belongs(b)).toBe(true)
}, 60_000)

it('Zufallsfälle: Verschieben, Löschen, Ersetzen und Reparieren; es zählt genau, was Git heute darin sieht', async () => {
  const { repo, gitMay, a, belongs } = await scene()
  let seed = 41
  const next = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below
  const places = [a, `${repo}.worktrees/b`, `${repo}.worktrees/c`]
  const steps = [
    (from: string, to: string) => gitMay('worktree', 'move', '-f', from, to),
    async (from: string) => rmSync(from, { recursive: true, force: true }),
    (from: string) => gitMay('init', from),
    (_: string, to: string) => gitMay('worktree', 'add', '-f', '--detach', to),
    (_: string, to: string) => gitMay('worktree', 'repair', to)
  ]
  /** Sieht Git an diesem Ort heute einen Worktree dieses Repositorys? */
  async function inGit(place: string): Promise<boolean> {
    const run = await gitMay('-C', place, 'rev-parse', '--path-format=absolute', '--git-common-dir', '--show-toplevel')
    return 'stdout' in run && run.stdout.trim() === `${repo}/.git\n${place}`
  }
  const seen = { true: 0, false: 0 }
  for (let round = 0; round < 40; round++) {
    const [from, to] = [places[next(3)]!, places[next(3)]!]
    await steps[next(5)]!(from, to)
    for (const place of places) {
      const expected = await inGit(place)
      expect(await belongs(place, places), `Runde ${round}: ${place}`).toBe(expected)
      seen[`${expected}`]++
    }
  }
  expect(Math.min(seen.true, seen.false)).toBeGreaterThan(20)
}, 60_000)
