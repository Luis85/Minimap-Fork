import { describe, it, expect, vi } from 'vitest'
import { newSession, type ChatWorktreeRequest } from '@src/shared/contract/new-session'
import type { GitWorktrees, PrepareAgain } from '@src/main/ports/git-worktrees'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { chatWorktrees } from '@src/main/remote-control/worktrees'
import { routeNewSession, type NewSessionRouteDependencies } from '@src/main/ipc/routes/new-session'
import { routeHarness } from '@tests/support/route-harness'
import { dependencies, folder, pageId, releaseNewSessionsOf } from '@tests/unit/main/sessions/new-session-fakes'
import { fakePage } from '@tests/fakes/connection'

function setup() {
  const sender = { ...fakePage(pageId()), isClosed: () => false } as Page
  const cli = vi.fn()
  const parts = dependencies(cli)
  const expected = { path: folder + '/tree', branch: 'minimap/session-a' }
  const worktree: ChatWorktreeRequest['worktree'] = { kind: 'new', short: 'a', expected, base: 'main' }
  const input = { requestId: -1, providerId: 'claude', worktree }
  const chatAllowed = vi.fn(() => true)
  const create = vi.fn(async () => ({ ...expected, base: 'main' }))
  const worktrees = {
    ...parts.worktrees,
    create,
    form: async () => ({ bases: ['main'], base: 'main', dirty: false, short: 'a' })
  }
  const deps = {
    ...parts,
    worktrees,
    chatAllowed,
    registry: { environmentOf: () => ({ path: folder }) }
  } as unknown as NewSessionRouteDependencies
  const { call } = routeHarness<Page>((router) => routeNewSession(router, deps))
  return { sender, cli, call, worktrees, create, input, chatAllowed, deps }
}
it('bindet die Vorbereitung an die Richtlinie für den Zielordner und die aktuelle Basis', async () => {
  const { sender, cli, call, worktrees, create, input, chatAllowed } = setup()
  chatAllowed.mockReturnValueOnce(false)
  expect(await call(newSession.provision, input, sender)).toMatchObject({ ok: false })
  expect(chatAllowed).toHaveBeenCalledWith(folder, input.worktree.expected.path, 'claude')
  expect(
    await call(newSession.provision, { ...input, worktree: { ...input.worktree, base: 'gone' } }, sender)
  ).toMatchObject({ ok: false })
  expect(create).not.toHaveBeenCalled()
  expect(await call(newSession.provision, input, sender)).toEqual({ ok: true, path: input.worktree.expected.path })
  expect(worktrees.prepare).toHaveBeenCalledOnce()
  expect(cli).not.toHaveBeenCalled()
  releaseNewSessionsOf(sender)
})
it('prüft vor der Anlage und vor der Vorbereitung die aktuelle Freigabe erneut', async () => {
  const { sender, call, input, worktrees, create, chatAllowed } = setup()
  chatAllowed.mockReturnValueOnce(true).mockReturnValueOnce(false)
  expect(await call(newSession.provision, input, sender)).toMatchObject({ ok: false })
  expect(create).not.toHaveBeenCalled()
  create.mockImplementationOnce(async () => {
    chatAllowed.mockReturnValue(false)
    return { ...input.worktree.expected, base: 'main' }
  })
  expect(await call(newSession.provision, input, sender)).toMatchObject({
    ok: false,
    worktree: input.worktree.expected.path
  })
  expect(worktrees.prepare).not.toHaveBeenCalled()
  releaseNewSessionsOf(sender)
})
it('behält den angelegten Ordner bei einer ausstehenden Freigabe und startet keine CLI', async () => {
  const { sender, cli, call, worktrees, input } = setup()
  vi.mocked(worktrees.prepare).mockResolvedValueOnce({ ok: false, step: 'setup', approval: ['npm ci'] })
  expect(await call(newSession.provision, input, sender)).toMatchObject({
    ok: false,
    setup: ['npm ci'],
    worktree: input.worktree.expected.path
  })
  expect(cli).not.toHaveBeenCalled()
  releaseNewSessionsOf(sender)
})

describe('ohne Dialog, für einen Start vom Handy (remote-control/10)', () => {
  function prepared() {
    const parts = setup()
    const { expected } = parts.input.worktree
    const names = { ...expected, name: 'tree' }
    parts.worktrees.form = async () => ({ bases: ['main'], base: 'main', dirty: false, short: 'a', names })
    const start = { providerId: 'claude', page: parts.sender, current: () => true }
    const needsApproval = vi.fn(async () => false)
    const again = vi.fn<PrepareAgain['run']>(async () => ({ ok: true }))
    const held = vi.fn(async () => false)
    const prepareAgain = { isPreparing: () => false, held, run: again }
    /** Der Stand des Worktrees, wie Git ihn nennt. */
    const tree = { ok: true as const, head: 'a1', ahead: 0, commits: [], files: [], fileCount: 0, uncommitted: [] }
    const details = vi.fn<GitWorktrees['details']>(async () => tree)
    const trees = chatWorktrees(parts.deps, { needsApproval, details, prepareAgain, activity: {} as never })
    return { ...parts, expected, start, needsApproval, again, held, tree, details, trees }
  }

  it('legt den Ordner mit den freien Namen an und bereitet ihn vor', async () => {
    const { trees, start, create, expected, worktrees, sender } = prepared()
    expect(await trees.available(folder)).toBe(true)
    expect(await trees.create(folder, start)).toEqual(expected)
    expect(create).toHaveBeenCalledWith(folder, expect.objectContaining({ base: 'main', expected }), expect.anything())
    expect(worktrees.prepare).toHaveBeenCalledOnce()
    releaseNewSessionsOf(sender)
  })

  it('stimmt Einrichtungsbefehlen nie zu und nennt den Branch, der bleibt', async () => {
    const { trees, start, expected, worktrees, sender } = prepared()
    const prepare = vi.mocked(worktrees.prepare)
    prepare.mockResolvedValueOnce({ ok: false, step: 'setup', approval: ['npm ci'] })
    expect(await trees.create(folder, start)).toEqual({ reason: 'setup', branch: expected.branch })
    expect(prepare.mock.calls.map(([, , , report]) => report.approved)).toEqual([undefined])
    releaseNewSessionsOf(sender)
  })

  it('legt nichts an, wenn die fehlende Zustimmung schon feststeht', async () => {
    const { trees, start, create, needsApproval, worktrees, expected, sender } = prepared()
    needsApproval.mockResolvedValue(true)
    expect(await trees.create(folder, start)).toEqual({ reason: 'setup' })
    expect(create).not.toHaveBeenCalled()
    // Mit offenen Änderungen im Hauptordner kann der neue Worktree andere Befehle nennen.
    const form = await worktrees.form()
    worktrees.form = async () => ({ ...form, dirty: true })
    expect(await trees.create(folder, start)).toEqual(expected)
    releaseNewSessionsOf(sender)
  })

  it('nutzt den Worktree eines Versuchs ohne Zustimmung weiter, statt noch einen anzulegen', async () => {
    const { trees, start, create, again, expected, worktrees, sender } = prepared()
    vi.mocked(worktrees.prepare).mockResolvedValueOnce({ ok: false, step: 'setup', approval: ['npm ci'] })
    await trees.create(folder, start)
    again.mockResolvedValueOnce({ ok: false, reason: 'approval', commands: ['npm ci'] })
    expect(await trees.create(folder, start)).toEqual({ reason: 'setup', branch: expected.branch })
    expect(await trees.create(folder, start)).toEqual(expected)
    expect(create).toHaveBeenCalledOnce()
    const [root, path, , report] = again.mock.calls[0]!
    expect([root, path, report.branch, report.approved]).toEqual([folder, expected.path, expected.branch, undefined])
    // Vergeben: Der nächste Start bekommt wieder einen eigenen.
    await trees.create(folder, start)
    expect(create).toHaveBeenCalledTimes(2)
    releaseNewSessionsOf(sender)
  })

  it.each(['missing', 'unknown', 'held'] as const)(
    'legt neu an, wenn der frühere Worktree nicht taugt: %s',
    async (reason) => {
      const { trees, start, create, again, expected, worktrees, sender } = prepared()
      vi.mocked(worktrees.prepare).mockResolvedValueOnce({ ok: false, step: 'setup', approval: ['npm ci'] })
      await trees.create(folder, start)
      again.mockResolvedValueOnce({ ok: false, reason })
      expect(await trees.create(folder, start)).toEqual(expected)
      expect(create).toHaveBeenCalledTimes(2)
      releaseNewSessionsOf(sender)
    }
  )

  it.each<[string, (parts: ReturnType<typeof prepared>) => unknown]>([
    [
      'Dateien geändert sind',
      ({ details, tree }) => {
        const file = { path: 'a.ts', from: null, change: 'modified', staging: 'unstaged' } as const
        details.mockResolvedValue({ ...tree, uncommitted: [file] })
      }
    ],
    ['ein neuer Commit darin steht', ({ details, tree }) => details.mockResolvedValue({ ...tree, head: 'b2' })],
    ['Git nichts Lesbares sagt', ({ details, tree }) => details.mockResolvedValue({ ...tree, uncommitted: null })],
    ['Git ihn nicht mehr kennt', ({ details }) => details.mockResolvedValue({ ok: false, reason: 'unknown' })],
    ['jemand darin arbeitet', ({ held }) => held.mockResolvedValue(true)]
  ])('fasst den früheren Worktree nicht an, wenn %s, sondern legt neu an', async (_name, change) => {
    const parts = prepared()
    const { trees, start, create, again, expected, worktrees, sender } = parts
    vi.mocked(worktrees.prepare).mockResolvedValueOnce({ ok: false, step: 'setup', approval: ['npm ci'] })
    await trees.create(folder, start)
    // Am Rechner vorbereitet, dann benutzt.
    again.mockResolvedValue({ ok: false, reason: 'prepared' })
    change(parts)
    expect(await trees.create(folder, start)).toEqual(expected)
    expect(create).toHaveBeenCalledTimes(2)
    expect(again).not.toHaveBeenCalled()
    releaseNewSessionsOf(sender)
  })

  it('legt ohne Vertrauen, ohne Recht und ohne Git nichts an', async () => {
    const { trees, start, create, chatAllowed, worktrees } = prepared()
    expect(await trees.create(folder, { ...start, current: () => false })).toEqual({ reason: 'worktree' })
    chatAllowed.mockReturnValue(false)
    expect(await trees.create(folder, start)).toEqual({ reason: 'worktree' })
    worktrees.form = async () => ({ bases: [], dirty: false, short: 'a', unavailable: 'no-git' }) as never
    expect(await trees.available(folder)).toBe(false)
    expect(await trees.create(folder, start)).toEqual({ reason: 'worktree' })
    expect(create).not.toHaveBeenCalled()
  })
})
