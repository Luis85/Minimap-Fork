/**
 * Rückfragen ohne Fenster (git/10): An jeder Stelle, die das Fenster fragt, endet der Lauf eines anderen Aufrufers mit
 * `confirm` und der Frage als Daten und ändert nichts, weder hier noch an der Gegenstelle. Mit `confirmed: true` führt er aus.
 */
import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, type TestContext } from 'vitest'
import type { GitRunEnd, GitRunOptions } from '@src/main/git/git-run'
import { readBranches, readStashes } from '@src/main/git/git-bar'
import type { GitAction } from '@src/shared/git/git-actions'
import { messages } from '@src/shared/i18n/current'
import { setup, slow } from './git-panel-fixture'

async function world(ctx: TestContext) {
  const repo = await setup(ctx)
  const { service, git, remote, cwd } = repo
  const act = (action: GitAction, options?: GitRunOptions): Promise<GitRunEnd> =>
    service.start(cwd, action, options).done
  /** Alles, was eine Aktion ändern könnte: Refs, Index, Arbeitsordner, Stashes, Konfiguration und die Gegenstelle. */
  const everything = async () => ({
    refs: await git('for-each-ref', '--format=%(refname) %(objectname)'),
    head: await git('rev-parse', 'HEAD', '--symbolic-full-name', 'HEAD'),
    status: await git('status', '--porcelain=v2', '--branch'),
    index: await git('write-tree'),
    stashes: await git('stash', 'list', '--format=%H %gs'),
    config: await git('config', '--local', '--list'),
    remote: await remote('for-each-ref', '--format=%(refname) %(objectname)')
  })
  /** Ohne Bestätigung nichts als die Frage, mit ihr das Ergebnis. */
  async function asks(action: GitAction, named: string) {
    const before = await everything()
    const end = await act(action)
    if (end.ok || end.reason !== 'confirm') throw new Error('Keine Rückfrage: ' + JSON.stringify(end))
    expect(end.question).toEqual({
      ...{ title: expect.any(String), action: expect.any(String), body: expect.stringContaining(named) }
    })
    expect(end.declined).toEqual({ ok: false, reason: 'cancelled' })
    expect(await everything()).toEqual(before)
    // Eine Antwort auf eine andere Frage gilt nicht.
    const wrong = { ...end.question, body: 'etwas anderes' }
    expect(await act(action, { confirmed: true, answers: [wrong] })).toMatchObject({ reason: 'confirm' })
    expect(await everything()).toEqual(before)
    return end
  }
  return { ...repo, act, asks, everything }
}

it('panel-commit: einen veröffentlichten Commit ändern', slow, async (ctx) => {
  const { start, git, review, act, asks } = await world(ctx)
  const old = await start()
  await git('push', '-u', 'origin', 'main')
  const action = { kind: 'amend', message: 'Neu gesagt', review: await review() } as const
  await asks(action, old)
  expect(await act(action, { confirmed: true })).toMatchObject({ ok: true })
  expect(await git('log', '-1', '--format=%s')).toBe('Neu gesagt')
})

it('panel-push: nur einen Teil der Commits veröffentlichen', slow, async (ctx) => {
  const { start, git, remote, review, act, asks } = await world(ctx)
  await start()
  await git('push', '-u', 'origin', 'main')
  await git('commit', '--allow-empty', '-qm', 'Eins')
  const through = await git('rev-parse', 'HEAD')
  await git('commit', '--allow-empty', '-qm', 'Zwei')
  const action = { kind: 'push', source: await review(), through } as const
  await asks(action, through)
  expect(await act(action, { confirmed: true })).toEqual({ ok: true })
  expect(await remote('rev-parse', 'main')).toBe(through)
})

/** Ein Commit, den ein Hook änderte und den seither niemand ansah. */
async function changedByHook(ctx: TestContext) {
  const repo = await world(ctx)
  await repo.start()
  await repo.git('push', '-u', 'origin', 'main')
  const review = await repo.stage('vorher')
  const hook = await repo.hook('pre-commit', 'echo hook > a\ngit add a')
  expect(await repo.act({ kind: 'commit', manual: true, review, message: 'Anpassung' })).toMatchObject({
    reason: 'changed-commit'
  })
  await rm(hook)
  return { ...repo, changed: await repo.git('rev-parse', 'HEAD') }
}

it('panel-push: einen Commit veröffentlichen, den ein Hook änderte', slow, async (ctx) => {
  const { remote, review, act, asks, changed } = await changedByHook(ctx)
  const action = { kind: 'push', source: await review() } as const
  await asks(action, changed)
  expect(await act(action, { confirmed: true })).toEqual({ ok: true })
  expect(await remote('rev-parse', 'main')).toBe(changed)
})

it(
  'committen und veröffentlichen fragt vor dem Commit; das Fenster behält bei „Nein“ den Commit',
  slow,
  async (ctx) => {
    const { remote, stage, act, asks, changed, git, run, confirm } = await changedByHook(ctx)
    const pushed = await remote('rev-parse', 'main')
    const action = { kind: 'commit', manual: true, review: await stage('Neu'), message: 'Drei', publish: {} } as const
    const end = await asks(action, changed)
    expect(end.instead).toEqual({ kind: 'commit', manual: true, review: action.review, message: 'Drei' })
    expect(await run(action)).toEqual({ ok: false, reason: 'cancelled', commitKept: true })
    expect(confirm).toHaveBeenCalledOnce()
    // Der Dialog sagt, dass „Nein“ nur dem Veröffentlichen gilt.
    expect(confirm.mock.lastCall?.[0]).toEqual({
      ...end.question,
      body: `${end.question.body}\n${messages().gitSync.commitStays}`
    })
    expect(await git('log', '-1', '--format=%s')).toBe('Drei')
    expect(await remote('rev-parse', 'main')).toBe(pushed)

    const next = { ...action, message: 'Vier', review: await stage('Noch neuer') }
    expect(await act(next, { confirmed: true })).toEqual({ ok: true })
    expect(await remote('rev-parse', 'main')).toBe(await git('rev-parse', 'HEAD'))
  }
)

/** Die Gegenstelle ist weiter, der lokale Stand läuft daneben. */
async function diverged(ctx: TestContext) {
  const repo = await world(ctx)
  const { git } = repo
  const old = await repo.start()
  await git('push', '-u', 'origin', 'main')
  await git('commit', '--allow-empty', '-qm', 'Fremd')
  const theirs = await git('rev-parse', 'HEAD')
  await git('push', 'origin', 'main')
  await git('reset', '-q', '--hard', old)
  return { ...repo, theirs }
}

it('panel-push: die Gegenstelle überschreibt nur, wer die Spitze aus der Frage nennt', slow, async (ctx) => {
  const { git, remote, review, act, theirs, everything, pty } = await diverged(ctx)
  await git('commit', '--allow-empty', '-qm', 'Lokal')
  const action = { kind: 'push', source: await review() } as const
  const before = await everything()
  // `confirmed` allein genügt nicht: Der Aufrufer kann die Spitze noch nicht kennen.
  const end = await act(action, { confirmed: true })
  if (end.ok || end.reason !== 'confirm') throw new Error('Keine Rückfrage')
  expect(end).toMatchObject({ question: { overwrites: theirs }, declined: { reason: 'rejected' } })
  expect(await everything()).toEqual(before)

  // Hat sie sich seither bewegt, weist die Gegenstelle den Push ab.
  await git('push', '-f', 'origin', 'HEAD~1:refs/heads/main')
  const moved = await remote('rev-parse', 'main')
  const answered = { confirmed: true, answers: [end.question] }
  expect(await act(action, answered)).toMatchObject({ ok: false, reason: 'rejected' })
  expect(await remote('rev-parse', 'main')).toBe(moved)

  await git('push', '-f', 'origin', theirs + ':refs/heads/main')
  const spawned = pty.spawned.length
  expect(await act(action, answered)).toEqual({ ok: true })
  expect(await remote('rev-parse', 'main')).toBe(action.source.head)
  // Ein Push mit dieser Lease, kein zweiter abgewiesener davor.
  expect(pty.spawned.slice(spawned).map(({ request }) => request.args.join(' '))).toEqual([
    expect.stringContaining('--force-with-lease=refs/heads/main:' + theirs)
  ])
})

it('steht der Commit schon, bestätigt der zweite Aufruf nur das Veröffentlichen', slow, async (ctx) => {
  const { git, remote, stage, act, run, confirm, theirs } = await diverged(ctx)
  const action = { kind: 'commit', manual: true, review: await stage('Neu'), message: 'Lokal', publish: {} } as const
  const end = await act(action, { confirmed: true })
  const made = await git('rev-parse', 'HEAD')
  if (end.ok || end.reason !== 'confirm') throw new Error('Keine Rückfrage')
  expect(end).toMatchObject({ made, question: { overwrites: theirs }, declined: { commitKept: true } })
  expect(end).not.toHaveProperty('instead')
  expect(await remote('rev-parse', 'main')).toBe(theirs)
  expect(await act(action, { confirmed: true, answers: [end.question], made })).toEqual({ ok: true })
  expect(await remote('rev-parse', 'main')).toBe(made)
  expect(await git('rev-parse', 'HEAD')).toBe(made)

  // Dasselbe am Fenster, in einem Zug.
  await git('push', '-f', 'origin', theirs + ':refs/heads/main')
  confirm.mockResolvedValue(true)
  const again = { ...action, review: await stage('Noch neuer'), message: 'Zwei' }
  expect(await run(again)).toEqual({ ok: true })
  expect(await remote('rev-parse', 'main')).toBe(await git('rev-parse', 'HEAD'))
  expect(await git('rev-list', '--count', 'HEAD')).toBe('3')
})

it('panel-stash: einen Stash löschen', slow, async (ctx) => {
  const { start, git, cwd, sources, act, asks } = await world(ctx)
  await start()
  await writeFile(join(cwd, 'a'), 'B\n')
  await git('stash', 'push', '-m', 'Entwurf')
  const read = await readStashes(cwd, sources)
  const [item] = read.ok ? read.stashes : []
  if (!item?.proof) throw new Error('Kein Stash')
  const action = { kind: 'stash-drop', index: item.index, hash: item.hash, proof: item.proof } as const
  await asks(action, 'Entwurf')
  expect(await act(action, { confirmed: true })).toEqual({ ok: true })
  expect(await git('stash', 'list')).toBe('')
})

it('panel-delete: einen entfernten Branch löschen', slow, async (ctx) => {
  const { start, git, remote, cwd, sources, act, asks } = await world(ctx)
  await start()
  await git('branch', 'side')
  await git('push', 'origin', 'main', 'side')
  const read = await readBranches(cwd, sources)
  const row = read.ok ? read.remote.find(({ name }) => name === 'side') : undefined
  if (!row?.tip || !row.proof) throw new Error('Kein Ziel')
  const target = { remote: 'origin', branch: 'side', tip: row.tip, proof: row.proof }
  const action = { kind: 'delete-remote-branch', ...target } as const
  await asks(action, row.tip)
  expect(await act(action, { confirmed: true })).toEqual({ ok: true })
  expect(await remote('branch', '--list', 'side')).toBe('')
})

it('operation-plan: den Verlauf ändern und ein Tag veröffentlichen', slow, async (ctx) => {
  const { start, git, act, asks, pty } = await world(ctx)
  const head = await start()
  const edit = { operation: 'branch', branch: 'main', head, name: 'neu', target: head } as const
  await asks({ kind: 'revision', edit }, 'neu')
  expect(await act({ kind: 'revision', edit }, { confirmed: true })).toEqual({ ok: true })
  expect(await git('rev-parse', 'neu')).toBe(head)

  const previous = 'https://example.invalid/team/projekt.git'
  await git('remote', 'add', 'tags', previous)
  await git('tag', 'v1')
  const tag = { kind: 'publish-tag', name: 'v1', object: head, remote: 'tags', previous } as const
  await asks(tag, 'refs/tags/v1')
  expect(pty.spawned).toEqual([])
  // Die Gegenstelle gibt es nicht; gestartet wird der Push erst jetzt.
  expect(await act(tag, { confirmed: true })).toMatchObject({ ok: false })
  expect(pty.last().request.args.slice(-3)).toEqual(['--', 'tags', head + ':refs/tags/v1'])
})
