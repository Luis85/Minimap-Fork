/**
 * Der Haupt-Teil der festen Kern-Erweiterung Git (architecture/130): Er steht vorn in `mainPlugins`, meldet die
 * Bereiche `git`, `gitActions` und `gitBar` unter den alten Kanälen an und besitzt die Wächter je Umgebung; was
 * Worktrees hält, bekommt er wie die Erweiterung Worktrees aus dem Zusammenbau. `routeAll` verdrahtet Git nicht mehr.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { createTraceStore } from '@src/main/diagnostics/trace-store'
import { gitAssembly } from '@tests/git/real-git'
import { standaloneGitInbox } from '@src/main/ipc/plugins/git-inbox'
import { testGitMain } from './test-git-main'
import { mainPlugins } from '@src/main/ipc/plugins'
import { gitMain } from '@src/main/ipc/plugins/git'
import { SealedGit } from '@src/main/ipc/plugins/git/service'
import { absolutePath } from '@src/shared/brands'
import { git } from '@src/shared/contract/git'
import { gitBar } from '@src/shared/contract/git-bar'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { publishPluginEvent } from '@src/main/ipc/plugins/plugin-events'
import { fakePage } from '@tests/fakes/connection'
import { expectEvent, recordingEvents } from '@tests/fakes/event-sink'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { fakePtyPort } from '@tests/fakes/pty'
import { gateOfGit } from '@tests/support/git-operations'
import { routeHarness } from '@tests/support/route-harness'

function setUp({ gitCli = {}, gitFiles = {}, ...overrides }: Record<string, unknown> = {}, publish: unknown = vi.fn()) {
  const environment = { path: absolutePath('/repo'), name: 'repo' }
  const approvals = { commandsOf: vi.fn(() => ['npm ci']), revoke: vi.fn(() => true) }
  // Was der Haupt-Teil aus seiner Zusammenbau-Datei bekommt (architecture/134).
  const gitInternals = {
    cli: gitCli,
    files: gitFiles,
    worktrees: { onViewsChanged: () => ({ dispose: vi.fn() }), viewsOf: () => [], hasViews: () => false },
    setupApprovals: approvals,
    reviews: {}
  } as never
  const main = gitMain(new SealedGit(gitInternals))
  const parts = {
    pty: {} as never,
    platform: { id: 'linux' } as never,
    registry: { environmentOf: () => environment, environmentPages: () => [], pages: () => [] } as never,
    scopes: createConnectionScopes(() => undefined),
    reviewProfile: {} as never,
    setupAllowed: () => false,
    previewFields: {} as never,
    system: { shell: { openPath: vi.fn() }, dialog: { message: vi.fn() } },
    list: { environmentSessions: vi.fn() } as never,
    terminals: {} as never,
    sessions: { stop: {} as never },
    nativeSessions: { claimWriter: vi.fn() } as never,
    worktreeHolds: { activity: {}, prepareAgain: {}, held: {} } as never,
    agentGate: gateOfGit({ cli: gitCli as never, files: gitFiles as never, approvals }).forWindow,
    ...overrides
  }
  const owned: { dispose(): void }[] = []
  const context = {
    core: parts,
    own: <T extends { dispose(): void }>(resource: T): T => (owned.push(resource), resource),
    publish
  }
  const provided = main.provides!(context as never)
  const route = routeHarness((router) => main.routes(router, context as never, { provided, used: {} as never }))
  const opened = () => main.contributes!.environmentOpened!({ provided, core: parts } as never, environment.path)
  return { approvals, owned, route, opened, provided }
}

describe('Haupt-Teil von Git (architecture/130)', () => {
  it('steht vorn in der Liste der Haupt-Teile, an der Stelle der Daten', () => {
    const sealed = testGitMain()
    expect(mainPlugins(createTraceStore().ports, sealed)[0]).toMatchObject({ plugin: { id: 'git' } })
    // Der Zusammenbau reicht die Adapter nur weiter; lesen kann er sie nicht.
    expect(Object.keys(sealed)).toEqual([])
    expect(JSON.stringify(sealed)).toBe('{}')
  })

  it('gibt die Adapter nicht weiter und liest die Inbox mit und ohne Fenster gleich', async () => {
    const cli = fakeGitCli({ trackedInbox: () => gitOutput('A\0') })
    const assembly = gitAssembly(cli)
    try {
      expect(Object.keys(assembly).sort()).toEqual(['automation', 'dispose', 'git', 'main'])
      const inbox = standaloneGitInbox(cli)
      expect(Object.keys(inbox).sort()).toEqual(['listWorktrees', 'trackedInbox'])
      expect(await inbox.trackedInbox('/repo')).toEqual({ value: 'A\0' })
      expect(await assembly.git.inbox.trackedInbox('/repo')).toEqual(await inbox.trackedInbox('/repo'))
    } finally {
      assembly.dispose()
    }
  })

  it('meldet die Bereiche unter den alten Kanälen an', async () => {
    const { approvals, route } = setUp()
    expect(git.setupApproval.channel).toBe('git.setup-approval')
    expect(await route.call(git.setupApproval, undefined, fakePage(1))).toEqual({ commands: ['npm ci'] })
    expect(approvals.commandsOf).toHaveBeenCalledWith('/repo')
    expect(gitBar.workingState.channel).toBe('git-bar.working-state')
  })

  it('die Wächter von Branch und Checkout und die Quelle von git.* gehören ihr und enden mit ihr', () => {
    const { owned } = setUp()
    // Ereignisse, Beobachtung der Worktrees, Checkout, Branch (architecture/131), Läufe und Vorschläge (git/10), Vorbereitungen
    // (git/11), Ströme (git/12).
    expect(owned).toHaveLength(8)
    for (const one of owned) expect(() => one.dispose()).not.toThrow()
  })

  it('schließt die Umgebung, enden Git-Läufe und Commit-Vorschläge darin (git/10)', async () => {
    const head = 'a'.repeat(40)
    const gitCli = fakeGitCli({
      status: gitOutput(`# branch.oid ${head}\0# branch.head main\0`),
      stagedDiff: gitOutput('+a')
    })
    const gitFiles = {
      kind: async (entry: string) => (entry.replaceAll('\\', '/') === '/repo/.git' ? 'directory' : undefined),
      readText: async () => undefined
    }
    const ptys = fakePtyPort({ onKill: (pty) => pty.exit({ code: 143 }) })
    const gitTerminal = async () => ({ file: 'git', args: [], env: {}, name: 'git' })
    const turn = (_folder: unknown, _prompt: unknown, signal: AbortSignal) =>
      new Promise((resolve) => signal.addEventListener('abort', () => resolve({ ok: false, reason: 'cancelled' })))
    const { opened, provided } = setUp({
      ...{ gitCli, gitFiles, pty: ptys.port, platform: { id: 'linux', gitTerminal } },
      ...{ commitTurns: () => turn, prompts: { filled: () => '' } }
    })
    const open = opened()
    const repo = absolutePath('/repo')
    const fetched = provided.runs.actions.start(repo, { kind: 'fetch' }).done
    const suggested = provided.runs.suggestions.start(repo).done
    await vi.waitFor(() => expect(ptys.spawned).toHaveLength(1))
    open.dispose()
    const cancelled = { ok: false, reason: 'cancelled' }
    expect([await fetched, await suggested]).toEqual([cancelled, cancelled])
    expect(ptys.last().kills).toEqual(['terminate'])
  })

  it('der Zusammenbau verdrahtet keine Git-Route und keinen Wächter mehr', () => {
    const all = readFileSync('src/main/ipc/routes/all.ts', 'utf8')
    const phases = readdirSync('src/main/app/phases').map((name) => 'src/main/app/phases/' + name)
    const compose = ['src/main/app/compose.ts', ...phases].map((file) => readFileSync(file, 'utf8')).join('\n')
    for (const name of ['routeGit(', 'routeGitBarAreas', 'gitWriterAuthorization']) expect(all).not.toContain(name)
    for (const name of ['createCheckoutWatch', 'createBranchWatch']) expect(compose).not.toContain(name)
  })
})

describe('git.* aus dem Haupt-Teil (architecture/131)', () => {
  it(
    'der Wächter des Checkouts einer offenen Umgebung meldet über den Bereich der Erweiterung',
    { timeout: 20_000 },
    async () => {
      const events = recordingEvents()
      let head = 'a'.repeat(40)
      const gitCli = fakeGitCli({
        version: gitOutput('git version 2.48.1\n'),
        status: () => gitOutput(`# branch.oid ${head}\0# branch.head main\0`)
      })
      const gitFiles = {
        kind: async (entry: string) => (entry.replaceAll('\\', '/') === '/repo/.git' ? 'directory' : undefined),
        readText: async () => undefined
      }
      const { opened } = setUp({ gitCli, gitFiles }, (name: string, payload: unknown) =>
        publishPluginEvent(events, 'git', name, payload)
      )
      const open = opened()
      await vi.waitFor(() => expect(gitCli.statusCalls.length).toBeGreaterThan(0))
      head = 'b'.repeat(40)
      await vi.waitFor(() => expectEvent(events, 'git.head-moved', { from: 'a'.repeat(40), to: 'b'.repeat(40) }), {
        timeout: 15_000
      })
      expect(events.names()).toEqual(['git.head-moved'])
      open.dispose()
    }
  )

  it('schließt die Umgebung, enden ihre Ströme und die Wächter (git/12)', async () => {
    vi.useFakeTimers()
    try {
      const gitCli = fakeGitCli({
        version: gitOutput('git version 2.48.1\n'),
        status: gitOutput(`# branch.oid ${'a'.repeat(40)}\0# branch.head main\0`)
      })
      const gitFiles = {
        kind: async (entry: string) => (entry.replaceAll('\\', '/') === '/repo/.git' ? 'directory' : undefined),
        readText: async () => undefined
      }
      const { opened, provided } = setUp({ gitCli, gitFiles })
      const open = opened()
      const repo = absolutePath('/repo')
      const streams = [
        await provided.streams.branch(repo, { kind: 'owner' }),
        await provided.streams.checkout(repo, { kind: 'external' })
      ]
      const ended = vi.fn()
      for (const stream of streams) {
        if ('reason' in stream) throw new Error(stream.reason)
        stream.onEnd(ended)
        stream.subscribe(() => undefined)
      }
      await vi.advanceTimersByTimeAsync(10_000)
      expect(vi.getTimerCount()).toBe(2)
      open.dispose()
      await vi.advanceTimersByTimeAsync(10_000)
      expect(ended).toHaveBeenCalledTimes(2)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})
