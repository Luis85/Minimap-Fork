import { expect, it, vi } from 'vitest'
import { createAdmission } from '@src/main/agent-api/device-admission'
import { absolutePath } from '@src/shared/brands'
import type { RemoteStart } from '@src/shared/remote'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { deferred } from '@tests/support/deferred'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { shared, startable } from './computer'

it(
  'zählt auch nach einer Minute nur einen Start und richtet den Worktree genau einmal ein',
  { timeout: 30000 },
  async ({ onTestFinished }) => {
    const provider = fakeNativeProvider('wait')
    provider.capabilities = async () => ({ value: startable })
    const { chat, sources } = await shared({ provider })
    const project = (await chat.starts.projects())[0]!.id
    const order: RemoteStart = {
      project,
      request: crypto.randomUUID(),
      profile: 'ask-first',
      provider: 'fake',
      model: 'm',
      effort: null,
      folder: 'worktree',
      prompt: 'Baue den Export'
    }
    const setup = deferred<void>()
    const create = vi.fn(async () => {
      await setup.promise
      return { reason: 'setup' as const, branch: 'minimap/session-a' }
    })
    sources.start.worktrees.create = create
    const cleanups: (() => unknown)[] = []
    onTestFinished(async () => {
      setup.resolve()
      for (const clean of cleanups.reverse()) await clean()
    })
    const { call } = await pairedDevice(chat, cleanups, { start: true }, 20)
    for (let i = 0; i < 10; i++) expect((await call('/start', order)).status).toBe(202)
    async function start(input = order): Promise<unknown> {
      let reply = await call('/start', input)
      for (let i = 0; i < 10 && reply.status === 202; i++) reply = await call('/start', input)
      expect(reply.status).toBe(200)
      return JSON.parse(reply.data)
    }
    await vi.waitFor(() => expect(create).toHaveBeenCalledOnce())
    const now = performance.now.bind(performance)
    let offset = 61_000
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now() + offset)
    onTestFinished(() => {
      clock.mockRestore()
    })
    const fresh = () => start({ ...order, request: crypto.randomUUID(), model: 'unbekannt' })
    for (let i = 0; i < 6; i++) expect(await fresh()).toEqual({ reason: 'changed', step: 'checking' })
    expect(await fresh()).toEqual({ reason: 'busy' })
    // Auch mehr als hundert fertige Anfragen verdrängen die laufende Einrichtung nicht.
    for (let minute = 2; minute <= 18; minute++) {
      offset = minute * 61_000
      for (let i = 0; i < 6; i++) expect(await fresh()).toEqual({ reason: 'changed', step: 'checking' })
    }
    expect((await call('/start', order)).status).toBe(202)
    setup.resolve()
    const expected = { reason: 'setup', worktree: 'minimap/session-a' }
    expect(await start()).toEqual(expected)
    expect(await start()).toEqual(expected)
    expect(create).toHaveBeenCalledOnce()
  }
)

it('reserviert gleichzeitig eintreffende Starts vor dem ersten Ergebnis je Gerät und Projekt genau einmal', () => {
  const root = absolutePath('/repo')
  const targets = {
    project: (project: string) => (project === 'A' ? root : absolutePath('/other')),
    session: () => undefined,
    hasWindow: () => true
  }
  const devices = {
    recognize: (id: string) => ({ id, start: true, control: false }),
    onChange: () => () => {}
  }
  const admit = createAdmission(devices, () => 0)
  function reserve(request: string, project = 'A', token = 'Handy') {
    const pass = admit(token, targets, 'sessions.start', { request, kind: 'native', project })
    return !('reason' in pass) && pass.reserve()
  }
  const request = crypto.randomUUID()
  for (let i = 0; i < 10; i++) expect(reserve(request)).toBe(true)
  for (let i = 0; i < 5; i++) expect(reserve(crypto.randomUUID())).toBe(true)
  expect(reserve(request)).toBe(true)
  expect(reserve(request, 'B')).toBe(false)
  expect(reserve(request, 'A', 'Tablet')).toBe(true)
  expect(reserve(crypto.randomUUID())).toBe(false)
})
