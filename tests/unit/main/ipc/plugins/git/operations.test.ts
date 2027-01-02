/**
 * Die Operationen `git.*` am echten Haupt-Teil der Erweiterung (git/08): mit ihrem Schalter genannt und rufbar oder
 * `extension-off`, und Installation samt Repository als Strom mit Momentaufnahme und Änderungen.
 */
import { describe, expect, it, vi } from 'vitest'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { gitMain } from '@src/main/ipc/plugins/git'
import { SealedGit } from '@src/main/ipc/plugins/git/service'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection } from '@src/main/ports/connection'
import { createSettings } from '@src/main/settings'
import type { GitInstallation } from '@src/shared/git/git-requirement'
import { gitOperations as reading } from '@src/shared/plugins/git/operations'
import { gitShowOperations } from '@src/shared/plugins/git/show-operations'
import { gitWorktreeOperations } from '@src/shared/plugins/git/worktree-operations'
import { fakeAppData } from '@tests/fakes/app-data'
import { gitOfWorlds } from '@tests/fakes/git-world'
import { echo, owner, ownAgent, U } from '@tests/support/agent-api-example'
import { gateOfGit, READY } from '@tests/support/git-operations'
import { routeHarness } from '@tests/support/route-harness'

const gitOperations = [...reading, ...gitWorktreeOperations, ...gitShowOperations] as const
const IDS = gitOperations.map(({ id }) => id)
const files = {
  kind: async (path: string) => (path === `${U}/.git` ? ('directory' as const) : undefined),
  readText: async () => undefined
}
const cli = gitOfWorlds((repo) => (repo === U ? { path: 'a.ts', text: 'main' } : undefined))

/** Der Haupt-Teil mit einem Schalter; ausgeliefert ist er fest (`switch: 'fixed'`). */
function app({ fixed = false } = {}) {
  const worktrees = {
    ...{ onViewsChanged: () => ({ dispose: () => {} }), viewsOf: () => [], hasViews: () => false },
    ...{ follow: () => ({ dispose: () => {} }), looked: async () => {} }
  }
  const main = gitMain(new SealedGit({ cli, files, worktrees, setupApprovals: {}, reviews: {} } as never))
  const { switch: _fixed, ...switchable } = main.plugin
  const part = fixed ? main : { ...main, plugin: switchable as typeof main.plugin }
  const log = { info: vi.fn(), error: vi.fn() }
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  settings.set('pluginSwitches', {})
  const contributed = createContributedOperations(gitOperations)
  const core = {
    platform: { id: 'linux' },
    registry: { environmentOf: () => ({ path: U }), environmentPages: () => [], pages: () => [] },
    scopes: { scopeOf: createConnectionScopes(() => {}).scopeOf },
    previewFields: { field: () => ({ reason: 'no-window' }) },
    list: { environmentSessions: async () => [] },
    ...{
      nativeSessions: {},
      system: { shell: {}, dialog: {} },
      prompts: {},
      unattendedAccount: {},
      worktreeHolds: {},
      reviewProfile: {}
    }
  }
  routeHarness<WindowConnection>((router) => {
    switchMainPlugins([part], router, core as never, log, { settings, operations: contributed })
  })
  const gate = createAgentApiGate({
    operations: [echo] as const,
    handlers: { 'demo.echo': { scope: vi.fn(), run: vi.fn() } },
    access: { check: () => ({ ok: true, level: 'see' }), peek: () => ({ ok: true, level: 'see' }) },
    contributed
  })
  return {
    ids: () => gate.available(ownAgent).map(({ id }) => id),
    ask: () => gate.answer({ operation: 'git.branches', caller: ownAgent, input: {} }),
    asWindow: () => gate.forWindow.answer({ operation: 'git.branches', caller: owner, input: {} }),
    turn: (state: 'on' | 'off') => settings.set('pluginSwitches', { git: state })
  }
}

describe('beigetragen von der Kern-Erweiterung git', () => {
  it('an: alle siebenundzwanzig sind genannt, und ein Aufruf startet die Erweiterung', async () => {
    const { ids, ask } = app()
    expect(ids()).toEqual(['demo.echo', ...IDS])
    expect(IDS).toHaveLength(27)
    expect(await ask()).toMatchObject({ ok: true, value: { local: [{ name: 'main' }, { name: 'neben' }] } })
  })

  it('abgeschaltet: keine ist genannt, jeder Aufruf antwortet extension-off, auch dem Fenster', async () => {
    const { ids, ask, asWindow, turn } = app()
    turn('off')
    expect(ids()).toEqual(['demo.echo'])
    expect(await ask()).toEqual({ reason: 'extension-off' })
    expect(await asWindow()).toEqual({ reason: 'extension-off' })
    turn('on')
    expect(await ask()).toMatchObject({ ok: true })
  })

  it('ausgeliefert ist sie fest: Ein gespeichertes „aus“ nimmt keine Operation weg', () => {
    const { ids, turn } = app({ fixed: true })
    turn('off')
    expect(ids()).toEqual(['demo.echo', ...IDS])
  })
})

describe('git.watch-requirement', () => {
  function watched(first: GitInstallation) {
    let installation = first
    const listeners = new Set<() => void>()
    const check = vi.fn(async (_refresh: boolean) => installation)
    const gate = gateOfGit({
      ...{ cli, files, installation: check },
      onInstallation(listener) {
        listeners.add(listener)
        return { dispose: () => void listeners.delete(listener) }
      }
    })
    return {
      ...{ gate, check, listeners },
      change(next: GitInstallation) {
        installation = next
        for (const listener of listeners) listener()
      }
    }
  }

  it('erst der Stand, nach einem Wechsel der Installation die Änderung; danach hört niemand mehr zu', async () => {
    const { gate, check, listeners, change } = watched({ ...READY, state: 'missing', file: null, version: null })
    const over = new AbortController()
    const call = { operation: 'git.watch-requirement', caller: ownAgent, input: {}, signal: over.signal }
    const stream = await gate.subscribe(call)
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    expect((await elements.next()).value).toMatchObject({
      snapshot: { installation: { state: 'missing' }, repository: 'unchecked' }
    })
    change(READY)
    expect((await elements.next()).value).toMatchObject({ change: { installation: READY, repository: 'ready' } })
    expect(check).not.toHaveBeenCalledWith(true)
    over.abort()
    expect((await elements.next()).value).toEqual({ ended: true })
    expect(listeners.size).toBe(0)
  })

  it('refresh prüft die Installation neu, aber nur einmal', async () => {
    const { gate, check, change } = watched(READY)
    const over = new AbortController()
    const call = { operation: 'git.watch-requirement', caller: ownAgent, input: { refresh: true }, signal: over.signal }
    const stream = await gate.subscribe(call)
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    await elements.next()
    expect(check.mock.calls).toEqual([[true]])
    change({ ...READY, version: '2.46.0' })
    await elements.next()
    expect(check.mock.calls).toEqual([[true], [false]])
    over.abort()
  })

  it('die Startseite fragt ohne Umgebung nur nach der Installation', async () => {
    const { gate } = watched(READY)
    const over = new AbortController()
    const call = {
      operation: 'git.watch-requirement',
      caller: { kind: 'owner' } as const,
      input: {},
      signal: over.signal
    }
    const stream = await gate.forWindow.subscribe(call)
    if ('reason' in stream) throw new Error(stream.reason)
    expect((await stream[Symbol.asyncIterator]().next()).value).toMatchObject({
      snapshot: { installation: READY, repository: 'unchecked' }
    })
    over.abort()
  })
})
