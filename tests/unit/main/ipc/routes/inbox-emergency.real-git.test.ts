/**
 * Der Notstopp an der Route und im Tray (agent-inbox/67): Er hält jeden erreichbaren Ordner an, auch wenn im Ordner des
 * auslösenden Fensters gerade ein Commit läuft, und nennt einen Rest als Fehler. Mit zwei Ordnern, echtem Git, dem
 * Zusammenbau der App (`createAppInbox`), den echten App-Daten und dem Router.
 */
import { chmod, mkdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { createInboxBackground, postFromInbox, type AppTrayInbox } from '@src/main/agent-inbox'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import { standaloneGitInbox } from '@src/main/ipc/plugins/git-inbox'
import { createAppInbox } from '@src/main/ipc/plugins/inbox/parts'
import { routeInbox } from '@src/main/ipc/routes/inbox'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { AgentChats } from '@src/main/ports/agent-chats'
import type { WindowConnection } from '@src/main/ports/connection'
import { defaultDeliverySettings } from '@src/shared/agent-inbox/delivery'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { inbox } from '@src/shared/contract/inbox'
import { fakePage } from '@tests/fakes/connection'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { uid } from '@tests/fakes/inbox-snapshot'
import { routeHarness } from '@tests/support/route-harness'
import { realGitRepo } from '../../git/real-git'

const who = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org']
const ok = { ok: true }
const unavailable = { reason: 'unavailable' }
const later = { timeout: 15_000, interval: 25 }
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Ein Agent am echten Port `AgentChats`: Er denkt je Ordner über eine offene Frage nach, bis ihn ein Stopp abbricht, und
 * beginnt nur, wo der Port ihn nicht anhält. Die echte Laufzeit prüft `tests/unit/main/app/agent-pause.test.ts`.
 */
function thinker(chats: AgentChats) {
  const turns: { cwd: AbsolutePath; signal: AbortSignal }[] = []
  const running = new Map<AbsolutePath, AbortController>()
  async function think(root: AbsolutePath) {
    if ((await chats.rootOf(root, SHIPPED_AGENT_ID)) !== root) return
    const open = await chats.open(root, SHIPPED_AGENT_ID)
    const paused = await chats.paused(root, SHIPPED_AGENT_ID)
    if ('reason' in open || running.has(root) || !open.some(({ chat }) => !paused(chat))) return
    const turn = new AbortController()
    running.set(root, turn)
    turns.push({ cwd: root, signal: turn.signal })
  }
  const wake = (root: AbsolutePath) => void think(root)
  const followed = chats.follow({
    changed: wake,
    emergency(root) {
      running.get(root)?.abort()
      running.delete(root)
    }
  })
  return { turns, wake, dispose: () => followed.dispose() }
}

describe('Notstopp aus Fenster und Tray, mit echtem Git', { timeout: 60_000 }, () => {
  type Repo = Awaited<ReturnType<typeof repo>>
  let locked: Repo
  let free: Repo
  let app: ReturnType<typeof start>
  /** Lässt das Schreiben des gemerkten Notstopps scheitern. */
  let full = false
  /** Diese Ordner können ihr Journal nicht mehr schreiben. */
  const broken = new Set<AbsolutePath>()

  async function repo() {
    const made = await realGitRepo()
    await writeFile(join(made.repo, 'datei.txt'), 'eins')
    await made.git('add', '.')
    await made.git(...who, 'commit', '-m', 'Anfang')
    return { ...made, root: absolutePath(made.repo) }
  }

  /** `git commit -am`, das im Hook wartet und so lange `index.lock` hält. */
  async function commit({ repo: folder, git }: Repo) {
    const hook = join(folder, '.git', 'hooks', 'pre-commit')
    await mkdir(join(hook, '..'), { recursive: true })
    await writeFile(hook, `#!/bin/sh\nwhile [ ! -f ../weiter ]; do sleep 0.05; done\n`)
    await chmod(hook, 0o755)
    await writeFile(join(folder, 'datei.txt'), 'zwei')
    onTestFinished(() => writeFile(join(folder, '..', 'weiter'), ''))
    const running = git(...who, 'commit', '-am', 'Zweiter')
    await vi.waitFor(() => stat(join(folder, '.git', 'index.lock')), { timeout: 5_000 })
    return async () => {
      await writeFile(join(folder, '..', 'weiter'), '')
      await running
      await rm(hook)
    }
  }

  /** Die App nach einem Start, über denselben Dateien wie zuvor. */
  function start() {
    const file = (...names: string[]) => absolutePath(join(free.root, '..', 'userdata', ...names))
    const saved = jsonInbox(createAppData((name) => file(name)))
    const data = {
      ...saved,
      setStopped: (...given: Parameters<typeof saved.setStopped>) => !full && saved.setStopped(...given)
    }
    const log = { error: vi.fn() }
    const host = inboxHost(file)
    const services = createAppInbox(
      {
        policy: { turns: (one: unknown) => one },
        data,
        focused: () => undefined,
        notify: undefined,
        files,
        gitFiles,
        git: { inbox: standaloneGitInbox(free.cli), checkout: { settled: async () => ({ value: 'main' }) } },
        host: {
          ...host,
          journal: (kind: 'environment') => async (root: AbsolutePath) => {
            const journal = await host.journal(kind)(root)
            if ('reason' in journal) return journal
            const append: typeof journal.append = async (...line) =>
              broken.has(root) ? { reason: 'unavailable' } : journal.append(...line)
            return { ...journal, append, close: () => journal.close() }
          }
        },
        watcher: fakeFileWatcher(),
        log,
        appFiles: { file },
        agentProvider: { id: 'claude', authStatus: async () => 'signed-in', sessions: {} },
        platform: 'linux',
        terminals: { isAttached: () => false, withBackgroundLease: async (_: unknown, work: () => unknown) => work() },
        prompts: { filled: () => undefined },
        decisionRuns: { follow: () => ({ dispose: () => undefined }) }
      } as unknown as Parameters<typeof createAppInbox>[0],
      inboxJournal(file),
      () => ({ listedAfresh: async () => undefined }) as never,
      { follow: () => ({ dispose: () => undefined }), list: () => [], runs: () => [] } as never
    )
    const { inboxDelivery: delivery, inboxWriter: writer } = services
    const coordinator = services.inboxCoordinator!
    const chats = inboxAgentChats({ coordinator, files, delivery })
    const { turns, wake, dispose } = thinker(chats)
    let tray: (AppTrayInbox & { emergency(): Promise<boolean> }) | undefined
    const background = createInboxBackground({
      data,
      delivery,
      tray: { available: () => true, inbox: (entries) => void (tray = entries) }
    })
    const scopes = createConnectionScopes(vi.fn())
    const environments = new Map<unknown, AbsolutePath>()
    const environmentOf = (page: unknown) => {
      const path = environments.get(page)
      return path ? { path, name: 'Projekt' } : null
    }
    const routes = routeHarness<WindowConnection>((router) =>
      routeInbox(
        router,
        services.inbox,
        { environmentOf },
        scopes.scopeOf,
        delivery,
        files,
        data,
        writer,
        undefined,
        undefined,
        coordinator,
        services.inboxAccess,
        background
      )
    )
    let pages = 0
    const settings = async (root: AbsolutePath) => (await delivery.read(root)).settings
    return {
      turns,
      delivery,
      routes,
      /** Ein Fenster öffnet den Ordner, wie `environmentOpened` der Inbox und der Agenten. */
      open(root: AbsolutePath) {
        const page = fakePage(++pages)
        environments.set(page, root)
        services.watchInbox(root, () => undefined)
        wake(root)
        return page
      },
      stopFrom: (page: WindowConnection) => routes.call(inbox.manageChain, { action: 'emergency' }, page),
      /** Der Punkt im Tray; er steht dort, solange die Inbox eines Ordners im Hintergrund läuft. */
      async stopFromTray({ root }: Repo) {
        expect(background.apply(root, uid(1), true)).toBe('on')
        return tray!.emergency()
      },
      opened: (root: AbsolutePath) =>
        vi.waitFor(async () => expect((await delivery.read(root)).journalAvailable).toBe(true), later),
      paused: (root: AbsolutePath) => vi.waitFor(async () => expect((await settings(root)).paused).toBe(true), later),
      async ask(root: AbsolutePath) {
        const snapshot = await services.inbox.subscribe(root, () => undefined).read()
        const posted = await postFromInbox(
          { context: root, writer, coordinator, snapshot, live: () => true },
          {
            to: [SHIPPED_AGENT_ADDRESS],
            body: 'Hier?',
            kind: 'question',
            mode: 'addressed',
            expectsResponse: true,
            references: []
          }
        )
        if ('reason' in posted) throw new Error(posted.reason)
        wake(root)
      },
      async end() {
        dispose()
        background.dispose()
        scopes.dispose()
        await delivery.shutdown()
        services.inbox.dispose()
        await coordinator.dispose()
      }
    }
  }

  beforeEach(async () => {
    full = false
    broken.clear()
    locked = await repo()
    free = await repo()
    app = start()
    onTestFinished(() => app.end())
  })
  async function restart() {
    await app.end()
    app = start()
  }

  /** Beide Fenster offen, in beiden denkt ein Agent, im einen läuft dann ein Commit. */
  async function bothThinking() {
    const windows = { locked: app.open(locked.root), free: app.open(free.root) }
    for (const { root } of [locked, free]) {
      await app.opened(root)
      await app.ask(root)
    }
    await vi.waitFor(() => expect(app.turns).toHaveLength(2), later)
    return { windows, release: await commit(locked) }
  }
  type Windows = Awaited<ReturnType<typeof bothThinking>>['windows']

  it.each([
    { from: 'dem Fenster des gesperrten Ordners', stop: (at: Windows) => app.stopFrom(at.locked), done: ok },
    { from: 'dem anderen Fenster', stop: (at: Windows) => app.stopFrom(at.free), done: ok },
    { from: 'dem Tray', stop: () => app.stopFromTray(free), done: true }
  ])('hält aus $from beide Ordner an, auch nach einem Neustart', async ({ stop, done }) => {
    const { windows, release } = await bothThinking()
    expect(await stop(windows)).toEqual(done)
    expect(app.turns.map(({ signal }) => signal.aborted)).toEqual([true, true])
    await release()
    for (const { root } of [locked, free]) {
      await app.paused(root)
      await app.ask(root)
    }
    await pause(200)
    expect(app.turns).toHaveLength(2)
    await restart()
    for (const { root } of [locked, free]) {
      app.open(root)
      await app.paused(root)
    }
    await pause(200)
    expect(app.turns).toEqual([])
    await app.delivery.configure(free.root, defaultDeliverySettings)
    await vi.waitFor(() => expect(app.turns.map(({ cwd }) => cwd)).toEqual([free.root]), later)
    await app.paused(locked.root)
  })

  describe.each([{ restarts: false }, { restarts: true }])('Neustart: $restarts', ({ restarts }) => {
    it.each([
      { from: 'dem Fenster, das selbst noch öffnet,', stop: (at: Windows) => app.stopFrom(at.locked), done: ok },
      { from: 'dem anderen Fenster', stop: (at: Windows) => app.stopFrom(at.free), done: ok },
      { from: 'dem Tray', stop: () => app.stopFromTray(free), done: true }
    ])('gilt aus $from auch für einen Ordner, der während des Commits erst öffnet', async ({ stop, done }) => {
      const release = await commit(locked)
      const windows = { locked: app.open(locked.root), free: app.open(free.root) }
      await app.opened(free.root)
      expect(await stop(windows)).toEqual(done)
      if (restarts) {
        await restart()
        app.open(locked.root)
        app.open(free.root)
      }
      await release()
      for (const { root } of [locked, free]) {
        await app.paused(root)
        await app.ask(root)
      }
      await pause(200)
      expect(app.turns).toEqual([])
      await app.delivery.configure(locked.root, defaultDeliverySettings)
      await vi.waitFor(() => expect(app.turns.map(({ cwd }) => cwd)).toEqual([locked.root]), later)
    })
  })

  it('erreicht mit „Stoppen“ und dem Ende einer Kette auch während eines Commits sofort die Zustellung', async () => {
    const page = app.open(locked.root)
    await app.opened(locked.root)
    await app.routes.call(inbox.deliveries, undefined, page)
    const release = await commit(locked)
    // Beides gibt es hier nicht; die Antwort kommt aus dem Journal des Ordners.
    const stop = app.routes.call(inbox.controlDelivery, { id: uid(6), action: 'stop' }, page)
    expect(await stop).toEqual({ reason: 'missing' })
    const end = app.routes.call(inbox.manageChain, { action: 'end', correlationId: uid(5) }, page)
    expect(await end).toEqual({ reason: 'invalid-transition' })
    // Was etwas beginnen lässt, wartet weiter auf den Stamm.
    const retry = app.routes.call(inbox.controlDelivery, { id: uid(6), action: 'retry' }, page)
    expect(await retry).toEqual(unavailable)
    await release()
  })

  it('nennt beim Senden, dass der Ordner gesperrt ist, und sendet danach (M2-25)', async () => {
    const page = app.open(locked.root)
    await app.opened(locked.root)
    const chat = {
      ...{ to: [SHIPPED_AGENT_ADDRESS], body: 'Hier?', kind: 'question' as const, mode: 'addressed' as const },
      ...{ expectsResponse: true, references: [], idempotencyKey: uid(7) }
    }
    const action = { kind: 'answer' as const, note: 'Ja' }
    const release = await commit(locked)
    expect(await app.routes.call(inbox.createChat, chat, page)).toEqual({ reason: 'locked' })
    expect(await app.routes.call(inbox.sendMessage, { ...chat, threadId: uid(8) }, page)).toEqual({ reason: 'locked' })
    const answer = app.routes.call(inbox.answerQuestion, { threadId: uid(8), messageId: uid(9), action }, page)
    expect(await answer).toEqual({ reason: 'locked' })
    // Ein anderer Ordner ist nicht gesperrt, und ein Fenster ohne Umgebung hat einen anderen Grund.
    expect(await app.routes.call(inbox.createChat, chat, fakePage(99))).toEqual(unavailable)
    await release()
    expect(await app.routes.call(inbox.createChat, chat, page)).toMatchObject(ok)
  })

  describe.each([
    { from: 'Fenster', stop: (page: WindowConnection) => app.stopFrom(page), failed: unavailable },
    { from: 'Tray', stop: () => app.stopFromTray(free), failed: false }
  ])('scheitert das Speichern, meldet es $from', ({ stop, failed }) => {
    it('für einen Ordner, der noch gesperrt ist', async () => {
      const release = await commit(locked)
      app.open(locked.root)
      const page = app.open(free.root)
      await app.opened(free.root)
      full = true
      expect(await stop(page)).toEqual(failed)
      await app.paused(free.root)
      await release()
      await app.paused(locked.root)
    })

    it('für einen offenen Ordner, dessen Journal nicht mehr schreibt; der andere ist angehalten', async () => {
      const { windows, release } = await bothThinking()
      broken.add(locked.root)
      expect(await stop(windows.free)).toEqual(failed)
      expect(app.turns.map(({ signal }) => signal.aborted)).toEqual([true, true])
      await app.paused(free.root)
      await release()
    })
  })
})
