/** Welchen Stand der Dienst der App als nächsten nimmt (remote-control/121, 149), an echten Repositorys. */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { nextVersion, type Verdict } from '../../../scripts/lib/app-dienst.mjs'

describe('Der nächste Stand', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-dienst-'))
  afterAll(() => rmSync(folder, { recursive: true, force: true }))
  let count = 0
  let work: string
  let run: string
  /** Was auf GitHub Kopf des Branches war, der neueste zuerst. */
  let heads: string[]
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
  function commit(file = 'app.txt', text = String(++count)) {
    writeFileSync(join(work, file), text)
    git(work, 'add', '-A')
    git(work, 'commit', '-qm', text)
    return git(work, 'rev-parse', 'HEAD')
  }
  const publish = (...args: string[]) => {
    git(work, 'push', '-q', ...args, 'origin', 'HEAD:refs/heads/arbeit')
    git(run, 'fetch', '-q', 'origin', '+refs/heads/arbeit:refs/remotes/origin/arbeit')
    heads.unshift(git(work, 'rev-parse', 'HEAD'))
  }
  /** Ein Push mit so vielen Commits; nennt den letzten. */
  function pushed(commits = 1) {
    for (let n = 0; n < commits; n++) commit()
    publish()
    return heads[0]!
  }
  const next = (verdicts: Record<string, Verdict>, failed?: string) =>
    nextVersion(
      {
        git: (args) => spawnSync('git', args, { cwd: run, encoding: 'utf8' }),
        verdict: (id) => verdicts[id] ?? 'open',
        heads: async () => heads
      },
      { remote: 'arbeit', local: 'lauf', failed }
    )

  beforeEach(() => {
    heads = []
    const place = join(folder, String(++count))
    mkdirSync(place)
    git(place, 'init', '-q', '--bare', 'ziel.git')
    git(place, 'init', '-q', '-b', 'arbeit', 'arbeit')
    work = join(place, 'arbeit')
    git(work, 'remote', 'add', 'origin', join(place, 'ziel.git'))
    commit('package-lock.json', '{}')
    git(work, 'push', '-q', 'origin', 'HEAD:refs/heads/arbeit')
    git(place, 'clone', '-q', '-b', 'arbeit', join(place, 'ziel.git'), 'lauf')
    run = join(place, 'lauf')
    git(run, 'switch', '-qc', 'lauf')
  })

  it('nimmt den neuesten grünen Commit und nie einen roten oder ungeprüften', async () => {
    const [green, newest, red, open] = [pushed(), pushed(), pushed(), pushed()] as const
    expect(await next({ [green]: 'green', [newest]: 'green', [red]: 'red', [open]: 'open' })).toEqual({
      target: newest
    })
    expect(await next({ [red]: 'red' })).toEqual({ reason: expect.stringContaining('grün') })
  })

  it('versucht einen gescheiterten Stand und ältere nicht noch einmal, erst einen neueren grünen', async () => {
    const [older, failed] = [pushed(), pushed()] as const
    const verdicts: Record<string, Verdict> = { [older]: 'green', [failed]: 'green' }
    expect(await next(verdicts, failed)).toEqual({ reason: expect.stringContaining('grün') })
    const newer = pushed()
    expect(await next({ ...verdicts, [newer]: 'green' }, failed)).toEqual({ target: newer })
  })

  it('tut nichts, wenn der Worktree aktuell ist', async () => {
    expect(await next({})).toEqual({})
  })

  it('hält an, wenn der Worktree auf einem anderen Branch steht', async () => {
    const id = commit()
    publish()
    git(run, 'switch', '-qc', 'anderer')
    expect(await next({ [id]: 'green' })).toEqual({ held: 'branch' })
  })

  it('hält an bei lokalen Änderungen, auch an neuen Dateien', async () => {
    const id = commit()
    publish()
    writeFileSync(join(run, 'neu.txt'), 'x')
    expect(await next({ [id]: 'green' })).toEqual({ held: 'changes' })
  })

  it('hält an, wenn der Verlauf umgeschrieben wurde', async () => {
    git(work, 'commit', '-q', '--amend', '-m', 'anders')
    const id = commit()
    publish('--force')
    expect(await next({ [id]: 'green' })).toEqual({ held: 'rewritten' })
  })

  it('hält an bei eigenen Commits im Worktree', async () => {
    writeFileSync(join(run, 'app.txt'), 'eigen')
    git(run, 'add', '-A')
    git(run, 'commit', '-qm', 'eigen')
    expect(await next({})).toEqual({ held: 'commits' })
  })

  it('hält an, wenn sich package-lock.json ändert', async () => {
    commit('package-lock.json', '{"neu":1}')
    const id = commit()
    publish()
    expect(await next({ [id]: 'green' })).toEqual({ held: 'dependencies' })
  })

  it('findet einen grünen Kopf auch als zweiten Elternteil eines Merges (remote-control/149)', async () => {
    git(work, 'switch', '-qc', 'weiter')
    commit('weiter.txt')
    git(work, 'switch', '-q', 'arbeit')
    const green = pushed()
    git(work, 'switch', '-q', 'weiter')
    git(work, 'merge', '-q', '-m', 'A übernommen', 'arbeit')
    publish()
    expect(git(work, 'rev-list', '--first-parent', 'HEAD').split('\n')).not.toContain(green)
    expect(await next({ [green]: 'green', [heads[0]!]: 'red' })).toEqual({ target: green })
    expect(await next({ [green]: 'green' })).toEqual({ target: green })
    // Er lief schon nicht: Dann kommt er nicht noch einmal, auch nicht über den Merge.
    expect(await next({ [green]: 'green' }, green)).toEqual({ reason: expect.stringContaining('grün') })
  })

  it('findet den vorigen grünen Kopf hinter einem Push mit vielen Commits', async () => {
    const green = pushed()
    pushed(12)
    expect(await next({ [green]: 'green' })).toEqual({ target: green })
  })

  it('nimmt keinen Kopf, der nicht im Verlauf steht, etwa aus einem Fork mit gleichem Branchnamen', async () => {
    pushed()
    heads.unshift('0123456789012345678901234567890123456789')
    git(work, 'switch', '-qc', 'fork', 'HEAD~1')
    const foreign = commit('fork.txt')
    git(work, 'push', '-q', 'origin', 'HEAD:refs/heads/fork')
    git(run, 'fetch', '-q', 'origin')
    heads.unshift(foreign)
    expect(await next(Object.fromEntries(heads.slice(0, 2).map((id) => [id, 'green'])))).toEqual({
      reason: expect.stringContaining('grün')
    })
  })

  it('nimmt keinen grünen Commit, der nur über einen Merge hineinkam', async () => {
    git(work, 'switch', '-q', '--orphan', 'fremd')
    const foreign = commit('fremd.txt')
    git(work, 'switch', '-q', 'arbeit')
    git(work, 'merge', '-q', '--allow-unrelated-histories', '-m', 'dazu', 'fremd')
    publish()
    expect(await next({ [foreign]: 'green' })).toEqual({ reason: expect.stringContaining('grün') })
  })
})
