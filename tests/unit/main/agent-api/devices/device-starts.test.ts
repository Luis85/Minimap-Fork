/** Angebot und Start für das Gerät direkt am Tor (agenten-zugriff/61, E329). */
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { startClient } from '@src/main/agent-api/device-start-client'
import { deviceStartHandlers, deviceStartOperations } from '@src/main/agent-api/devices/device-starts'
import { projectHandlers } from '@src/main/agent-api/devices/project-handlers'
import { remoteProjectsOperation as remoteProjects } from '@src/shared/agent-api/operations/remote-projects'
import { absolutePath } from '@src/shared/brands'
import type { RemoteStart } from '@src/shared/remote'

function setup() {
  const project = crypto.randomUUID()
  const root = absolutePath('/repo')
  const order: RemoteStart = {
    project,
    request: crypto.randomUUID(),
    profile: 'approval',
    provider: 'cli',
    model: 'm',
    effort: null,
    folder: 'main',
    prompt: 'Weiter'
  }
  const projects = () => [{ id: project, name: 'Repo', path: root }]
  const provider = {
    id: 'cli',
    state: 'ready' as const,
    models: [{ id: 'm', efforts: [], defaultEffort: null }],
    profiles: ['read-only' as const, 'approval' as const],
    path: root
  }
  const starts = {
    projects,
    offer: vi.fn(),
    connection: vi.fn(async () => [provider]),
    capabilities: vi.fn(async () => [provider]),
    worktree: vi.fn(async () => true),
    shared: vi.fn(async () => false),
    start: vi.fn(async (_input: RemoteStart, authorized: () => boolean) => ({
      reason: authorized() ? ('busy' as const) : ('right' as const)
    }))
  }
  const targets = {
    project: (id: string) => (id === project ? root : undefined),
    session: () => root,
    hasWindow: () => true,
    allowed: vi.fn(async (_type: string, _id: string) => true),
    projects,
    starts
  }
  const gate = createAgentApiGate({
    operations: [remoteProjects, ...deviceStartOperations] as const,
    handlers: { ...projectHandlers(), ...deviceStartHandlers },
    devices: {
      recognize: (id) => ({ id, control: id === 'both', start: id !== 'paired' }),
      onChange: () => () => {}
    },
    access: { check: vi.fn() }
  })
  const connect = (id: string) => gate.forDevice(id, targets)
  return { connect, project, starts, targets, order }
}

it('nennt mit Kopplung nur die Projekte und fragt keinen Anbieter ab', async () => {
  const { connect, project, starts, order } = setup()
  const phone = connect('paired')
  expect(await startClient(phone).projects()).toEqual([{ id: project, name: 'Repo' }])
  for (const operation of ['providers.connection', 'providers.capabilities'])
    expect(await phone.call(operation, { project })).toEqual({ reason: 'no-access' })
  expect(await phone.call('sessions.start', { ...order, kind: 'native' })).toEqual({ reason: 'no-access' })
  for (const call of [starts.connection, starts.capabilities, starts.worktree, starts.start])
    expect(call).not.toHaveBeenCalled()
})

it('setzt das Angebot aus den drei Geräteansichten ohne Pfad oder direkten Aufruf zusammen', async () => {
  const { connect, project, starts } = setup()
  const client = startClient(connect('start'))
  expect(await client.projects()).toEqual([{ id: project, name: 'Repo', worktree: true }])
  expect(await client.offer(project)).toEqual({
    worktree: true,
    providers: [
      {
        id: 'cli',
        state: 'ready',
        models: [{ id: 'm', efforts: [], defaultEffort: null }],
        profiles: ['read-only', 'approval']
      }
    ]
  })
  expect(starts.offer).not.toHaveBeenCalled()
  expect(starts.connection).toHaveBeenCalledWith(project)
  expect(starts.capabilities).toHaveBeenCalledWith(project)
})

it.each(['read-only', 'approval', 'workspace', 'full'] as const)(
  'prüft das Startprofil %s bereits am Tor',
  async (profile) => {
    const { connect, order, starts } = setup()
    const result = await connect('start').call('sessions.start', { ...order, kind: 'native', profile })
    if (profile === 'workspace' || profile === 'full') {
      expect(result).toMatchObject({ reason: 'invalid-input' })
      expect(starts.start).not.toHaveBeenCalled()
    } else {
      expect(result).toHaveProperty('ok', true)
      expect(starts.start).toHaveBeenCalledWith(
        { ...order, profile },
        expect.any(Function),
        undefined,
        undefined,
        'start'
      )
    }
  }
)

it('übergibt Worktree, Pull Request und Vorlage mit derselben Operation und prüft die Vorlage vorab', async () => {
  const { connect, order, starts, targets } = setup()
  const source = { session: crypto.randomUUID(), parts: { ask: true, latest: false, files: false } }
  const client = startClient(connect('start'))
  for (const fields of [{ folder: 'worktree' as const }, { folder: { pull: crypto.randomUUID() } }, { source }]) {
    const input = { ...order, ...fields }
    expect(await client.start(input, () => true)).toEqual({ reason: 'busy' })
    expect(starts.start).toHaveBeenCalledWith(input, expect.any(Function), undefined, undefined, 'start')
  }
  targets.allowed.mockImplementation(async (type) => type !== 'session')
  expect(await client.start({ ...order, source }, () => true)).toEqual({ reason: 'no-history' })
  expect(starts.start).toHaveBeenCalledTimes(3)
})

it('bietet „Alles erlauben“ nur mit beiden Rechten an und beginnt auch nur dann damit', async () => {
  const { connect, order, project, starts } = setup()
  const providers = await starts.capabilities()
  starts.capabilities.mockResolvedValue([
    { ...providers[0]!, profiles: ['ask-first', 'allow-all'] as unknown as (typeof providers)[0]['profiles'] }
  ])
  const all = { ...order, profile: 'allow-all' as const }
  for (const [device, profiles, reason] of [
    ['start', ['ask-first'], 'right'],
    ['both', ['ask-first', 'allow-all'], 'busy']
  ] as const) {
    const client = startClient(connect(device))
    expect((await client.offer(project))?.providers[0]?.profiles).toEqual(profiles)
    expect(await client.start(all, () => true)).toEqual({ reason })
  }
  expect(starts.start).toHaveBeenCalledOnce()
})
