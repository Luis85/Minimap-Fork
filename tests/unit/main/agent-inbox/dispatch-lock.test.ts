/**
 * Eine kurze Sperre von Git (`index.lock`) trifft die koordinierte Zustellung (agent-inbox/71): mit echtem Koordinator,
 * echten Ansprüchen und echtem Journal, ohne den Takt der Zustellung. Was hier beginnt, holt der Zusteller selbst nach.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import {
  createInboxClaims,
  createInboxCoordinator,
  createInboxDispatch,
  createInboxThreadWriter,
  type InboxClaims,
  type InboxCoordinator
} from '@src/main/agent-inbox'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import { loadDeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import type { ManagedInbox } from '@src/main/agent-inbox/managed'
import { createInboxScanner } from '@src/main/agent-inbox/scan'
import { readSettledCheckout } from '@src/main/git'
import { inboxSnapshotSchema } from '@src/shared/agent-inbox/model'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { accepted, actor, live, owner } from './claims.testutil'
import { fixtureRuntime, noReply } from './delivery-fixture'

const head = 'ref: refs/heads/main'
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('Zustellung nach einer kurzen Sperre von Git', () => {
  let root: AbsolutePath
  let lock: string
  let coordinator: InboxCoordinator
  let claims: InboxClaims
  let service: DeliveryEngine
  let starts: string[]
  /** Läuft, sobald der Anspruch für einen Start belegt ist, noch vor dem Start selbst. */
  let claimed: (() => Promise<void>) | undefined

  beforeEach(async () => {
    starts = []
    claimed = undefined
    root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-sperre-'))))
    lock = join(root, '.git', 'index.lock')
    await mkdir(join(root, '.git'))
    await writeFile(join(root, '.git', 'HEAD'), head + '\n')
    await mkdir(join(root, '.minimap', 'agents'), { recursive: true })
    await writeFile(
      join(root, '.minimap', 'agents', 'reviewer.md'),
      '---\nschema_version: 2\nid: reviewer\nname: Prüfung\nprovider: claude-code\nactivation: addressed\n' +
        'capability_profile: read-only\nallowed_targets: [human:owner]\n---\nPrüfe.\n'
    )
    coordinator = createInboxCoordinator({
      host: inboxHost((...names) => absolutePath(join(root, 'data', ...names))),
      desktop: true,
      files,
      gitFiles,
      listWorktrees: async () => ({ value: `worktree ${root}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/main\n\n` }),
      trackedInbox: async () => ({ value: '' }),
      writer: createInboxThreadWriter(files)
    })
    claims = createInboxClaims(coordinator)
    await ask()
    service = await engine()
  })
  afterEach(async () => {
    await service.close()
    await coordinator.dispose()
    await rm(root, { recursive: true, force: true })
  })

  async function ask() {
    const { id: inboxId } = accepted(await coordinator.resolve(root))
    const request = { inboxId, actor: owner, to: [actor], body: 'Prüfen', kind: 'assignment' as const }
    const posted = await coordinator.publish(
      root,
      { ...request, idempotencyKey: randomUUID(), expectsResponse: true, references: [] },
      live
    )
    if ('reason' in posted) throw new Error(posted.reason)
  }

  async function engine() {
    const journal = await loadDeliveryJournal(coordinator.openDelivery, root)
    if ('reason' in journal) throw new Error(journal.reason)
    const trust = 'verified' as const
    const dispatch = createInboxDispatch(
      coordinator,
      claims,
      {
        roles: { allowed: async () => true } as unknown as Parameters<typeof createInboxDispatch>[2]['roles'],
        classifyFile: () => ({ value: trust }),
        review: async () => ({ value: { trust, grants: [] } })
      },
      files
    )
    const begin: typeof dispatch.begin = async (...request) => {
      const begun = await dispatch.begin(...request)
      await claimed?.()
      return begun
    }
    const managed: ManagedInbox = {
      execute: async ({ input }, start) => start(input),
      handle: async () => ({ reason: 'unauthorized' })
    }
    // Wie die App (`turn-context.ts`): Unter der Sperre steht der Checkout nicht fest, und die Quelle gilt nicht.
    const sourceMatches = async () => (await readSettledCheckout(root, gitFiles)) === head
    const runtime = fixtureRuntime({
      async *startTurn(input) {
        starts.push(input.runId)
        yield noReply
      }
    })
    const one = new DeliveryEngine(
      root,
      journal,
      { ...runtime, uuid: randomUUID, now: Date.now, managed, sourceMatches, dispatch: { ...dispatch, begin } },
      () => {}
    )
    await one.initialize()
    one.resume()
    return one
  }

  async function observe() {
    const scan = await createInboxScanner(files, root)()
    const threads = scan.threads.map((thread) => ({
      ...thread,
      messages: thread.messages.map((message) => ({ ...message, isNew: true }))
    }))
    await service.observe(v.parse(inboxSnapshotSchema, { ...scan, revision: 1, baseline: 1, threads, checkout: head }))
  }

  it('stellt nach dem Ende der Sperre ohne neues Ereignis zu, deutlich vor dem Takt von 30 s, und nur einmal', async () => {
    await writeFile(lock, '')
    await observe()
    expect(service.snapshot().deliveries).toEqual([])
    await rm(lock)
    await vi.waitFor(() => expect(service.snapshot().deliveries).toMatchObject([{ status: 'completed' }]), {
      timeout: 10_000
    })
    await pause(1_500)
    expect(starts).toHaveLength(1)
  }, 30_000)

  it('stellt nach dem Abbau nichts mehr zu', async () => {
    await writeFile(lock, '')
    await observe()
    await service.suspend()
    await rm(lock)
    await pause(1_500)
    expect(service.snapshot().deliveries).toEqual([])
    expect(accepted(await claims.list(root))).toEqual([])
    expect(starts).toEqual([])
  }, 30_000)

  // Der Anspruch läuft schon: Ihn zurückzugeben ginge nur mit einem eigenen Schritt im Protokoll (Kommentar im Ticket).
  it('trifft die Sperre die Prüfung zwischen Reservierung und Start, bleibt der Auftrag unklar und startet nie', async () => {
    claimed = () => writeFile(lock, '')
    await observe()
    const unclear = [{ status: 'uncertain', reason: 'interrupted', attempt: 1 }]
    expect(service.snapshot().deliveries).toMatchObject(unclear)
    await rm(lock)
    claimed = undefined
    await service.refresh()
    expect(service.snapshot().deliveries).toMatchObject(unclear)
    expect(accepted(await claims.list(root))).toMatchObject([{ state: 'running' }])
    expect(starts).toEqual([])
  }, 30_000)
})
