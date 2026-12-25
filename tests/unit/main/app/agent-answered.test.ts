/**
 * Der mitgelieferte Agent und ein Profil des Projekts mit seiner Kennung schreiben unter derselben Adresse. Jede
 * Nachricht bekommt von dort eine Antwort: Ein neues Profil startet nicht auf Beantwortetes (AGENT-N3). Echte Dateien,
 * Journale und Ansprüche der Inbox.
 */
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import {
  createInboxAccess,
  createInboxClaims,
  createInboxCoordinator,
  createInboxDispatch,
  createInboxThreadWriter,
  emptyDeliverySnapshot
} from '@src/main/agent-inbox'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import type { AgentChats } from '@src/main/ports/agent-chats'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'

const BUILDER = 'agent:builder'
const live = async () => true

describe('Eine Adresse, zwei Schreiber', () => {
  let root: AbsolutePath
  let coordinator: ReturnType<typeof createInboxCoordinator>
  let chats: AgentChats
  let inboxId: string
  let keys: number

  beforeEach(async () => {
    keys = 0
    root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'agent-answered-'))))
    await mkdir(join(root, '.minimap', 'agents'), { recursive: true })
    coordinator = createInboxCoordinator({
      host: inboxHost((...names) => absolutePath(join(root, 'userdata', ...names))),
      desktop: true,
      gitFiles,
      listWorktrees: async () => ({ value: '' }),
      trackedInbox: async () => ({ value: '' }),
      writer: createInboxThreadWriter(files),
      files
    })
    const delivery = { read: async () => emptyDeliverySnapshot, observe: () => ({ dispose: () => undefined }) }
    chats = inboxAgentChats({ coordinator, files, delivery })
    const resolved = await coordinator.resolve(root)
    if ('reason' in resolved) throw new Error(resolved.reason)
    inboxId = resolved.value.id
  })
  afterEach(async () => {
    await coordinator.dispose()
    await rm(root, { recursive: true, force: true })
  })

  const profile = (id: string) =>
    writeFile(
      join(root, '.minimap', 'agents', `${id}.md`),
      `---\nschema_version: 2\nid: ${id}\nname: ${id}\nprovider: claude-code\nactivation: addressed\ncapability_profile: read-only\nallowed_targets: [human:owner]\n---\nPrüfe.\n`
    )
  async function publish(input: { actor: string; to: string[]; body: string; threadId?: string; replyTo?: string }) {
    const published = await coordinator.publish(
      root,
      {
        inboxId,
        idempotencyKey: `test-${++keys}`,
        kind: input.replyTo ? 'response' : 'question',
        expectsResponse: !input.replyTo,
        references: [],
        ...input
      },
      live
    )
    if ('reason' in published) throw new Error(published.reason)
    return { chat: published.threadId, message: published.messageId }
  }
  const ask = (to: string[]) => publish({ actor: 'human:owner', to, body: 'Wer weiß es?' })
  /** Ein Profil des Projekts antwortet unter der Adresse des mitgelieferten Agenten. */
  const profileAnswers = ({ chat, message }: { chat: string; message: string }) =>
    publish({
      ...{ actor: SHIPPED_AGENT_ADDRESS, to: ['human:owner'], body: 'Vom Profil' },
      ...{ threadId: chat, replyTo: message }
    })
  /** Für wen die Zustellung der Inbox einen Anspruch anlegt, je Nachricht. */
  async function offered() {
    const access = createInboxAccess(
      jsonInbox(createAppData((...names) => absolutePath(join(root, 'userdata', ...names)))),
      coordinator
    )
    const dispatch = createInboxDispatch(
      coordinator,
      createInboxClaims(coordinator),
      {
        roles: { ...access.roles, allowed: live },
        classifyFile: () => ({ value: 'verified' }),
        review: async () => ({ value: { trust: 'verified', grants: [] } })
      },
      files
    )
    const rows = await dispatch.offer(root)
    if ('reason' in rows) throw new Error(rows.reason)
    return rows.value.map(({ messageId, recipient }) => [messageId, recipient])
  }

  it('startet ein neues Profil nicht auf schon beantwortete Gruppennachrichten, wohl aber auf offene', async () => {
    await profile('builder')
    const { chat, message } = await ask([BUILDER, SHIPPED_AGENT_ADDRESS])
    const reply = { chat, message, key: 'k', text: 'Das Board.' }
    expect(await chats.reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ ok: true })
    const open = await ask([BUILDER, SHIPPED_AGENT_ADDRESS])
    await profile(SHIPPED_AGENT_ID)
    expect((await offered()).sort()).toEqual(
      [
        [message, BUILDER],
        [open.message, BUILDER],
        [open.message, SHIPPED_AGENT_ADDRESS]
      ].sort()
    )
  })

  it('verfolgt einen schon angelegten Auftrag weiter, auch wenn seine Antwort im Chat steht', async () => {
    await profile(SHIPPED_AGENT_ID)
    const asked = await ask([SHIPPED_AGENT_ADDRESS])
    const row = [asked.message, SHIPPED_AGENT_ADDRESS]
    expect(await offered()).toEqual([row])
    await profileAnswers(asked)
    expect(await offered()).toEqual([row])
  })
})
