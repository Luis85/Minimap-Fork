/** Die Chats des mitgelieferten Agenten über dem echten Koordinator: nur belegte Nachrichten, jede Antwort einmal. */
import { mkdir, mkdtemp, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { createInboxCoordinator, createInboxThreadWriter, postFromInbox } from '@src/main/agent-inbox'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { clip } from '@src/shared/prompts/clip'
import { snapshot } from '@tests/fakes/inbox-snapshot'

describe('Chats des mitgelieferten Agenten', () => {
  let base: string
  let root: AbsolutePath
  let coordinator: ReturnType<typeof createInboxCoordinator>
  const writer = createInboxThreadWriter(files)

  beforeEach(async () => {
    base = await realpath(await mkdtemp(join(tmpdir(), 'agent-chats-')))
    root = absolutePath(join(base, 'projekt'))
    await mkdir(join(root, '.git'), { recursive: true })
    await writeFile(join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n')
    coordinator = createInboxCoordinator({
      host: inboxHost((...names) => absolutePath(join(base, 'userdata', ...names))),
      desktop: true,
      gitFiles,
      listWorktrees: async () => ({
        value: `worktree ${root}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/main\n\n`
      }),
      trackedInbox: async () => ({ value: '' }),
      writer,
      files
    })
  })
  afterEach(async () => {
    await coordinator.dispose()
    await rm(base, { recursive: true, force: true })
  })

  const post = async (expectsResponse = true) => {
    const posted = await postFromInbox(
      { context: root, writer, coordinator, snapshot: snapshot([]), live: () => true },
      {
        to: [SHIPPED_AGENT_ADDRESS],
        body: 'Was sehe ich?',
        kind: 'question',
        mode: 'addressed',
        expectsResponse,
        references: []
      }
    )
    if ('reason' in posted) throw new Error(posted.reason)
    return posted.id
  }
  const chats = () => inboxAgentChats({ coordinator, files })
  const documents = async (chat: string) =>
    (await readdir(join(root, '.minimap', 'chats', chat))).filter((name) => name !== 'thread.md')

  it('liest, was der Mensch im Fenster schrieb, und legt die Antwort mit gleichem Schlüssel einmal an', async () => {
    const chat = await post()
    expect(await chats().rootOf(root, SHIPPED_AGENT_ID)).toBe(root)
    const [message, ...rest] = await chats().open(root, SHIPPED_AGENT_ID)
    expect(rest).toEqual([])
    expect(message).toMatchObject({ chat, text: expect.stringContaining('Was sehe ich?') })
    const reply = { chat, message: message!.id, key: `assistant/offer:${message!.id}`, text: 'Das Board.' }
    expect(await chats().reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ ok: true })
    expect(await chats().reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ ok: true })
    expect(await documents(chat)).toHaveLength(2)
    // Beantwortet: Auch ohne Journal löst sie nichts mehr aus.
    expect(await chats().open(root, SHIPPED_AGENT_ID)).toEqual([])
  })

  it('stellt eine Antwort über der Grenze einer Nachricht ganz zu, in Teilen, und jeden Teil einmal', async () => {
    const chat = await post()
    const [message] = await chats().open(root, SHIPPED_AGENT_ID)
    const text = Array.from({ length: 4_000 }, (_, line) => `Zeile ${line} mit Umlauten äöü und 😀 `.repeat(2)).join(
      '\n'
    )
    const reply = { chat, message: message!.id, key: `assistant/answer:${message!.id}`, text }
    expect(await chats().reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ ok: true })
    const count = (await documents(chat)).length
    expect(await chats().reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ ok: true })
    // Nach einem Absturz kennt das Journal nur die gekürzte Fassung: Was schon im Chat steht, bleibt.
    expect(await chats().reply(root, SHIPPED_AGENT_ID, { ...reply, text: clip(text, 200_000, 'bytes') })).toEqual({
      ok: true
    })
    expect(await documents(chat)).toHaveLength(count)
    const resolved = await coordinator.resolve(root)
    if ('reason' in resolved) throw new Error(resolved.reason)
    const state = await coordinator.inspectCurrent(resolved.value)
    if ('reason' in state) throw new Error(state.reason)
    const answers = state.value.inventory.threads[0]!.messages.filter(({ from }) => from === SHIPPED_AGENT_ADDRESS)
    const written = answers.map(({ body }) => body.trim()).join('\n')
    for (const line of [0, 1_999, 3_999]) expect(written).toContain(`Zeile ${line} mit`)
    expect(written.length).toBeGreaterThan(text.length - 2 * answers.length)
  })

  it('übergeht eine Datei, die nur den Menschen als Absender nennt', async () => {
    const chat = await post()
    const [message] = await chats().open(root, SHIPPED_AGENT_ID)
    const folder = join(root, '.minimap', 'chats', chat)
    const foreign = '11111111-1111-4111-8111-111111111111'
    const { readFile } = await import('node:fs/promises')
    const text = await readFile(join(folder, `${message!.id}.md`), 'utf8')
    await writeFile(join(folder, `${foreign}.md`), text.replaceAll(message!.id, foreign))
    expect((await chats().open(root, SHIPPED_AGENT_ID)).map(({ id }) => id)).toEqual([message!.id])
  })

  it('nennt, warum ein Chat die Antwort nicht nimmt', async () => {
    const chat = await post()
    const [message] = await chats().open(root, SHIPPED_AGENT_ID)
    const reply = { chat, message: message!.id, key: 'k', text: 'Zu spät' }
    await writer.change(root, { threadId: chat, change: { kind: 'archive' } })
    expect(await chats().reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ reason: 'chat-archived' })
    await writer.change(root, { threadId: chat, change: { kind: 'delete' } })
    expect(await chats().reply(root, SHIPPED_AGENT_ID, reply)).toEqual({ reason: 'chat-missing' })
  })

  it('ruht, wenn das Projekt ein Profil mit seiner Kennung hat, auch ein ungültiges', async () => {
    await mkdir(join(root, '.minimap', 'agents'), { recursive: true })
    await writeFile(join(root, '.minimap', 'agents', `${SHIPPED_AGENT_ID}.md`), 'kein Profil')
    expect(await chats().rootOf(root, SHIPPED_AGENT_ID)).toBeUndefined()
  })
})
