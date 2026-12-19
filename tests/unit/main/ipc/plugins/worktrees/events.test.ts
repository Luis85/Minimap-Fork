/**
 * `worktrees.added` und `worktrees.removed` (architecture/127): aus der Liste, die die Wächter des Kerns je Umgebung
 * melden (`createWorktreeViews`, wie in `worktree-watch.ts`), über den Schalter der Liste und den Ersatz des Sinks.
 */
import { describe, expect, it, vi } from 'vitest'
import { createWorktreeViews } from '@src/main/git/worktree-views'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { defineMainPlugin } from '@src/main/ipc/plugins/define'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import { worktreesMain } from '@src/main/ipc/plugins/worktrees'
import { createSettings } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import { gitPlugin } from '@src/shared/plugins/git'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { fakeAppData } from '@tests/fakes/app-data'
import { expectEvent, expectNoEvent, recordingEvents } from '@tests/fakes/event-sink'
import { routeHarness } from '@tests/support/route-harness'

/** Git als Stand-in ohne Routen: Die Worktrees nutzen sie (`uses`), ohne sie stünden sie als „braucht Git“. */
const gitStandIn = defineMainPlugin(gitPlugin, {
  routes: () => ({ git: { dispose() {} }, gitActions: { dispose() {} }, gitBar: { dispose() {} } })
})

const repo = '/repo'
const view = (path: string, branch: string | null = `minimap/${path.split('/').pop()}`): ViewWithChanges => ({
  path,
  branch,
  base: 'main',
  owner: { kind: 'none' },
  state: null,
  since: 0
})

function setUp() {
  const lists = createWorktreeViews<string>()
  const log = { error: vi.fn(), info: vi.fn() }
  const parts = {
    worktrees: lists as never,
    registry: { environmentOf: () => ({ path: absolutePath(repo), name: 'repo' }) },
    system: { shell: { openPath: vi.fn() } },
    worktreeHolds: { held: {} as never }
  }
  const events = recordingEvents()
  const settings = createSettings({ appData: fakeAppData(), broadcast: vi.fn(), log })
  const contributions = createPluginContributions(log)
  routeHarness((router) =>
    switchMainPlugins([gitStandIn, worktreesMain], router, parts as never, log, { settings, events, contributions })
  )
  /** Ein Fenster der Umgebung meldet seine Liste. */
  const show = (...views: ViewWithChanges[]) => lists.setViews('fenster', repo, views)
  return { lists, events, settings, contributions, show }
}

describe('Ereignisse der Worktrees (architecture/127)', () => {
  it('die erste Liste ist der Stand; danach je neuem Ordner added, je fehlendem removed', () => {
    const { events, show } = setUp()
    show(view('/w/a'))
    expect(events.events).toEqual([])
    show(view('/w/a'), view('/w/b'))
    expectEvent(events, 'worktrees.added', { environment: repo, worktree: '/w/b', branch: 'minimap/b' })
    show(view('/w/b'))
    expectEvent(events, 'worktrees.removed', { environment: repo, worktree: '/w/a', branch: 'minimap/a' })
    expect(events.names()).toEqual(['worktrees.added', 'worktrees.removed'])
  })

  it('ein anderer Branch oder Zustand im selben Ordner ist kein Ereignis; ohne Branch steht ein leerer', () => {
    const { events, show } = setUp()
    show(view('/w/a'))
    show(view('/w/a', 'anders'))
    show({ ...view('/w/a', 'anders'), state: { kind: 'missing' } } as ViewWithChanges)
    expect(events.events).toEqual([])
    show(view('/w/a', 'anders'), view('/w/c', null))
    expectEvent(events, 'worktrees.added', { worktree: '/w/c', branch: '' })
  })

  it('schließt das letzte Fenster, vergisst sie den Stand: kein removed, das nächste Fenster setzt neu an', () => {
    const { lists, events, show } = setUp()
    show(view('/w/a'), view('/w/b'))
    lists.setViews('fenster', repo, undefined)
    expectNoEvent(events, 'worktrees.removed')
    show(view('/w/a'))
    expect(events.events).toEqual([])
  })

  it('abgeschaltet meldet sie nichts; eingeschaltet ohne Nachmeldung, die nächste Änderung genau einmal', () => {
    const { events, settings, contributions, show } = setUp()
    contributions.environmentOpened(absolutePath(repo))
    show(view('/w/a'))
    settings.set('disabledPlugins', ['worktrees'])
    show(view('/w/a'), view('/w/b'))
    expect(events.events).toEqual([])

    settings.set('disabledPlugins', [])
    expect(events.events).toEqual([])
    show(view('/w/a'), view('/w/b'), view('/w/c'))
    expect(events.names()).toEqual(['worktrees.added'])
    expectEvent(events, 'worktrees.added', { worktree: '/w/c' })
  })
})
