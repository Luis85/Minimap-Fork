import { noCredentials } from '@tests/fakes/no-credentials'
import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { ticket } from '@tests/unit/builders'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memoryAppData } from '@tests/fakes/app-data'
import { createSerially } from '@src/shared/util/serially'
import { accountOf, cliVersionOf, wireReviews } from '@src/main/app/wire-reviews'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { expectEvent, recordingEvents } from '@tests/fakes/event-sink'

// Die Verdrahtung der automatischen Review (verified-delivery/09): Material, Meldungen, CLI-Version, Aufräumen.

const root = absolutePath('/demo')
type Captured = {
  material: (...args: never[]) => Promise<unknown>
  notify: (...args: never[]) => void
  ticket: (...args: never[]) => Promise<unknown>
}
const parts = vi.hoisted(() => ({ captured: undefined as undefined | Captured }))
vi.mock('@src/main/independent-review/automatic-review', () => ({
  createAutomaticReview: (input: Captured) => {
    parts.captured = input
    return { read: vi.fn(), set: vi.fn(), observe: vi.fn(), recheck: vi.fn(), dispose: vi.fn() }
  }
}))

function setup(files: object = {}, shown: readonly string[] = [root, '/andere']) {
  const page = { isClosed: () => false, send: vi.fn() }
  const other = { isClosed: () => false, send: vi.fn() }
  const assignments = { read: vi.fn(() => null as unknown) }
  const released = { board: vi.fn(), trees: vi.fn() }
  const events = recordingEvents()
  const worktrees = {
    ticketWorktree: vi.fn(async () => '/tree'),
    reviewRead: vi.fn(async () => ({ details: { ok: false }, diff: vi.fn() })),
    onViewsChanged: () => ({ dispose: released.trees })
  }
  let heard: (environment: string, snapshot: object) => void = () => undefined
  const read = vi.fn(async () => ({ tickets: [ticket({ path: 'a.md' })] }))
  const service = wireReviews({
    board: {
      read,
      state: { assignments, serially: createSerially() },
      watch: { onSnapshot: (listener: typeof heard) => ((heard = listener), { dispose: released.board }) }
    },
    appData: memoryAppData().appData,
    files,
    boardConfig: workflowStores().boardConfig,
    registry: {
      environmentPages: () =>
        [
          { page, environment: { path: root } },
          { page: other, environment: { path: '/andere' } }
        ].filter(({ environment }) => shown.includes(environment.path))
    },
    // Der Port `Git` (architecture/134): Worktrees und die eigene Lesung des Worktrees.
    git: { worktrees, review: { read: worktrees.reviewRead } },
    nativeSessions: { review: vi.fn() },
    events,
    log: { error: vi.fn() }
  } as never)
  const tell = async (snapshot: object) => {
    heard(root, snapshot)
    await new Promise((done) => setTimeout(done, 20))
  }
  return { tell, read, service, page, other, assignments, worktrees, released, events, own: parts.captured! }
}

it('liest das Ticket nur dann selbst vom Board, wenn kein Fenster die Umgebung zeigt (workflow-board/79)', async () => {
  const { own, read } = setup(memoryFiles({}))
  expect(await own.ticket(root as never, 'a.md' as never)).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  expect(await own.ticket('/ohne-fenster' as never, 'a.md' as never)).toMatchObject({ path: 'a.md' })
  expect(await own.ticket('/ohne-fenster' as never, 'fehlt.md' as never)).toBeUndefined()
})

it('liest Material nur mit vereinbartem Auftrag und aus dem Worktree des Tickets', async () => {
  const { own, assignments, worktrees } = setup()
  const item = ticket({ worktree: undefined })
  expect(await own.material(root as never, item as never)).toBeUndefined()
  expect(worktrees.ticketWorktree).not.toHaveBeenCalled()
  assignments.read.mockReturnValue({ criteria: ['Kriterium'], sources: [] })
  await own.material(root as never, item as never)
  expect(worktrees.ticketWorktree).toHaveBeenCalledWith(root, item.path)
  expect(worktrees.reviewRead).toHaveBeenCalledWith(root, '/tree')
})

it('fragt nach dem Datenordner am Hauptordner des Repositorys, auch aus einem Unterordner (agenten-zugriff/65, M2-75)', async () => {
  const closedInRepository = vi.fn(async (_main: string, path: string) => path === 'daten/geheim.ts')
  const { own, assignments, worktrees } = setup({ dataFolder: { ...noCredentials, closedInRepository } })
  assignments.read.mockReturnValue({ criteria: ['Kriterium'], sources: [] })
  const file = { added: 1, deleted: 0, change: 'modified', from: null }
  const files = ['daten/geheim.ts', 'unter/a.ts'].map((path) => ({ ...file, path }))
  const details = { ok: true, head: 'a'.repeat(40), files, fileCount: 2, uncommitted: [] }
  const diff = vi.fn(async () => ({ hunks: [], binary: false }))
  worktrees.reviewRead.mockResolvedValue({ details, diff, mainFolder: '/projekt' } as never)
  const item = ticket({ worktree: '/tree' })
  const read = (await own.material('/projekt/unter' as never, item as never)) as { brief: string }
  expect(read.brief).toContain('unter/a.ts')
  expect(read.brief).not.toContain('geheim')
  expect(closedInRepository.mock.calls.map(([main]) => main)).toEqual(['/projekt', '/projekt'])
  // Ohne den Hauptordner lässt sich nichts zuordnen: kein Material.
  worktrees.reviewRead.mockResolvedValue({ details, diff } as never)
  expect(await own.material('/projekt/unter' as never, item as never)).toBeUndefined()
})

it('fragt zu den verknüpften Dateien des Auftrags die Liste der Zugangsdaten von jetzt (agenten-zugriff/73)', async () => {
  const credentials = vi.fn(async (path: string) => path.endsWith('verweis'))
  const credentialNames = () => (path: string) => path === 'secrets.yaml'
  const { own, assignments, worktrees } = setup({ dataFolder: { ...noCredentials, credentials, credentialNames, closedInRepository: async () => false } }) // prettier-ignore
  const sources = ['secrets.yaml', 'verweis'].map((path) => ({ path, hash: 'h', text: 'GEHEIM' }))
  assignments.read.mockReturnValue({ criteria: ['Kriterium'], sources })
  const files = [{ added: 1, deleted: 0, change: 'modified', from: null, path: 'a.ts' }]
  const details = { ok: true, head: 'a'.repeat(40), files, fileCount: 1, uncommitted: [] }
  const diff = vi.fn(async () => ({ hunks: [], binary: false }))
  worktrees.reviewRead.mockResolvedValue({ details, diff, mainFolder: root } as never)
  const read = (await own.material(root as never, ticket({ worktree: '/tree' }) as never)) as { brief: string }
  expect(read).toMatchObject({ binary: ['secrets.yaml', 'verweis'] })
  expect(read.brief).not.toContain('GEHEIM')
})

it('meldet einen neuen Stand als Ereignis des Katalogs mit Umgebung, ohne Kanal daneben (architecture/135)', () => {
  const { own, page, other, events } = setup()
  own.notify(root as never, 'a.md' as never)
  own.notify(root as never, '' as never)
  expect(events.events.map(({ name, payload }) => ({ name, payload }))).toEqual([
    { name: 'ticket.review-changed', payload: { environment: root, ticket: 'a.md' } },
    { name: 'ticket.review-changed', payload: { environment: root } }
  ])
  expectEvent(events, 'ticket.review-changed', { environment: root })
  expect(page.send).not.toHaveBeenCalled()
  expect(other.send).not.toHaveBeenCalled()
})

it('beobachtet einen neuen Stand des Boards nur, solange ein Fenster die Umgebung zeigt: Eine Review startet einen Agenten (E312)', async () => {
  const snapshot = { root: '.scratch', features: [], tickets: [], unreadable: [] }
  const shown = setup(memoryFiles({}))
  await shown.tell(snapshot)
  expect(shown.service.observe).toHaveBeenCalledWith(root, [], expect.objectContaining({ root: '.scratch' }))
  const windowless = setup(memoryFiles({}), ['/andere'])
  await windowless.tell(snapshot)
  expect(windowless.service.observe).not.toHaveBeenCalled()
})

it('gibt beim Aufräumen beide Beobachter frei', () => {
  const { service, released } = setup()
  service.dispose()
  expect(released.board).toHaveBeenCalledOnce()
  expect(released.trees).toHaveBeenCalledOnce()
})

it('fragt die CLI-Version nur mit Freigabe zum Nachsehen ab', async () => {
  const inspectRuntime = vi.fn(async () => ({ version: '2.1.346', protocol: 'approval', reason: null }))
  const sessions = { canProbe: vi.fn(() => false), providerFor: () => ({ inspectRuntime }) }
  const version = cliVersionOf(sessions as never)
  expect(await version(root)).toBeUndefined()
  expect(inspectRuntime).not.toHaveBeenCalled()
  sessions.canProbe.mockReturnValue(true)
  expect(await version(root)).toBe('2.1.346')
  // Auch wenn das erste Konto im Projekt aus ist (mehrere-konten/18).
  expect(sessions.canProbe).toHaveBeenLastCalledWith(root, 'claude', { existing: true })
  inspectRuntime.mockResolvedValueOnce({ version: null, protocol: 'blocked', reason: 'not-installed' } as never)
  expect(await version(root)).toBeUndefined()
})

it('nennt das Konto der Review nur mit Freigabe und fragt höchstens alle 30 Sekunden (77.3)', async () => {
  let time = 0
  const connection = vi.fn(async () => ({ state: 'ready', subscription: true, accountId: 'konto-1' }))
  const sessions = { canProbe: vi.fn(() => false), providerFor: () => ({ connection }) }
  const account = accountOf(
    sessions as never,
    () => 'claude',
    () => time
  )
  expect(await account(root)).toBeUndefined()
  expect(connection).not.toHaveBeenCalled()
  sessions.canProbe.mockReturnValue(true)
  expect(await account(root)).toBe('konto-1')
  connection.mockResolvedValue({ state: 'sign-in-required', subscription: false, reason: 'signed-out' } as never)
  expect(await account(root)).toBe('konto-1')
  time += 30_001
  expect(await account(root)).toBeUndefined()
  expect(connection).toHaveBeenCalledTimes(2)
})

it('nennt das Standardkonto des Ordners, jedes für sich, und ohne eins keines (mehrere-konten/08)', async () => {
  const standard = new Map([
    ['/demo', 'claude'],
    ['/arbeit', 'claude:arbeit']
  ])
  const providerFor = (id: string) => ({ connection: async () => ({ state: 'ready', accountId: `konto-${id}` }) })
  const account = accountOf({ canProbe: () => true, providerFor } as never, (path) => standard.get(path))
  expect(await account(root)).toBe('konto-claude')
  expect(await account(absolutePath('/arbeit'))).toBe('konto-claude:arbeit')
  expect(await account(absolutePath('/unlesbar'))).toBeUndefined()
})
