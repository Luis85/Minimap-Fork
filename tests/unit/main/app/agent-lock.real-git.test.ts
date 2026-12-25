/**
 * Ein Commit hält `.git/index.lock`, mit pre-commit-Hook auch minutenlang. Der mitgelieferte Agent hält das nicht für
 * ein Profil des Projekts und holt danach von selbst nach (AGENT-N2). Beginnt der Commit, während er seine Antwort
 * schreibt, geht sie nicht verloren (AGENT-31). Mit echtem Git, echten Dateien und echter Inbox.
 */
import { chmod, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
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

/** Der Agent ohne Modell über einem echten Repo; `created` läuft nach jeder Datei, die er in einen Chat legt. */
async function setup(created: () => Promise<void> = async () => undefined) {
  const { repo, git, cli } = await realGitRepo()
  await git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '--allow-empty', '-m', 'Anfang')
  const root = absolutePath(repo)
  const createExclusive: typeof files.createExclusive = async (...given) => {
    const result = await files.createExclusive(...given)
    await created()
    return result
  }
  const writer = createInboxThreadWriter({ ...files, createExclusive })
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
  const start = () => {
    const runtime = createAgentRuntime({
      chats: () => chats,
      files,
      journalName: async () => 'j1',
      operations: { read: async () => ({ text: 'Board' }) },
      thoughts: {
        connected: async () => ({ reason: 'signed-out' }),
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
    onTestFinished(() => runtime.dispose())
    return runtime
  }
  onTestFinished(() => coordinator.dispose())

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
  /** Die Antworten des Agenten im Chat, erst wenn kein Commit mehr läuft. */
  const answers = async () => {
    const resolved = await coordinator.resolve(root)
    const state = 'value' in resolved ? await coordinator.inspectCurrent(resolved.value) : resolved
    if ('reason' in state) throw new Error(state.reason)
    return state.value.inventory.threads
      .flatMap(({ messages }) => messages)
      .flatMap(({ from, body }) => (from === SHIPPED_AGENT_ADDRESS ? [body.trim()] : []))
  }
  return { ...{ repo, git, root, coordinator, chats, log, start, open, answers } }
}

it('antwortet nach einem Commit von selbst; ein Profil des Projekts bleibt davon unterschieden', async () => {
  const { repo, root, chats, log, start, open } = await setup()
  const runtime = start()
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

describe('Ein Commit beginnt, während der Agent seine Antwort schreibt (AGENT-31)', () => {
  /** Ein echter Commit, dessen pre-commit-Hook wartet, bis der Test `end` ruft. */
  async function heldCommit({ repo, git }: Awaited<ReturnType<typeof setup>>) {
    const [held, begun] = [join(repo, '.git', 'held'), join(repo, '.git', 'begun')]
    const hook = join(repo, '.git', 'hooks', 'pre-commit')
    await writeFile(join(repo, 'a.txt'), 'eins')
    await git('add', 'a.txt')
    await writeFile(held, '')
    await mkdir(join(repo, '.git', 'hooks'), { recursive: true })
    await writeFile(hook, '#!/bin/sh\ntouch .git/begun\nwhile [ -e .git/held ]; do sleep 0.05; done\n')
    await chmod(hook, 0o755)
    const commit = git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-a', '-m', 'Zwei')
    await vi.waitFor(async () => expect(await gitFiles.kind(begun)).toBe('file'), { timeout: 5_000 })
    expect(await gitFiles.kind(join(repo, '.git', 'index.lock'))).toBe('file')
    onTestFinished(() => rm(held, { force: true }))
    return async () => {
      await rm(held)
      await commit
    }
  }

  it.each([
    { name: 'bevor sie im Chat steht', written: false, restarts: false },
    { name: 'nachdem sie schon im Chat steht', written: true, restarts: false },
    { name: 'bevor sie im Chat steht, und die App startet neu', written: false, restarts: true },
    { name: 'nachdem sie schon im Chat steht, und die App startet neu', written: true, restarts: true }
  ])(
    'stellt sie danach genau einmal zu: $name',
    async ({ written, restarts }) => {
      let armed = false
      let end: (() => Promise<void>) | undefined
      const commits = async () => {
        if (!armed) return
        armed = false
        end = await heldCommit(bench)
      }
      const bench: Awaited<ReturnType<typeof setup>> = await setup(async () => {
        if (written) await commits()
      })
      const { root, coordinator, log, start, answers } = bench
      const { publish } = coordinator
      coordinator.publish = async (...given) => {
        if (!written) await commits()
        return publish(...given)
      }
      armed = true
      let runtime = start()
      runtime.environmentOpened(root)
      await vi.waitFor(() => expect(end).toBeDefined(), 10_000)
      // Solange der Commit läuft, wartet die Nachricht, mit Wort; es gibt nichts zu stoppen.
      await vi.waitFor(async () => expect((await runtime.overview(root))[0]?.work?.[0]?.state).toBe('queued'), 10_000)
      const [agent] = await runtime.overview(root)
      expect(agent).toMatchObject({ status: 'waiting' })
      const { chat, message } = agent!.work![0]!
      expect(runtime.stop(root, { agent: SHIPPED_AGENT_ID, chat, message })).toBe(false)
      if (restarts) {
        runtime.dispose()
        runtime = start()
        runtime.environmentOpened(root)
      }
      await end!()
      await vi.waitFor(async () => {
        const [after] = await runtime.overview(root)
        expect(after).toMatchObject({ status: 'waiting' })
        expect(after).not.toHaveProperty('work')
        expect(await answers()).toHaveLength(1)
      }, 15_000)
      expect(log.error).not.toHaveBeenCalled()
    },
    40_000
  )
})
