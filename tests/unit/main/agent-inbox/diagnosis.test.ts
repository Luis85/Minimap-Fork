import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdir, mkdtemp, realpath, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import {
  createInboxCoordinator,
  createInboxThreadWriter,
  createInboxSearch,
  diagnoseInbox,
  emptyDeliverySnapshot,
  type InboxCoordinator
} from '@src/main/agent-inbox'
import { snapshot, message, uid } from './delivery-fixture'

describe('Sichere Inbox-Diagnose', () => {
  let root: AbsolutePath
  let coordinator: InboxCoordinator
  let data: string
  const create = () => inboxHost((...parts) => absolutePath(join(data, ...parts)))
  beforeEach(async () => {
    root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'inbox-diagnose-'))))
    data = join(root, 'local')
    coordinator = createInboxCoordinator({
      host: create(),
      files,
      gitFiles,
      desktop: true,
      listWorktrees: async () => ({ reason: 'missing' }),
      writer: createInboxThreadWriter(files)
    })
    await coordinator.resolve(root)
  })
  afterEach(async () => {
    await coordinator.dispose()
    await rm(root, { recursive: true, force: true })
  })
  const search = createInboxSearch()
  const current = snapshot([message(1, { body: 'VERTRAULICH' })])
  const subscribe = vi.fn()
  const control = vi.fn()
  const context = () => ({
    files,
    coordinator,
    search,
    model: { current: () => current, subscribe },
    access: { review: async () => ({ value: { trust: 'approval' as const, grants: [] } }) },
    delivery: {
      read: async () => ({
        ...emptyDeliverySnapshot,
        journalAvailable: true,
        authStatus: 'unavailable' as const,
        deliveries: [
          {
            id: uid(1),
            threadId: uid(2),
            messageId: uid(3),
            recipient: 'vertraulich',
            status: 'failed' as const,
            attempt: 1,
            text: 'VERTRAULICH',
            updatedAt: 123
          }
        ]
      }),
      subscribe,
      control
    }
  })
  it('trennt nicht verfügbaren Anbieter, beschädigte Dateien und verwaiste Zustellung ohne vertrauliche Ausgabe', async () => {
    const folder = join(root, '.minimap', 'agents')
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'vertraulich.md'), 'VERTRAULICH')
    const result = await diagnoseInbox(root, 'export', context())
    expect(result).toMatchObject({ value: { provider: 'unavailable', invalid: 1, orphaned: 1, failed: 1 } })
    expect(JSON.stringify(result).toLowerCase()).not.toContain('vertraulich')
    expect(JSON.stringify(result)).not.toContain(root)
    expect(await readdir(data)).not.toContain('agent-inbox')
  })
  it('unterscheidet beschädigte Journalzeilen und lässt die Datei unangetastet', async () => {
    const journal = await create().journal('delivery')(root)
    if ('reason' in journal) throw new Error(journal.reason)
    await journal.close()
    const folder = join(data, 'agent-inbox')
    const [filename] = await readdir(folder)
    const path = join(folder, filename!)
    for (const entry of ['{}\n', 'abgebrochen']) {
      await writeFile(path, entry)
      expect(await diagnoseInbox(root, 'reconcile', context())).toMatchObject({
        value: { journal: 'damaged', operation: 'blocked' }
      })
      expect(await readFile(path, 'utf8')).toBe(entry)
    }
    expect(await readdir(data)).not.toContain('inbox-checkpoint')
  })
  it('erneuert nur den Suchindex und Abgleichpunkt und löst keine Ausführung aus', async () => {
    const rebuild = vi.spyOn(search, 'rebuild')
    const scan = vi.spyOn(coordinator, 'scan')
    for (const action of ['check', 'rebuild', 'reconcile', 'export'] as const) {
      expect(await diagnoseInbox(root, action, context())).toMatchObject({ value: { operation: action } })
    }
    expect(rebuild).toHaveBeenCalledWith(current)
    expect(rebuild).toHaveBeenCalledTimes(1)
    expect(scan).toHaveBeenCalledTimes(1)
    expect(subscribe).not.toHaveBeenCalled()
    expect(control).not.toHaveBeenCalled()
  })
})
