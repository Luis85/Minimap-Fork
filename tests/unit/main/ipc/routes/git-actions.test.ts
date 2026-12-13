import { describe, expect, it, vi } from 'vitest'
import { routeGitActions, type GitActionsRouteParts } from '@src/main/ipc/routes/git-actions'
import type { GitFiles } from '@src/main/ports/git-files'
import type { OpenEnvironment } from '@src/main/ports/window-registry'
import type { Page } from '@src/main/ports/page'
import { absolutePath } from '@src/shared/brands'
import { gitActions } from '@src/shared/contract/git-actions'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { fakePage } from '@tests/fakes/page'
import { fakePtyPort } from '@tests/fakes/pty'
import { sid } from '@tests/fakes/session-id'
import { routeHarness } from '@tests/support/route-harness'

const environment = { path: absolutePath('/repo'), name: 'repo' } as OpenEnvironment
const files: GitFiles = {
  kind: async (at) => (at === '/repo/.git' ? 'directory' : undefined),
  readText: async () => undefined
}
const status = gitOutput(['# branch.oid abc', '# branch.head main', '# branch.ab +0 -0', ''].join('\0'))

function setup(overrides: Partial<GitActionsRouteParts> = {}) {
  const page = fakePage(3)
  const other = fakePage(4)
  const elsewhere = fakePage(5)
  const ptys = fakePtyPort()
  const checkouts = { refreshGitCheckout: vi.fn() }
  const parts: GitActionsRouteParts = {
    gitCli: fakeGitCli({ status, commit: gitOutput('') }),
    gitFiles: files,
    pty: ptys.port,
    platform: { gitTerminal: async () => ({ file: '/usr/bin/git', args: [], env: {}, name: 'git' }) },
    pathPlatform: 'posix',
    registry: {
      environmentOf: (sender) => (sender.id === 3 || sender.id === 4 ? environment : null),
      environmentPages: () => [
        { environment, page },
        { environment, page: other },
        { environment: { ...environment, path: absolutePath('/anders') }, page: elsewhere }
      ]
    },
    scopeOf: vi.fn(),
    checkouts,
    sessions: { environmentSessions: async () => [] },
    ...overrides
  }
  const route = routeHarness<Page>((router) => routeGitActions(router, parts))
  return { route, page, ptys, checkouts, other, elsewhere }
}

describe('Route git-actions (git-integration/04)', () => {
  it('führt die Aktion im Hauptordner des Fensters aus und liest danach jedes Fenster des Ordners neu', async () => {
    const { route, page, other, checkouts } = setup()
    expect(await route.call(gitActions.run, { requestId: 1, action: { kind: 'commit', message: 'm' } }, page)).toEqual({
      ok: true
    })
    expect(checkouts.refreshGitCheckout.mock.calls.map(([target]) => target)).toEqual([page, other])
  })

  it('ohne Umgebung: missing', async () => {
    const { route, elsewhere } = setup()
    expect(await route.call(gitActions.run, { requestId: 1, action: { kind: 'fetch' } }, elsewhere)).toEqual({
      ok: false,
      reason: 'missing'
    })
  })

  it('Ausgabe und Abfrage gehen mit der requestId an das Fenster; Eingabe und Abbrechen an seinen Lauf', async () => {
    const { route, page, ptys } = setup()
    const fetched = route.call(gitActions.run, { requestId: 9, action: { kind: 'fetch' } }, page)
    await new Promise((resolve) => setTimeout(resolve, 0))
    ptys.last().output("Username for 'https://x': ")
    expect(page.send).toHaveBeenCalledWith('git-actions.output', { requestId: 9, data: "Username for 'https://x': " })
    expect(page.send).toHaveBeenCalledWith('git-actions.prompt', { requestId: 9 })
    route.send(gitActions.input, { requestId: 9, data: 'me\r' }, page)
    route.send(gitActions.resize, { requestId: 9, cols: 80, rows: 10 }, page)
    expect(ptys.last().written).toEqual(['me\r'])
    expect(ptys.last().resized).toEqual([[80, 10]])
    await route.call(gitActions.cancel, { requestId: 9 }, page)
    ptys.last().exit({ code: 130 })
    expect(await fetched).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('nennt die Sessions, die im Hauptordner laufen (I4)', async () => {
    const id = sid('s1')
    const { route, page } = setup({
      sessions: {
        environmentSessions: async () => [
          { id, cwd: '/repo', lastActivity: 0, archived: false, location: 'app', status: 'running', title: 'Board' },
          {
            id: sid('s2'),
            cwd: '/repo/wt',
            worktree: '/repo/wt',
            lastActivity: 0,
            archived: false,
            location: 'app',
            status: 'running'
          }
        ]
      }
    })
    expect(await route.call(gitActions.sessionsInFolder, undefined, page)).toEqual([
      { id, title: 'Board', status: 'running' }
    ])
  })

  it('schlägt eine Commit-Nachricht über claude -p vor und bricht über cancelSuggest ab (git-integration/07)', async () => {
    let seenSignal: AbortSignal | undefined
    const { route, page, elsewhere } = setup({
      gitCli: fakeGitCli({ stagedDiff: gitOutput('diff --git a/a.ts b/a.ts\n+const x = 1\n') }),
      platform: {
        gitTerminal: async () => undefined,
        printClaude: async (_args, options, stdout) => {
          seenSignal = options.signal
          stdout('Git-Leiste: Nachricht vorgeschlagen\n')
          return { exitCode: 0, stderr: '' }
        }
      }
    })

    expect(await route.call(gitActions.suggestCommit, { requestId: 1 }, elsewhere)).toEqual({
      ok: false,
      reason: 'no-repo'
    })
    expect(await route.call(gitActions.suggestCommit, { requestId: 2 }, page)).toEqual({
      ok: true,
      message: 'Git-Leiste: Nachricht vorgeschlagen'
    })
    expect(seenSignal?.aborted).toBe(false)

    const { route: cancelRoute, page: cancelPage } = setup({
      gitCli: fakeGitCli({ stagedDiff: gitOutput('diff --git a/a.ts b/a.ts\n+const x = 1\n') }),
      platform: {
        gitTerminal: async () => undefined,
        printClaude: (_args, options) =>
          new Promise((resolve) => {
            options.signal.addEventListener('abort', () => resolve({ reason: 'canceled' }), { once: true })
          })
      }
    })
    const pending = cancelRoute.call(gitActions.suggestCommit, { requestId: 5 }, cancelPage)
    await new Promise((resolve) => setTimeout(resolve, 0))
    await cancelRoute.call(gitActions.cancelSuggest, { requestId: 5 }, cancelPage)
    expect(await pending).toEqual({ ok: false, reason: 'cancelled' })
  })
})
