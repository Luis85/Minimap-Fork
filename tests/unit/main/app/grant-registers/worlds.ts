/**
 * Je Register ein Prüfstand über den echten Dateien (app-rahmen/143): `grant` erteilt etwas, wie der Besitzer es am Ende
 * bewirkt, `takesEffect` liest das Register neu und sagt, ob daraufhin wirklich etwas liefe oder durchkäme.
 */
import { join } from 'node:path'
import { vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { automationStore } from '@src/main/adapters/app-data/automation-store'
import { nodeClientTokenFile } from '@src/main/adapters/app-data/client-token-file'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { nodeMcpTokenFile } from '@src/main/adapters/mcp-http/token-file'
import { createClientTokens } from '@src/main/agent-api'
import { createInboxAccess, type InboxChannel } from '@src/main/agent-inbox/access'
import { composeMcpEndpoint, mcpTokenPath } from '@src/main/app/mcp-endpoint-parts'
import { createExtensionToolAnswers } from '@src/main/ipc/plugins/extension-tool-answers'
import { createToolsGateway } from '@src/main/ipc/plugins/extension-development/tools-gateway'
import type { AppFiles } from '@src/main/host'
import { stored } from '@src/main/ports/automation-store'
import type { PtyPort, PtySpawnRequest } from '@src/main/ports/pty'
import { createNativeAutomations } from '@src/main/sessions/native-automations'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { settingDefaults } from '@src/shared/settings'
import type { EffectPlan } from '@src/shared/workflows/effects'
import * as v from 'valibot'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeLocalToolHost } from '@tests/fakes/local-tool-host'
import { emptyToolServer, fakeMcpHttpHost } from '@tests/fakes/mcp-endpoint'
import { harness } from '../../workflows/triggers/trigger-harness'
import { GRANT_REGISTERS, INBOX_ID, type GrantRegisterName } from './registers'

interface RegisterWorld {
  grant(profile: string): Promise<void>
  takesEffect(profile: string): Promise<boolean>
}

const appData = (profile: string) => createAppData((file) => join(profile, file))
const silent = { info: () => {}, error: () => {} }

function given<T extends object>(result: T): Exclude<T, { reason: unknown }> {
  if ('reason' in result) throw new Error(String(result.reason))
  return result as Exclude<T, { reason: unknown }>
}

const moved = (environment: string) => ({
  ...{ environment, ticket: '.scratch/a/issues/01-a.md', from: 'backlog', to: 'done' }
})
const workflow = (profile: string, project: AbsolutePath) =>
  harness(profile, { kind: 'event', event: 'ticket.moved' }, undefined, undefined, project)

const workflowGrants = (project: AbsolutePath): RegisterWorld => {
  let plan: EffectPlan
  return {
    async grant(profile) {
      const world = workflow(profile, project)
      plan = await world.plan()
      const { id, version, file, permissions } = plan
      given(await world.monitor.grant({ kind: 'version', id, version, file, keys: permissions.map(({ key }) => key) }))
    },
    takesEffect: async (profile) => 'runId' in (await workflow(profile, project).monitor.start({ plan, values: {} }))
  }
}

const triggers = (project: AbsolutePath): RegisterWorld => ({
  async grant(profile) {
    given(await workflow(profile, project).activate())
  },
  async takesEffect(profile) {
    const { deliver, list } = workflow(profile, project)
    const before = list().length
    await deliver('ticket.moved', moved(project))
    return list().length > before
  }
})

/** Eine fällige Prüfung fragt nach ihrer Session; ohne lesbaren Bestand fragt niemand. */
const automations = (project: AbsolutePath): RegisterWorld => {
  const sessionId = '75cc9116-cc41-48df-a12e-8daf5cd164a1'
  const id = 'da2661d0-561c-4aaa-a734-02d03ee69b82'
  const config = { kind: 'tickets', minutes: 60, instruction: 'Test' }
  const job = { sessionId, id, revision: 1, next: 0, enabled: true, config }
  const row = v.parse(stored, {
    ...{ confirmed: true, root: project, cwd: project, folder: 'ordner', providerId: 'claude', accountId: 'user', job }
  })
  return {
    async grant(profile) {
      given(automationStore(appData(profile)).write(row, 0))
    },
    async takesEffect(profile) {
      const find = vi.fn(() => ({ reason: 'busy' }))
      const jobs = createNativeAutomations({
        sessions: { find } as unknown as Parameters<typeof createNativeAutomations>[0]['sessions'],
        store: automationStore(appData(profile)),
        active: () => true,
        ready: async () => ({ reason: 'unavailable' }),
        notify: () => {}
      })
      await jobs.tick()
      jobs.dispose()
      return find.mock.calls.length > 0
    }
  }
}

const extensionTools = (project: AbsolutePath): RegisterWorld => {
  const target = { id: 'zaehler', place: 'folder' } as const
  function gateway(profile: string) {
    const host = fakeLocalToolHost()
    const answers = createExtensionToolAnswers({
      userFolder: absolutePath(join(profile, 'extensions')),
      extensions: {
        list: async () => [{ ...target, state: { kind: 'ready' } }],
        readyManifests: () => []
      },
      supervisor: { failures: () => new Map(), refresh: async () => {}, forget: () => {} },
      developmentFolder: () => absolutePath(join(project, '.minimap', 'extensions', target.id)),
      platform: 'posix'
    })
    const extensionProfile = jsonExtensions(appData(profile), silent)
    const tools = createToolsGateway({ host, extensionProfile, answers, quitting: () => false, token: () => 'neu' })
    return { host, tools }
  }
  return {
    async grant(profile) {
      if (!(await gateway(profile).tools.start(project, target))) throw new Error('kein Grant')
    },
    async takesEffect(profile) {
      const { host, tools } = gateway(profile)
      await tools.resume(project)
      if (host.configs.size === 0) return false
      return !('reason' in (await host.connect().send({ token: 'neu', op: 'status' })))
    }
  }
}

/** Die Inbox des Projekts: Kanal und Koordinator nennen es, wie im Betrieb. */
const inbox = (project: AbsolutePath): RegisterWorld => {
  const channel: InboxChannel & { context: AbsolutePath } = {
    ...{ context: project },
    ...{ inboxId: INBOX_ID, connectionId: 'c1', principalId: 'p1', client: 'Bau', scope: ['read', 'send'] }
  }
  const rules = { provider: 'mailbox', role: 'manual', rights: channel.scope, targets: ['agent:pruefer'] } as const
  const scope = { actor: 'agent:bau', name: 'Bau', rights: ['read'], targets: ['agent:pruefer'] }
  const root = { context: project, root: project, id: INBOX_ID, checkout: null }
  const access = (profile: string) =>
    createInboxAccess(jsonInbox(appData(profile)), {
      run: async (_context, work) => work(root),
      resolve: async () => ({ value: root })
    })
  let generation = ''
  return {
    async grant(profile) {
      const asked = given(await access(profile).request(channel, scope, rules)).value
      const decided = given(
        await access(profile).review(project, () => true, { kind: 'always', generation: asked.generation })
      )
      generation = decided.value.grants[0]!.generation
    },
    takesEffect: async (profile) => 'value' in access(profile).authorize(channel, generation, rules, 'read')
  }
}

const clientTokens = (project: AbsolutePath): RegisterWorld => {
  let token = ''
  const { file } = GRANT_REGISTERS['Client-Tokens']
  async function tokens(profile: string) {
    const list = createClientTokens({
      file: nodeClientTokenFile(join(profile, file)),
      endAllOf: () => {},
      now: () => 1
    })
    await list.load()
    return list
  }
  return {
    async grant(profile) {
      token = given(await (await tokens(profile)).create('Codex', project)).token
    },
    takesEffect: async (profile) => (await tokens(profile)).recognize(token) !== undefined
  }
}

/** Der Endpunkt im Zusammenbau der App, mit dem Projekt als offener Umgebung und einem Terminal darin. */
const endpointToken = (project: AbsolutePath): RegisterWorld => {
  let token = ''
  function endpoint(profile: string) {
    const http = fakeMcpHttpHost()
    const spawned: PtySpawnRequest[] = []
    const rawPty = {
      spawn: (request: PtySpawnRequest) => (spawned.push(request), { onExit: () => undefined }),
      shutdown: () => {}
    } as unknown as PtyPort
    const appFiles = { file: (...parts: string[]) => absolutePath(join(profile, ...parts)) } as AppFiles
    const { mcpEndpoint: made, pty } = composeMcpEndpoint(
      {
        platform: { id: 'linux' },
        canonicalPath: async (path) => path,
        canonicalPathNow: (path) => path,
        pty: () => rawPty,
        mcpEndpoint: (files) => ({ http, tokenFile: nodeMcpTokenFile(mcpTokenPath(files)) })
      },
      { appFiles, log: { ...silent, warn: () => {}, debug: () => {} }, own: () => undefined },
      () => ({
        settings: { get: (key) => settingDefaults()[key] },
        broadcast: () => {},
        events: recordingEvents(),
        places: () => ({ environments: [project], rootsOf: () => [project] }),
        doorVariables: () => ({}),
        operationsIn: () => []
      })
    )
    /** Was ein Terminal im Projekt als Token bekommt. */
    const inTerminal = () => {
      pty.spawn({ file: 'sh', args: [], cwd: project, env: {}, cols: 80, rows: 24, tree: 'descendants' })
      return spawned.at(-1)?.env['MINIMAP_MCP_TOKEN']
    }
    return { http, made, inTerminal }
  }
  return {
    async grant(profile) {
      const { made } = endpoint(profile)
      given(await made.renewToken())
      token = given(await made.token()).token
    },
    async takesEffect(profile) {
      const { http, made, inTerminal } = endpoint(profile)
      made.mount('inbox', emptyToolServer())
      await made.start()
      const headers = { host: '127.0.0.1:47615', origin: undefined, authorization: `Bearer ${token}` }
      const admitted = 'server' in http.handlers()!.admit({ method: 'POST', path: '/mcp/inbox', ...headers })
      return admitted || inTerminal() === token
    }
  }
}

export const WORLDS: Readonly<Record<GrantRegisterName, (project: AbsolutePath) => RegisterWorld>> = {
  'Freigaben der Workflows': workflowGrants,
  'Auslöser der Workflows': triggers,
  'Automationen nativer Sessions': automations,
  'Werkzeuge der Erweiterungen': extensionTools,
  'Zugriffe der Inbox': inbox,
  'Client-Tokens': clientTokens,
  'Token des MCP-Endpunkts': endpointToken
}
