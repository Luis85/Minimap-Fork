/**
 * Git-Läufe je Umgebung unter einer Kennung vom Kern, ohne Fenster (git/10): starten, lesen, abbrechen, und was mit
 * Abfragen und dem Ende der Umgebung geschieht.
 */
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createGitActions } from '@src/main/git/git-actions'
import type { GitAuthorization, GitRunOptions } from '@src/main/git/git-run'
import { createRunOutput } from '@src/main/git/run-output'
import { windowGitRuns } from '@src/main/ipc/plugins/git/routes/window-git-runs'
import type { GitFiles } from '@src/main/ports/git-files'
import { absolutePath } from '@src/shared/brands'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { fakePtyPort } from '@tests/fakes/pty'
import { fakeWorktreeFiles } from '@tests/fakes/worktree-files'

const repo = absolutePath('/repo')
const other = absolutePath('/anders')
const files: GitFiles = {
  ...fakeWorktreeFiles('all'),
  kind: async (at) => (at === '/repo/.git' || at === '/anders/.git' ? 'directory' : undefined),
  readText: async () => undefined
}
const status = gitOutput('# branch.oid ' + 'a'.repeat(40) + '\0# branch.head main\0# branch.ab +0 -0\0')
const fetch = { kind: 'fetch' } as const
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const PASSWORD = "Password for 'https://a@b': "

function setup({ authorize, quietMs = 10 }: { authorize?: GitAuthorization; quietMs?: number } = {}) {
  const ptys = fakePtyPort({ onKill: (pty) => pty.exit({ code: 143 }) })
  const refresh = vi.fn()
  const cli = fakeGitCli({ status, switchBranch: gitOutput(''), listWorktrees: gitOutput('worktree /repo\n\n') })
  const actions = createGitActions({
    ...{ cli, files, refresh, platform: 'posix', paths: path.posix },
    visible: {
      pty: ptys.port,
      gitTerminal: async () => ({ file: 'git', args: [], env: { A: '1' }, name: 'git' }),
      quietMs
    },
    ...(authorize && { authorize })
  })
  const start = async (environment = repo, options?: GitRunOptions) => {
    const run = actions.start(environment, fetch, options)
    await tick()
    return run
  }
  return { actions, cli, ptys, refresh, start }
}

describe('Kennung und Belegung', () => {
  it('jeder Lauf hat seine eigene Kennung; der zweite im selben Ordner bekommt busy, gleich wer ihn startet', async () => {
    const { actions, ptys, start } = setup()
    const first = await start()
    const second = await start()
    expect(second.id).not.toBe(first.id)
    expect(await second.done).toEqual({ ok: false, reason: 'busy' })
    const window = windowGitRuns(actions)
    const request = { page: 1, requestId: 1, output: vi.fn(), prompt: vi.fn() }
    expect(await window.run(repo, fetch, request)).toEqual({ ok: false, reason: 'busy' })
    // Ein anderer Ordner ist frei.
    const elsewhere = await start(other)
    expect(ptys.spawned).toHaveLength(2)
    for (const pty of ptys.spawned) pty.exit({ code: 0 })
    expect([await first.done, await elsewhere.done]).toEqual([{ ok: true }, { ok: true }])
    // Umgekehrt hält auch der Lauf eines Fensters die anderen ab.
    const shown = window.run(repo, fetch, request)
    await tick()
    expect(await (await start()).done).toEqual({ ok: false, reason: 'busy' })
    ptys.last().exit({ code: 0 })
    expect(await shown).toEqual({ ok: true })
  })

  it('Abbruch, Eingabe und Größe treffen nur Umgebung und Kennung', async () => {
    const { actions, ptys, start } = setup()
    const { id, done } = await start()
    actions.input(other, id, 'fremd')
    actions.input(repo, 'fremd', 'fremd')
    actions.cancel(other, id)
    actions.cancel(repo, 'fremd')
    expect([ptys.last().written, ptys.last().kills]).toEqual([[], []])
    actions.input(repo, id, 'ja')
    actions.resize(repo, id, 80, 24)
    expect([ptys.last().written, ptys.last().resized]).toEqual([['ja'], [[80, 24]]])
    actions.cancel(repo, id)
    expect(await done).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('was Sessions im Ordner berührt, läuft ohne Prüfung der Belegung nicht', async () => {
    const action = { kind: 'switch', branch: 'neu' } as const
    const bare = setup()
    expect(await bare.actions.start(repo, action).done).toEqual({ ok: false, reason: 'refused' })
    expect(bare.cli.calls).toEqual([])
    const held = setup({ authorize: async () => 'busy' })
    expect(await held.actions.start(repo, action).done).toEqual({ ok: false, reason: 'busy' })
    expect(held.cli.calls).toEqual([])
    const free = setup({ authorize: async () => ({ dispose: () => undefined }) })
    expect(await free.actions.start(repo, action).done).toEqual({ ok: true })
  })
})

describe('Ausgabe ohne Fenster', () => {
  it('wer später kommt, liest von Beginn an und dann fortlaufend; aus einem anderen Ordner nichts', async () => {
    const { actions, ptys, start } = setup()
    const { id, done } = await start()
    ptys.last().output('Zähle Objekte\r\n')
    expect(actions.follow(other, id, vi.fn())).toBeUndefined()
    const [first, late] = [vi.fn(), vi.fn()]
    const following = actions.follow(repo, id, first)
    expect(following?.output).toEqual({ from: 0, text: 'Zähle Objekte\r\n' })
    ptys.last().output('Empfange\r\n')
    expect(actions.follow(repo, id, late)?.output.text).toBe('Zähle Objekte\r\nEmpfange\r\n')
    following?.dispose()
    ptys.last().output('Fertig\r\n')
    expect([first.mock.calls, late.mock.calls]).toEqual([[['Empfange\r\n']], [['Fertig\r\n']]])
    ptys.last().exit({ code: 0 })
    expect(await done).toEqual({ ok: true })
    expect(actions.follow(repo, id, vi.fn())).toBeUndefined()
  })

  it('eine sehr lange Ausgabe verliert ihren Anfang und sagt es', () => {
    const output = createRunOutput(5)
    output.push('abc')
    output.push('defg')
    expect(output.follow(vi.fn()).output).toEqual({ from: 2, text: 'cdefg' })
  })
})

describe('Git fragt nach einer Eingabe', () => {
  it('ohne Fenster endet der Lauf mit input-needed, der Prozess ist beendet und der Ordner frei', async () => {
    const { ptys, start } = setup()
    const { done } = await start()
    const { env } = ptys.last().request
    expect(env).toMatchObject({ A: '1', GIT_ASKPASS: '', SSH_ASKPASS: '', GCM_INTERACTIVE: 'never' })
    ptys.last().output(PASSWORD)
    expect(await done).toEqual({ ok: false, reason: 'input-needed' })
    expect(ptys.last().kills).toEqual(['terminate'])
    const next = await start()
    ptys.last().exit({ code: 0 })
    expect(await next.done).toEqual({ ok: true })
  })

  it('auch eine unbekannte Abfrage, sobald sie stehen bleibt', async () => {
    const { ptys, start } = setup()
    const { done } = await start()
    ptys.last().output('Weiter mit Enter')
    expect(await done).toEqual({ ok: false, reason: 'input-needed' })
  })

  it('führt ein Fenster den Lauf, wartet er weiter und behält die Umgebung des Nutzers', async () => {
    const { ptys, start } = setup()
    const window = { current: () => true, prompt: vi.fn() }
    const { done } = await start(repo, { window })
    ptys.last().output(PASSWORD)
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(window.prompt).toHaveBeenCalledOnce()
    expect(ptys.last().kills).toEqual([])
    expect(ptys.last().request.env).toEqual({ A: '1' })
    ptys.last().exit({ code: 0 })
    expect(await done).toEqual({ ok: true })
  })
})

describe('Wer einen Lauf beendet', () => {
  it('der Lauf eines Fensters endet mit ihm, der eines anderen Aufrufers nicht', async () => {
    const { actions, ptys, start } = setup()
    const window = windowGitRuns(actions)
    const shown = window.run(other, fetch, { page: 7, requestId: 1, output: vi.fn(), prompt: vi.fn() })
    const { done } = await start()
    const [first, second] = ptys.spawned
    window.cancelPage(7)
    expect(await shown).toEqual({ ok: false, reason: 'cancelled' })
    expect([first?.kills, second?.kills].filter((kills) => kills?.length)).toHaveLength(1)
    window.dispose()
    ptys.spawned.find((pty) => pty.kills.length === 0)?.exit({ code: 0 })
    expect(await done).toEqual({ ok: true })
  })

  it('endet die Umgebung, enden alle Läufe darin samt Prozess, die anderen nicht', async () => {
    const { actions, ptys, start } = setup()
    const here = await start()
    const there = await start(other)
    actions.environmentClosed(repo)
    expect(await here.done).toEqual({ ok: false, reason: 'cancelled' })
    expect(ptys.spawned.map((pty) => pty.kills)).toEqual([['terminate'], []])
    actions.dispose()
    expect(await there.done).toEqual({ ok: false, reason: 'cancelled' })
    expect(await actions.start(repo, fetch).done).toEqual({ ok: false, reason: 'cancelled' })
  })
})
