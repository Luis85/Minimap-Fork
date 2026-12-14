import { expect, it, vi } from 'vitest'
import { newSession } from '@src/shared/contract/new-session'
import type { Page } from '@src/main/ports/page'
import { routeNewSession, type NewSessionRouteDependencies } from '@src/main/ipc/routes/new-session'
import { routeHarness } from '@tests/support/route-harness'

it('fragt für den Dialog die Worktrees der Umgebung des Fensters, mit dem Ticket (worktree-management/04)', async () => {
  const form = vi.fn(async () => ({
    base: 'main',
    bases: ['main'],
    dirty: true,
    short: '7f3a',
    names: { name: 'board-12', branch: 'minimap/board/12-karte', path: '/repo.worktrees/board-12' }
  }))
  const dependencies = {
    registry: { environmentOf: () => ({ path: '/repo' }) },
    worktrees: { form, expectsSetup: async () => false, rootsOf: () => [], create: vi.fn() }
  } as unknown as NewSessionRouteDependencies
  const route = routeHarness<Page>((router) => routeNewSession(router, dependencies))
  const answer = await route.call(newSession.worktreeForm, { ticket: '.scratch/board/issues/12-karte.md' }, {
    id: 1
  } as Page)
  expect(form).toHaveBeenCalledWith('/repo', { ticket: '.scratch/board/issues/12-karte.md', feature: undefined })
  expect(answer).toMatchObject({ dirty: true, names: { name: 'board-12' } })
})

it('sagt dem Dialog, ob es Befehle der Vorbereitung gibt (worktree-management/06)', async () => {
  const form = vi.fn(async () => ({ base: 'main', bases: ['main'], dirty: false, short: '7f3a' }))
  const expectsSetup = vi.fn(async () => true)
  const dependencies = {
    registry: { environmentOf: () => ({ path: '/repo' }) },
    worktrees: { form, expectsSetup, rootsOf: () => [], create: vi.fn() }
  } as unknown as NewSessionRouteDependencies
  const route = routeHarness<Page>((router) => routeNewSession(router, dependencies))
  expect(await route.call(newSession.worktreeForm, {}, { id: 1 } as Page)).toMatchObject({ prepares: true })
  expect(expectsSetup).toHaveBeenCalledWith('/repo')
  expectsSetup.mockResolvedValueOnce(false)
  expect(await route.call(newSession.worktreeForm, {}, { id: 1 } as Page)).not.toHaveProperty('prepares')
})

it.each(['belegt', 'Umgebung gewechselt', 'Erlaubnis widerrufen'])(
  'prüft die manuelle Belegung vor dem Terminalstart und gibt sie genau einmal frei (%s)',
  async (fall) => {
    let path = '/repo'
    let allowed = true
    const dispose = vi.fn()
    const done = vi.fn()
    const claimWriter = vi.fn(async () => {
      if (fall === 'belegt') return { reason: 'busy' }
      if (fall === 'Umgebung gewechselt') path = '/anderes'
      if (fall === 'Erlaubnis widerrufen') allowed = false
      return { value: { dispose } }
    })
    const dependencies = {
      registry: { environmentOf: () => ({ path }) },
      checkout: { nativeSessions: { claimWriter }, system: { dialog: { message: vi.fn() } } },
      platform: { id: 'linux' },
      files: { kind: async () => 'folder' },
      terminalAllowed: () => allowed,
      terminals: { beginStart: () => done }
    } as unknown as NewSessionRouteDependencies
    const route = routeHarness<Page>((router) => routeNewSession(router, dependencies))
    const page = { id: 1, isDestroyed: () => false } as Page
    const result = await route.call(
      newSession.start,
      {
        requestId: 1,
        request: { folder: '', name: '', prompt: '', remember: false }
      },
      page
    )
    expect(claimWriter).toHaveBeenCalledWith('/repo', '/repo', expect.objectContaining({ kind: 'terminal' }))
    expect(result).toMatchObject({ ok: false, failure: { kind: allowed ? 'busy' : 'invalid-input' } })
    expect(done).toHaveBeenCalledWith()
    expect(dispose).toHaveBeenCalledTimes(fall === 'belegt' ? 0 : 1)
  }
)
