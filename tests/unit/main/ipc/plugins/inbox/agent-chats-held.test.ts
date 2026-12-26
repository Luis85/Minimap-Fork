/**
 * Hält ein Programm eine Datei des Chats, sehen es alle: der Abgleich des Koordinators ebenso wie der Schreiber. Das ist
 * kein Ende, weder für eine fertige Antwort noch für eine ungelesene Nachricht (AG4, M2-26), und es betrifft nur diesen
 * Chat. Echte Dateien, ein Schreiber und ein Koordinator über denselben gestörten Dateien.
 */
import { mkdir, mkdtemp, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import {
  createInboxCoordinator,
  createInboxThreadWriter,
  emptyDeliverySnapshot,
  postFromInbox
} from '@src/main/agent-inbox'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { snapshot } from '@tests/fakes/inbox-snapshot'

/** Was gehalten ist, relativ zum Projekt, und wie der Datei-Port es nennt: Beim Lesen einer Datei kennt er nur `failed`. */
function heldFiles() {
  const held = new Map<string, 'locked' | 'denied' | 'missing'>()
  const at = (entry: string) => held.get(entry.replaceAll('\\', '/'))
  const files: typeof environmentFiles = {
    ...environmentFiles,
    list: async (...given) => {
      const reason = at(given[1])
      return reason ? { reason } : environmentFiles.list(...given)
    },
    readText: async (...given) => {
      const reason = at(given[1])
      return reason ? { reason: reason === 'missing' ? reason : 'failed' } : environmentFiles.readText(...given)
    }
  }
  return { held, files }
}

describe('Ein Chat, den gerade niemand lesen kann', () => {
  let base: string
  let root: AbsolutePath
  let coordinator: ReturnType<typeof createInboxCoordinator>
  let chats: ReturnType<typeof inboxAgentChats>
  let writer: ReturnType<typeof createInboxThreadWriter>
  const { held, files } = heldFiles()

  function connect() {
    writer = createInboxThreadWriter(files)
    coordinator = createInboxCoordinator({
      host: inboxHost((...names) => absolutePath(join(base, 'userdata', ...names))),
      desktop: true,
      gitFiles,
      listWorktrees: async () => ({ value: '' }),
      trackedInbox: async () => ({ value: '' }),
      ...{ writer, files }
    })
    const delivery = {
      read: async () => emptyDeliverySnapshot,
      stopping: () => false,
      journalFailed: async () => false,
      waits: () => false,
      arrived: () => undefined,
      profileSeen: () => undefined,
      observe: () => ({ dispose: () => undefined })
    }
    chats = inboxAgentChats({ coordinator, files, delivery })
  }
  beforeEach(async () => {
    base = await realpath(await mkdtemp(join(tmpdir(), 'agent-held-')))
    root = absolutePath(join(base, 'projekt'))
    await mkdir(root)
    connect()
  })
  afterEach(async () => {
    held.clear()
    await coordinator.dispose()
    await rm(base, { recursive: true, force: true })
  })

  async function post() {
    const posted = await postFromInbox(
      { context: root, writer, coordinator, snapshot: { ...snapshot([]), profiles: [] }, live: () => true },
      {
        ...{ to: [SHIPPED_AGENT_ADDRESS], body: 'Was sehe ich?', kind: 'question', mode: 'addressed' },
        ...{ expectsResponse: true, references: [] }
      }
    )
    if ('reason' in posted) throw new Error(posted.reason)
    return posted.id
  }
  const documents = async (chat: string) =>
    (await readdir(join(root, '.minimap', 'chats', chat))).filter((name) => name !== 'thread.md')
  /** Je Nachricht ihr Chat und ob sie gerade nicht zu lesen ist. */
  async function open() {
    const found = await chats.open(root, SHIPPED_AGENT_ID)
    if ('reason' in found) return found.reason
    return found.map(({ chat, unreadable = false, environment }) => ({ chat, unreadable, environment }))
  }
  const send = (chat: string, message: string) =>
    chats.reply(root, SHIPPED_AGENT_ID, { chat, message, key: `k/${message}`, text: 'Das Board.' })

  const places: [string, (chat: string, message: string) => string][] = [
    ['der Ordner des Chats', (chat) => `.minimap/chats/${chat}`],
    ['die thread.md', (chat) => `.minimap/chats/${chat}/thread.md`],
    ['die Quellnachricht', (chat, message) => `.minimap/chats/${chat}/${message}.md`]
  ]

  it.each(places)(
    'nimmt die fertige Antwort danach an, einmal, wenn vorher %s gehalten war',
    async (_name, entryOf) => {
      const chat = await post()
      const message = (await documents(chat))[0]!.slice(0, -3)
      expect(await open()).toHaveLength(1)
      for (const reason of ['locked', 'denied'] as const) {
        held.set(entryOf(chat, message), reason)
        expect(await send(chat, message)).toEqual({ reason: 'unavailable' })
        // Sie bleibt vorgemerkt und offen, und ihre Umgebung steht fest.
        expect(await open()).toEqual([{ chat, unreadable: true, environment: root }])
        held.clear()
        expect(await open()).toEqual([{ chat, unreadable: false, environment: root }])
      }
      expect(await send(chat, message)).toEqual({ ok: true })
      expect(await send(chat, message)).toEqual({ ok: true })
      expect(await documents(chat)).toHaveLength(2)
      expect(await open()).toEqual([])
    }
  )

  it.each(places)('lässt endgültig, was wirklich fehlt: %s', async (_name, entryOf) => {
    const chat = await post()
    const message = (await documents(chat))[0]!.slice(0, -3)
    held.set(entryOf(chat, message), 'missing')
    expect(await send(chat, message)).toEqual({ reason: 'chat-missing' })
    expect(await open()).toEqual([])
  })

  it('lässt endgültig, was beschädigt ist', async () => {
    const chat = await post()
    const [name] = await documents(chat)
    await writeFile(join(root, '.minimap', 'chats', chat, name!), 'kein Kopf')
    expect(await send(chat, name!.slice(0, -3))).toEqual({ reason: 'chat-missing' })
  })

  it.each(places)(
    'liest auch eine Nachricht, die schon vor dem ersten Abgleich gehalten war: %s',
    async (_name, entryOf) => {
      const chat = await post()
      const message = (await documents(chat))[0]!.slice(0, -3)
      held.set(entryOf(chat, message), 'locked')
      // Der andere Chat geht weiter, vor und nach dem Abgleich.
      const other = await post()
      for (let look = 0; look < 3; look++)
        expect(await open()).toEqual(
          expect.arrayContaining([
            { chat, unreadable: true, environment: root },
            { chat: other, unreadable: false, environment: root }
          ])
        )
      const [source] = await documents(other)
      expect(await send(other, source!.slice(0, -3))).toEqual({ ok: true })
      expect(await open()).toEqual([{ chat, unreadable: true, environment: root }])
      held.clear()
      expect(await open()).toEqual([{ chat, unreadable: false, environment: root }])
    }
  )

  it('wartet auch, wenn nur die Nachricht gehalten ist, auf die der Mensch antwortete', async () => {
    const chat = await post()
    const first = (await documents(chat))[0]!.slice(0, -3)
    const inboxId = await coordinator.resolve(root)
    if ('reason' in inboxId) throw new Error(inboxId.reason)
    const next = await coordinator.publish(
      root,
      {
        ...{ inboxId: inboxId.value.id, actor: 'human:owner', idempotencyKey: 'zwei', threadId: chat, replyTo: first },
        ...{ to: [SHIPPED_AGENT_ADDRESS], body: 'Und dann?', kind: 'message', expectsResponse: true, references: [] }
      },
      async () => true
    )
    if ('reason' in next) throw new Error(next.reason)
    expect(await open()).toHaveLength(2)
    held.set(`.minimap/chats/${chat}/${first}.md`, 'locked')
    expect(await send(chat, next.messageId)).toEqual({ reason: 'unavailable' })
    expect(await open()).toHaveLength(2)
    held.clear()
    expect(await send(chat, next.messageId)).toEqual({ ok: true })
  })

  it('stellt beim Freigeben keine alten Nachrichten eines Chats zu, der vom ersten Abgleich an gehalten war', async () => {
    const chat = await post()
    const [name] = await documents(chat)
    await coordinator.dispose()
    await rm(join(base, 'userdata'), { recursive: true, force: true })
    held.set(`.minimap/chats/${chat}`, 'denied')
    connect()
    const resolved = await coordinator.resolve(root)
    if ('reason' in resolved) throw new Error(resolved.reason)
    // Die Zustellung an Profile wartet auf die vollständige Liste, der Agent nicht.
    expect(await coordinator.inspectCurrent(resolved.value)).toEqual({ reason: 'unavailable' })
    expect(await coordinator.inspectCurrent(resolved.value, true)).toMatchObject({ value: { pending: [] } })
    held.clear()
    // Ohne Quittung dieses Rechners ist sie Geschichte, keine neue Nachricht.
    expect(await coordinator.inspectCurrent(resolved.value)).toMatchObject({
      value: { pending: [], inventory: { threads: [{ messages: [{ id: name!.slice(0, -3) }] }] } }
    })
  })
})
