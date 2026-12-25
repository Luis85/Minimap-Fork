/**
 * Ein Commit hält `.git/index.lock`, mit pre-commit-Hook auch minutenlang. Der mitgelieferte Agent hält das nicht für
 * ein Profil des Projekts und holt danach von selbst nach (AGENT-N2). Mit echtem Git, echten Dateien und echter Inbox.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import {
  createInboxCoordinator,
  createInboxThreadWriter,
  emptyDeliverySnapshot,
  postFromInbox
} from '@src/main/agent-inbox'
import { createAgentRuntime } from '@src/main/agents'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import { standaloneGitInbox } from '@src/main/ipc/plugins/git-inbox'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { shippedAgent } from '@src/shared/agents/shipped'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { snapshot } from '@tests/fakes/inbox-snapshot'
import { realGitRepo } from '../git/real-git'

it('antwortet nach einem Commit von selbst; ein Profil des Projekts bleibt davon unterschieden', async () => {
  const { repo, git, cli } = await realGitRepo()
  await git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '--allow-empty', '-m', 'Anfang')
  const root = absolutePath(repo)
  const writer = createInboxThreadWriter(files)
  const coordinator = createInboxCoordinator({
    host: inboxHost((...names) => absolutePath(join(repo, '..', 'userdata', ...names))),
    desktop: true,
    gitFiles,
    ...standaloneGitInbox(cli),
    writer,
    files
  })
  const read = async () => ({ ...emptyDeliverySnapshot, journalAvailable: true })
  const chats = inboxAgentChats({
    coordinator,
    files,
    delivery: {
      read,
      stopping: () => false,
      journalFailed: async () => false,
      observe: () => ({ dispose: () => undefined })
    }
  })
  const log = { error: vi.fn() }
  const runtime = createAgentRuntime({
    chats: () => chats,
    files,
    journalName: async () => 'j1',
    operations: { read: async () => ({ text: 'Board' }) },
    thoughts: {
      connected: async () => false,
      turns: { startTurn: () => expect.unreachable('Ohne Modell denkt er nicht') },
      reserve: () => undefined,
      access: () => undefined,
      promptText: catalogueTexts('de')
    },
    definitions: () => [shippedAgent],
    activation: () => undefined,
    changed: () => undefined,
    now: Date.now,
    uuid: () => crypto.randomUUID(),
    log
  })
  onTestFinished(async () => {
    runtime.dispose()
    await coordinator.dispose()
  })

  const posted = await postFromInbox(
    { context: root, writer, coordinator, snapshot: { ...snapshot([]), profiles: [] }, live: () => true },
    {
      to: [SHIPPED_AGENT_ADDRESS],
      body: 'Hier?',
      kind: 'question',
      mode: 'addressed',
      expectsResponse: true,
      references: []
    }
  )
  expect(posted).not.toHaveProperty('reason')
  const open = async () => {
    const found = await chats.open(root, SHIPPED_AGENT_ID)
    return 'reason' in found ? found : found.length
  }
  const lock = join(repo, '.git', 'index.lock')
  await writeFile(lock, '')
  expect(await chats.rootOf(root, SHIPPED_AGENT_ID)).toEqual({ reason: 'unavailable' })
  expect(await open()).toEqual({ reason: 'unavailable' })
  runtime.environmentOpened(root)
  await vi.waitFor(async () => expect(await runtime.overview(root)).toEqual([]))
  await rm(lock)
  expect(await open()).toBe(1)
  await vi.waitFor(async () => expect(await open()).toBe(0), { timeout: 10_000 })
  await mkdir(join(repo, '.minimap', 'agents'), { recursive: true })
  await writeFile(join(repo, '.minimap', 'agents', `${SHIPPED_AGENT_ID}.md`), 'kein Profil')
  expect(await chats.rootOf(root, SHIPPED_AGENT_ID)).toBeUndefined()
  expect(log.error).not.toHaveBeenCalled()
}, 30_000)
