/**
 * Die Inbox und der mitgelieferte Agent, wie `minimap serve` sie zusammensetzt (remote-control/504): der echte Haupt-Teil
 * der Inbox im echten Behälter der Beiträge, dazu die Minimap-Agenten des Zusammenbaus, über echtem Git und echten
 * Dateien. Nachgebaut ist nur der Anbieter. Das Handy ruft wie dort die Fähigkeit `inbox-chats`.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, onTestFinished, vi } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { nodeGitFiles as plainGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as plainFiles } from '@src/main/adapters/node-files/text-files'
import { composeMinimapAgents } from '@src/main/app/minimap-agents-parts'
import { localEvents } from '@src/main/page/local-events'
import { readSettledCheckout } from '@src/main/git'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { mainPluginStarter } from '@src/main/ipc/plugins/define'
import { standaloneGitInbox } from '@src/main/ipc/plugins/git-inbox'
import { inboxMain } from '@src/main/ipc/plugins/inbox'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { AgentTurns } from '@src/main/ports/agent-provider'
import type { MinimapAgents } from '@src/main/ports/minimap-agents'
import type { TurnInput } from '@src/shared/agent-provider'
import { absolutePath } from '@src/shared/brands'
import type { ImplOf } from '@src/shared/capabilities'
import type { InboxMove } from '@src/shared/inbox-view'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryTokenFile } from '@tests/fakes/mcp-endpoint'
import { routeHarness } from '@tests/support/route-harness'
import { realGitRepo } from '../../../git/real-git'

type Decision = { kind: 'reply'; body: string } | { kind: 'delegate'; target: string; body: string }
interface SeenTurn {
  input: TurnInput
  signal: AbortSignal
  end(decision?: Decision): void
}

const who = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org']
const profileOf = (id: string, name: string, targets: string) =>
  `---\nschema_version: 2\nid: ${id}\nname: ${name}\nprovider: claude-code\nactivation: addressed\n` +
  `capability_profile: read-only\nallowed_targets: [${targets}]\n---\nPrüfe.\n`

/** Ein Projekt mit zwei Agenten, dem Prüfer und dem Bauer. */
export async function agentProject() {
  const git = await realGitRepo()
  const root = absolutePath(git.repo)
  const folder = join(root, '.minimap', 'agents')
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'pruefer.md'), profileOf('pruefer', 'Prüfer', 'human:owner, agent:bauer'))
  await writeFile(join(folder, 'bauer.md'), profileOf('bauer', 'Bauer', 'human:owner, agent:pruefer'))
  await git.git('add', '.')
  await git.git(...who, 'commit', '-m', 'Anfang')
  return {
    ...{ root, git: git.cli, inRepo: git.git },
    /** Eine zweite Arbeitskopie; sie teilt sich die Inbox mit dem Projekt. */
    async worktree() {
      const folder = join(root, '..', 'arbeitskopie')
      await git.git('worktree', 'add', '-b', 'arbeit', folder)
      return absolutePath(folder)
    }
  }
}

/** Zählt jeden Zugriff eines Ports und weiß, wann keiner mehr läuft. */
export function countedCalls() {
  const calls = new Map<string, number>()
  let running = 0
  function counted<T extends object>(port: T, label: string): T {
    return new Proxy(port, {
      get(target, key, receiver) {
        const member: unknown = Reflect.get(target, key, receiver)
        if (typeof member !== 'function') return member
        return (...args: unknown[]) => {
          const name = `${label}.${String(key)}`
          calls.set(name, (calls.get(name) ?? 0) + 1)
          const result: unknown = member.apply(target, args)
          if (!(result instanceof Promise)) return result
          running++
          return result.finally(() => running--)
        }
      }
    })
  }
  return {
    counted,
    calls,
    busy: () => running > 0,
    total: () => [...calls.values()].reduce((sum, count) => sum + count, 0),
    reset: () => calls.clear()
  }
}

/** Ein Prozess von Minimap über diesem Projekt; ein zweiter danach liest dieselben Journale. */
export async function minimapOver(
  { root, git: cli }: Awaited<ReturnType<typeof agentProject>>,
  reads?: ReturnType<typeof countedCalls>
) {
  const [files, gitFiles, git] = reads
    ? [reads.counted(plainFiles, 'files'), reads.counted(plainGitFiles, 'gitFiles'), reads.counted(cli, 'git')]
    : [plainFiles, plainGitFiles, cli]
  const turns: SeenTurn[] = []
  const provider: AgentTurns = {
    async *startTurn(input, signal) {
      const decision = await new Promise<Decision | undefined>((resolve) => {
        turns.push({ input, signal, end: (given = { kind: 'reply', body: 'Erledigt.' }) => resolve(given) })
        signal.addEventListener('abort', () => resolve(undefined), { once: true })
      })
      if (!decision) return void (yield { kind: 'failure', reason: 'canceled' })
      yield { kind: 'result', decision }
    }
  }
  const agentProvider = { id: 'claude', authStatus: async () => 'signed-in', turns: provider, sessions: {} }
  const userdata = (...names: string[]) => absolutePath(join(root, '..', 'userdata', ...names))
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
  const watcher = fakeFileWatcher()
  const events = localEvents(vi.fn())
  const contributions = createPluginContributions(log)
  const policy = {
    turns: (given: unknown) => given,
    turnStop: () => undefined,
    accountStop: () => undefined,
    automation: () => undefined
  }
  const accounts = { of: () => 'claude', hold: async () => undefined }
  const late: { agents?: MinimapAgents } = {}
  const core = {
    ports: {
      inboxHost: () => inboxHost(userdata),
      inboxJournal: () => inboxJournal(userdata),
      // Wie im Testbuild: Sonst wartet jede Nachricht 20 s auf weitere.
      inboxBundling: { quietMs: 50, longestMs: 200, count: 20, bytes: 20_000 }
    },
    ...{ policy, files, gitFiles, watcher, log, agentProvider, unattendedAccount: accounts },
    inboxProfile: jsonInbox(createAppData(userdata)),
    reviewProfile: {},
    appFiles: { file: userdata },
    git: {
      inbox: standaloneGitInbox(git),
      checkout: {
        async settled(start: string) {
          const head = await readSettledCheckout(start, gitFiles)
          return head ? { value: head } : ({ reason: 'unsettled' } as const)
        }
      }
    },
    platform: { id: process.platform },
    terminals: { isAttached: () => false, withBackgroundLease: async (_: unknown, work: () => unknown) => work() },
    scopes: createConnectionScopes(() => {}),
    registry: { focusedPage: () => undefined },
    // Unter `serve` gibt es kein Symbol im Statusbereich.
    tray: { available: () => false, refresh: () => undefined },
    prompts: { filled: catalogueTexts('de') },
    autopilotDecisions: { follow: () => ({ dispose: () => undefined }) },
    autopilotQuestions: { follow: () => ({ dispose: () => undefined }), list: () => [], runs: () => [] },
    get minimapAgents() {
      return late.agents
    }
  } as unknown as Parameters<typeof inboxMain.routes>[1]['core']
  const offered = new Map<string, object>()
  const capabilities = {
    add: (_id: string, name: string, impl: object) => (offered.set(name, impl), { dispose: () => undefined })
  }
  let scope: { dispose(): void } | undefined
  routeHarness((router) => {
    const started = mainPluginStarter([inboxMain], router, core, log, { contributions, capabilities }).start('inbox')
    scope = started?.ok ? started.scope : undefined
  })
  const own = composeMinimapAgents({
    ...{ files, log, contributions, events },
    key: memoryTokenFile('a'.repeat(64)),
    prompts: { filled: catalogueTexts('de') },
    server: () => undefined,
    tokenOfAgent: () => () => undefined,
    accounts: accounts as never,
    gitChecked: async () => undefined,
    loginChanged: [],
    agentOf: () => agentProvider as never,
    policy: policy as never,
    ownership: { reserve: () => ({ release: () => undefined }) } as never,
    gate: { answer: async () => ({ value: {}, text: 'Board' }) } as never
  })
  late.agents = own
  const chats = offered.get('inbox-chats') as ImplOf<'inbox-chats', 'main'>
  const profiles = offered.get('agent-profiles') as ImplOf<'agent-profiles', 'main'>

  let ended: Promise<void> | undefined
  const end = () =>
    (ended ??= (async () => {
      own.dispose()
      scope?.dispose()
      // Der Bereich schließt das Journal, ohne dass jemand darauf wartet.
      await new Promise((resolve) => setTimeout(resolve, 300))
    })())
  onTestFinished(end)

  /** Wie der echte Wächter: Neue Dateien sind gemeldet, sonst fände sie erst der Vollabgleich. */
  const seen = () => watcher.watches.forEach((watch) => watch.rescan())
  async function act(move: InboxMove, key: string = crypto.randomUUID(), from = root) {
    const done = await chats.act({ root: from, key, move })
    seen()
    return done
  }
  /** Der Nutzer schreibt vom Handy; das Ergebnis ist die Unterhaltung. */
  async function begin(to: string, body = 'Bitte nachsehen.', listeners: string[] = [], from = root): Promise<string> {
    const done = await act({ kind: 'begin', to, body, listeners }, undefined, from)
    if ('reason' in done) throw new Error(done.reason)
    return done.value.chat
  }
  async function read(chat: string) {
    const found = await chats.read({ root, id: chat })
    if ('reason' in found) throw new Error(found.reason)
    return found.value
  }
  const later = { timeout: 15_000, interval: 50 }
  return {
    ...{ turns, act, begin, read, seen, end, chats, log },
    /** Der Ordner ist offen, ohne Fenster. */
    serve: (folder = root) => contributions.environmentOpened(folder),
    /** Ein Fenster zeigt ihn dazu, wie in der App. */
    window: () => contributions.windowOpened(root),
    /** Der Stand der Aufträge, wie ihn das Handy zeigt. */
    shows: (chat: string, orders: object[]) =>
      vi.waitFor(async () => {
        seen()
        expect((await read(chat)).orders).toMatchObject(orders)
      }, later),
    started: (count: number) => vi.waitFor(() => expect(turns).toHaveLength(count), later),
    /** Die Texte der Unterhaltung mit ihrem Absender. */
    says: (chat: string, letters: object[]) =>
      vi.waitFor(async () => {
        seen()
        expect((await read(chat)).messages).toMatchObject(letters)
      }, later),
    /** Der Nutzer gibt die Rollen des Projekts frei, wie auf der Seite der Agenten. */
    async approve(...ids: string[]) {
      for (const id of ids) {
        const found = await profiles.read({ root, id })
        const token = 'value' in found ? found.value.review?.token : undefined
        if (token) expect(await profiles.approve({ root, id, token })).toEqual({ value: true })
      }
    }
  }
}
export type Minimap = Awaited<ReturnType<typeof minimapOver>>
