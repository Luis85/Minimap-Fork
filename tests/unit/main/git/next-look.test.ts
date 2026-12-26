import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { describe, expect, it, vi } from 'vitest'
import { createCheckoutWatch } from '@src/main/git/checkout-watch'
import { createWorktrees } from '@src/main/git/worktree-watch'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { absolutePath } from '@src/shared/brands'
import { fakeAppData } from '../../../fakes/app-data'
import { fakeGitCli } from '../../../fakes/git-cli'
import { CLEAN, folders, HEAD, listing, settle, showIn, VERSION } from './worktree-watch-fakes'
import { fakePage } from '@tests/fakes/connection'

/** Eine Seite, die mitschreibt, was sie bekommt; `looked`: wie oft und von wem „nachgesehen“. */
function pageWith() {
  const send = vi.fn()
  const page = { ...fakePage(1), isClosed: () => false, send } as unknown as Page
  const sent = (channel: string) => send.mock.calls.filter(([name]) => name === channel)
  return { page, sent, looked: () => sent('git.looked').map(([, source]) => source) }
}

const cli = () =>
  fakeGitCli({
    version: VERSION,
    head: HEAD,
    listWorktrees: listing([{ path: '/repo.worktrees/a', branch: 'minimap/a' }]),
    status: CLEAN
  })

describe('Nachgesehen, und nichts war anders (worktree-management/30)', () => {
  it('der Beobachter der Worktrees meldet es nur auf Wunsch, und je Wunsch einmal', async () => {
    const { scopeOf, endScopeOf } = createConnectionScopes(vi.fn())
    const { page, sent, looked } = pageWith()
    const worktrees = createWorktrees({
      cli: cli(),
      files: folders('/repo', '/repo.worktrees/a'),
      platform: 'posix',
      log: { error: vi.fn() },
      worktreeProfile: jsonWorktrees(fakeAppData()),
      rootsChanged: vi.fn()
    })
    // Der Wunsch gilt der Umgebung, die das Fenster zeigt; ein Blick auf eine andere erfüllt ihn nicht.
    worktrees.announceNextLook('/andere', page, scopeOf)
    showIn(worktrees, '/repo', page, scopeOf)
    await vi.waitFor(() => expect(sent('worktrees')).toHaveLength(1))
    const look = async () => {
      worktrees.sessionsChanged('/repo')
      await settle(20)
    }
    await look()
    expect(looked()).toEqual([])
    worktrees.announceNextLook('/repo', page, scopeOf)
    await look()
    await vi.waitFor(() => expect(looked()).toEqual(['worktrees']))
    await look()
    expect(looked()).toEqual(['worktrees'])
    expect(sent('worktrees')).toHaveLength(1)
    endScopeOf(page)
  })

  it('der Beobachter des Checkouts ebenso', async () => {
    const { scopeOf, endScopeOf } = createConnectionScopes(vi.fn())
    const { page, looked } = pageWith()
    const checkouts = createCheckoutWatch({
      cli: cli(),
      files: { kind: async (path) => (/\.git$/.test(path) ? 'directory' : undefined), readText: async () => undefined }
    })
    const repo = absolutePath('/repo')
    const seen = vi.fn()
    const following = checkouts.follow(repo, seen)
    await vi.waitFor(() => expect(seen).toHaveBeenCalledTimes(1))
    const look = async () => {
      checkouts.refreshGitCheckout(repo)
      await settle(20)
    }
    await look()
    expect(looked()).toEqual([])
    checkouts.announceNextLook(repo, page, scopeOf)
    await look()
    await vi.waitFor(() => expect(looked()).toEqual(['checkout']))
    await look()
    expect(looked()).toEqual(['checkout'])
    // Ist das Fenster fort, geht auch sein Wunsch.
    checkouts.announceNextLook(repo, page, scopeOf)
    endScopeOf(page)
    await look()
    expect(looked()).toEqual(['checkout'])
    following.dispose()
  })
})
