/**
 * Ein Commit hält `.git/index.lock`, mit pre-commit-Hook auch minutenlang. Der mitgelieferte Agent hält das nicht für
 * ein Profil des Projekts und holt danach von selbst nach (AGENT-N2); öffnet das Fenster erst währenddessen, gilt das
 * auch für jedes Abo der Zustellung (AGENT-35). Mit echtem Git, echten Dateien und dem Zusammenbau der App
 * (`createAppInbox`), damit die echte Zustellung sagt, was pausiert ist.
 */
import { chmod, mkdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { postFromInbox } from '@src/main/agent-inbox'
import { createAgentRuntime } from '@src/main/agents'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import { createAppInbox } from '@src/main/ipc/plugins/inbox/parts'
import { standaloneGitInbox } from '@src/main/ipc/plugins/git-inbox'
import type { TurnInput } from '@src/shared/agent-provider'
import { defaultDeliverySettings } from '@src/shared/agent-inbox/delivery'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { shippedAgent } from '@src/shared/agents/shipped'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { realGitRepo } from '../git/real-git'

const who = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org']
const profile =
  '---\nschema_version: 2\nid: pruefer\nname: Prüfung\nprovider: claude-code\nactivation: addressed\n' +
  'capability_profile: read-only\nallowed_targets: [human:owner]\n---\nPrüfe.\n'

describe('Commit hält die Sperre von Git', () => {
  let root: AbsolutePath
  let git: Awaited<ReturnType<typeof realGitRepo>>
  /** Je Test ein eigenes Protokoll: Die Laufzeit des vorigen schreibt vielleicht noch, wenn sein Repo schon weg ist. */
  let log: { error: ReturnType<typeof vi.fn> }

  beforeEach(async () => {
    log = { error: vi.fn() }
    git = await realGitRepo()
    root = absolutePath(git.repo)
    await mkdir(join(root, '.minimap', 'agents'), { recursive: true })
    await writeFile(join(root, '.minimap', 'agents', 'pruefer.md'), profile)
    await writeFile(join(root, 'datei.txt'), 'eins')
    await git.git('add', '.')
    await git.git(...who, 'commit', '-m', 'Anfang')
  })

  /** Die App nach einem Start: Inbox und Laufzeit des Agenten über den Dateien dieses Repos. */
  function app(connected = true, thinks?: Promise<void>) {
    const turns: TurnInput[] = []
    const watcher = fakeFileWatcher()
    const changed = vi.fn()
    const host = inboxHost((...names) => absolutePath(join(root, '..', 'userdata', ...names)))
    const inboxes = createAppInbox(
      {
        policy: { turns: (one: unknown) => one },
        data: jsonInbox(fakeAppData()),
        focused: () => undefined,
        notify: undefined,
        files,
        gitFiles,
        git: {
          inbox: standaloneGitInbox(git.cli),
          checkout: { settled: async () => ({ value: 'main' }) }
        },
        host,
        watcher,
        log,
        appFiles: { file: (...names: string[]) => join(root, '..', 'userdata', ...names) },
        agentProvider: { id: 'claude', authStatus: async () => 'signed-in', sessions: {} },
        platform: 'linux',
        terminals: { isAttached: () => false, withBackgroundLease: async (_: unknown, work: () => unknown) => work() },
        prompts: { filled: () => undefined },
        decisionRuns: { follow: () => ({ dispose: () => undefined }) }
      } as unknown as Parameters<typeof createAppInbox>[0],
      inboxJournal((...names) => absolutePath(join(root, '..', 'userdata', ...names))),
      () => ({ listedAfresh: async () => undefined }) as never,
      { follow: () => ({ dispose: () => undefined }), list: () => [], runs: () => [] } as never
    )
    const coordinator = inboxes.inboxCoordinator!
    const chats = inboxAgentChats({ coordinator, files, delivery: inboxes.inboxDelivery })
    const runtime = createAgentRuntime({
      chats: () => chats,
      files,
      journalName: async () => 'j1',
      operations: { read: async () => ({ text: 'Board' }) },
      thoughts: {
        connected: async () => (connected ? true : ({ reason: 'signed-out' } as const)),
        turns: {
          async *startTurn(input) {
            turns.push(input)
            await thinks
            yield { kind: 'result', decision: { kind: 'reply', body: 'Das Board.' } }
          }
        },
        reserve: () => ({ dispose: () => undefined }),
        access: () => undefined,
        promptText: catalogueTexts('de')
      },
      definitions: () => [shippedAgent],
      activation: () => undefined,
      changed,
      now: Date.now,
      uuid: () => crypto.randomUUID(),
      log
    })
    /** Das Fenster öffnet, wie `environmentOpened` der Inbox und der Agenten. */
    const open = () => {
      const all = [runtime.environmentOpened(root), inboxes.watchInbox(root, () => undefined)]
      return () => all.forEach((one) => one.dispose())
    }
    const end = async () => {
      runtime.dispose()
      await inboxes.inboxDelivery.shutdown()
      inboxes.inbox.dispose()
      await coordinator.dispose()
    }
    onTestFinished(end)
    /** Eine Datei ist neu oder weg; wie der echte Wächter meldet es der Ersatz den Lesern. */
    const touched = (...names: string[]) => watcher.at(root)?.touch(join('.minimap', ...names))
    async function ask(to: string) {
      const posted = await postFromInbox(
        {
          context: root,
          writer: inboxes.inboxWriter,
          coordinator,
          snapshot: await inboxes.inbox.subscribe(root, () => undefined).read(),
          live: () => true
        },
        { to: [to], body: 'Hier?', kind: 'question', mode: 'addressed', expectsResponse: true, references: [] }
      )
      if ('reason' in posted) throw new Error(posted.reason)
      // Ohne diese Meldung sah die Zustellung die Nachricht nur, wenn sie zufällig erst danach zum ersten Mal las (G2).
      touched('chats')
      runtime.messageReceived(root)
    }
    return { ...inboxes, turns, runtime, chats, changed, touched, open, ask, end }
  }

  /** `git commit -am`, das im Hook wartet und so lange `index.lock` hält. */
  async function commit() {
    const go = join(root, '..', 'weiter')
    const hook = join(root, '.git', 'hooks', 'pre-commit')
    await mkdir(join(hook, '..'), { recursive: true })
    await writeFile(hook, `#!/bin/sh\nwhile [ ! -f ../weiter ]; do sleep 0.05; done\n`)
    await chmod(hook, 0o755)
    await writeFile(join(root, 'datei.txt'), 'zwei')
    const running = git.git(...who, 'commit', '-am', 'Zweiter')
    await vi.waitFor(() => stat(join(root, '.git', 'index.lock')), { timeout: 5_000 })
    return async () => {
      await writeFile(go, '')
      await running
      await rm(hook)
    }
  }
  const later = { timeout: 15_000, interval: 50 }
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  it('antwortet nach einem Commit von selbst; ein Profil des Projekts bleibt davon unterschieden', async () => {
    const { chats, runtime, ask, open: openWindow } = app(false)
    await ask(SHIPPED_AGENT_ADDRESS)
    const open = async () => {
      const found = await chats.open(root, SHIPPED_AGENT_ID)
      return 'reason' in found ? found : found.length
    }
    const lock = join(root, '.git', 'index.lock')
    await writeFile(lock, '')
    expect(await chats.rootOf(root, SHIPPED_AGENT_ID)).toEqual({ reason: 'unavailable' })
    expect(await open()).toEqual({ reason: 'unavailable' })
    openWindow()
    const halted = { id: SHIPPED_AGENT_ID, status: 'halted', halted: 'delivery-waiting' }
    await vi.waitFor(async () => expect(await runtime.overview(root)).toMatchObject([halted]), later)
    await rm(lock)
    expect(await open()).toBe(1)
    await vi.waitFor(async () => expect(await open()).toBe(0), { timeout: 10_000 })
    await writeFile(join(root, '.minimap', 'agents', `${SHIPPED_AGENT_ID}.md`), 'kein Profil')
    expect(await chats.rootOf(root, SHIPPED_AGENT_ID)).toBeUndefined()
    // Der Grund steht einmal im Protokoll (AGENT-35), sonst nichts.
    expect(log.error.mock.calls).toEqual([['agents.halted', 'delivery-waiting']])
  }, 30_000)

  it('nennt beim gewöhnlichen Öffnen nie eine Sperre', async () => {
    const { open, chats, runtime, ask, turns } = app()
    open()
    const seen = new Set<unknown>()
    const asked = ask(SHIPPED_AGENT_ADDRESS)
    while (!turns.length) {
      seen.add((await chats.halt(root, SHIPPED_AGENT_ID))?.all)
      for (const { halted } of await runtime.overview(root)) seen.add(halted)
      await pause(1)
    }
    await asked
    expect([...seen]).toEqual([undefined])
    expect(log.error).not.toHaveBeenCalled()
  }, 30_000)

  it('ein geschlossenes Fenster holt sein Abo nicht mehr nach', async () => {
    const release = await commit()
    const { open, inboxDelivery } = app()
    const close = open()
    await pause(300)
    close()
    await release()
    await pause(3_500)
    expect((await inboxDelivery.read(root)).journalAvailable).toBe(false)
  }, 30_000)

  it('der mitgelieferte Agent antwortet nach dem Commit, und ein Projektprofil bekommt seine Zustellung', async () => {
    const release = await commit()
    const { open, ask, turns, inboxDelivery, inboxCoordinator } = app()
    open()
    await pause(300)
    // Kommt die Sperre erst nach dem Stamm, ist auch das Journal nur gerade nicht zu öffnen, nicht für immer.
    expect(await inboxCoordinator!.openDelivery(root)).toEqual({ reason: 'busy' })
    await release()
    await ask(SHIPPED_AGENT_ADDRESS)
    await ask('agent:pruefer')
    await vi.waitFor(() => expect(turns).toHaveLength(1), later)
    await vi.waitFor(async () => {
      const { deliveries } = await inboxDelivery.read(root)
      expect(deliveries).toContainEqual(expect.objectContaining({ recipient: 'pruefer' }))
    }, later)
  }, 40_000)

  it.each([
    ['lesbares', profile.replace('id: pruefer', `id: ${SHIPPED_AGENT_ID}`)],
    ['unlesbares', 'kein Profil']
  ])(
    'meldet ein %s Projektprofil, das während eines Gedankens entsteht und verschwindet (G2)',
    async (_kind, text) => {
      let finish = (): void => undefined
      const { open, ask, turns, runtime, changed, touched, inboxDelivery } = app(
        true,
        new Promise((resolve) => (finish = resolve))
      )
      onTestFinished(finish)
      open()
      await ask(SHIPPED_AGENT_ADDRESS)
      await vi.waitFor(() => expect(turns).toHaveLength(1), later)
      await vi.waitFor(async () => expect((await inboxDelivery.read(root)).journalAvailable).toBe(true), later)
      await pause(500)
      const file = join(root, '.minimap', 'agents', `${SHIPPED_AGENT_ID}.md`)
      changed.mockClear()
      await writeFile(file, text)
      touched('agents', `${SHIPPED_AGENT_ID}.md`)
      // Ohne nachzusehen: Schon das Nachsehen darf es nicht sein, was es meldet.
      await vi.waitFor(() => expect(changed).toHaveBeenCalled(), later)
      expect(await runtime.overview(root)).toEqual([])
      changed.mockClear()
      await rm(file)
      touched('agents', `${SHIPPED_AGENT_ID}.md`)
      await vi.waitFor(() => expect(changed).toHaveBeenCalled(), later)
      expect(await runtime.overview(root)).toMatchObject([{ id: SHIPPED_AGENT_ID, status: 'thinking' }])
    },
    60_000
  )

  it('eine gespeicherte Pause gilt auch dann: Nach dem Commit startet nichts, bis der Nutzer fortsetzt', async () => {
    const before = app()
    before.open()
    const paused = { ...defaultDeliverySettings, paused: true }
    await vi.waitFor(async () => expect(await before.inboxDelivery.configure(root, paused)).toEqual({ ok: true }))
    await before.ask(SHIPPED_AGENT_ADDRESS)
    await before.end()
    const release = await commit()
    const { open, turns, inboxDelivery } = app()
    open()
    await release()
    await vi.waitFor(async () => expect((await inboxDelivery.read(root)).settings.paused).toBe(true), later)
    await pause(300)
    expect(turns).toEqual([])
    await inboxDelivery.configure(root, defaultDeliverySettings)
    await vi.waitFor(() => expect(turns).toHaveLength(1), later)
  }, 40_000)
})
