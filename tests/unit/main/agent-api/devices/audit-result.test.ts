/** Das Gerät erhält nach dem Entzug nichts mehr. Der Besitzer sieht die tatsächliche Wirkung. */
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { deviceStartHandlers, deviceStartOperations } from '@src/main/agent-api/devices/device-starts'
import { deviceWriteHandlers, deviceWriteOperations } from '@src/main/agent-api/devices/write-sessions'
import { absolutePath } from '@src/shared/brands'
import type { RemoteReceipt, RemoteStarted } from '@src/shared/remote'
import { deferred } from '@tests/support/deferred'
import { deviceStock, pairOne } from '@tests/support/device-stock'

const session = crypto.randomUUID()
const input = {
  project: crypto.randomUUID(),
  request: crypto.randomUUID(),
  kind: 'native',
  provider: 'test',
  model: 'm',
  effort: null,
  profile: 'read-only',
  folder: 'main',
  prompt: 'Auftrag'
}
const started: RemoteStarted = {
  row: { id: session, title: 'Chat', kind: 'native', project: 'Repo', provider: 'test', status: 'free' }
}

async function setup() {
  const { devices } = deviceStock()
  await devices.start()
  const record = vi.fn()
  const gate = createAgentApiGate({
    devices,
    deviceJournal: { record, read: vi.fn(), seen: vi.fn() },
    operations: [...deviceWriteOperations, ...deviceStartOperations] as const,
    handlers: { ...deviceWriteHandlers, ...deviceStartHandlers },
    access: { check: vi.fn() }
  })
  async function pair(name: string) {
    const token = await pairOne(devices, name)
    const { id } = devices.recognize(token)!
    await devices.setRights(id, { start: true })
    const reply = deferred<RemoteStarted>()
    const receipt = deferred<RemoteReceipt>()
    const start = vi.fn(() => reply.promise)
    const send = vi.fn(() => receipt.promise)
    const allowed = vi.fn(async (_kind: 'session' | 'project') => true)
    const sessionId = vi.fn((_row: string): string | undefined => session)
    const targets = {
      allowed,
      project: () => absolutePath('/repo'),
      session: () => absolutePath('/repo'),
      sessionId,
      hasWindow: () => true,
      starts: { start, capabilities: vi.fn(), connection: vi.fn(), worktree: vi.fn(), shared: vi.fn() },
      writer: () => ({ send, steer: vi.fn(), act: vi.fn() })
    }
    const connect = () => gate.forDevice(token, targets)
    return {
      id,
      sessionId,
      start,
      send,
      reply,
      receipt,
      allowed,
      continueChat: () =>
        connect().call('sessions.start', {
          ...input,
          source: { session, parts: { ask: true, latest: true, files: true } }
        }),
      begin: (project = input.project) => connect().call('sessions.start', { ...input, project }),
      prompt: () => connect().call('sessions.send', { session, sequence: 1, prompt: 'Text' }),
      revoke: () => devices.revoke(id),
      allow: (allowed: boolean) => devices.setRights(id, { start: allowed })
    }
  }
  return { pair, record }
}

it('schreibt für parallele und spätere Nachfragen je Gerät nur eine Zeile mit dem Endergebnis', async () => {
  const { pair, record } = await setup()
  const one = await pair('Handy')
  const two = await pair('Tablet')
  const pending = [one.begin(), one.begin(), two.begin()]
  await vi.waitFor(() => expect(one.start).toHaveBeenCalledTimes(2))
  expect(record).not.toHaveBeenCalled()
  one.reply.resolve(started)
  two.reply.resolve({ reason: 'setup', worktree: 'intern' })
  await Promise.all(pending)
  await one.begin()
  await two.begin()
  expect(record).toHaveBeenCalledTimes(2)
  expect(record).toHaveBeenCalledWith(one.id, 'sessions.start', session, 'ok')
  expect(record).toHaveBeenCalledWith(two.id, 'sessions.start', undefined, 'setup')
})

it('eine abgewiesene Nachfrage überholt den laufenden Start nicht', async () => {
  const { pair, record } = await setup()
  const phone = await pair('Handy')
  const pending = phone.begin()
  await vi.waitFor(() => expect(phone.start).toHaveBeenCalledOnce())
  await phone.allow(false)
  expect(await phone.begin()).toEqual({ reason: 'no-access' })
  expect(record).not.toHaveBeenCalled()
  phone.reply.resolve({ reason: 'worktree', worktree: 'intern' })
  expect(await pending).toEqual({ reason: 'access-revoked' })
  expect(record.mock.calls).toEqual([[phone.id, 'sessions.start', undefined, 'worktree']])
})

it.each(['sessions.send', 'sessions.start'])(
  '%s: Entkopplung nach Übergabe ändert nur die Antwort',
  async (operation) => {
    const { pair, record } = await setup()
    const phone = await pair('Handy')
    const start = operation === 'sessions.start'
    const pending = start ? phone.begin() : phone.prompt()
    await vi.waitFor(() => expect(start ? phone.start : phone.send).toHaveBeenCalledOnce())
    await phone.revoke()
    phone.reply.resolve(started)
    phone.receipt.resolve({ value: true })
    expect(await pending).toEqual({ reason: 'access-revoked' })
    expect(record.mock.calls).toEqual([[phone.id, operation, session, 'ok']])
  }
)

it('eine Ablehnung kann den später zugelassenen Start mit derselben Kennung nicht verbergen', async () => {
  const { pair, record } = await setup()
  const phone = await pair('Handy')
  await phone.allow(false)
  expect(await phone.begin()).toEqual({ reason: 'no-access' })
  await phone.allow(true)
  phone.reply.resolve(started)
  await phone.begin()
  await phone.begin()
  expect(record.mock.calls).toEqual([
    [phone.id, 'sessions.start', undefined, 'no-access'],
    [phone.id, 'sessions.start', session, 'ok']
  ])
})

it.each(['ok', 'worktree'])('eine Nachfrage ohne erlaubte Quelle überholt den Start nicht (%s)', async (result) => {
  const { pair, record } = await setup()
  const phone = await pair('Handy')
  const pending = phone.continueChat()
  await vi.waitFor(() => expect(phone.start).toHaveBeenCalledOnce())
  phone.allowed.mockImplementation(async (kind) => kind !== 'session')
  expect(await phone.continueChat()).toEqual({ ok: true, value: { reason: 'no-history' } })
  expect(record).not.toHaveBeenCalled()
  phone.reply.resolve(result === 'ok' ? started : { reason: 'worktree', worktree: 'intern' })
  await pending
  expect(record.mock.calls).toEqual([[phone.id, 'sessions.start', result === 'ok' ? session : undefined, result]])
})

it('die fachliche Ablehnung zählt auch vor der späteren Ablehnung am Tor', async () => {
  const { pair, record } = await setup()
  const phone = await pair('Handy')
  const pending = phone.begin()
  await vi.waitFor(() => expect(phone.start).toHaveBeenCalledOnce())
  const check = deferred<boolean>()
  phone.allowed.mockImplementationOnce(() => check.promise)
  const lookup = phone.begin()
  phone.reply.resolve({ reason: 'worktree', worktree: 'intern' })
  await pending
  check.resolve(false)
  expect(await lookup).toEqual({ reason: 'outside-scope' })
  expect(record.mock.calls).toEqual([[phone.id, 'sessions.start', undefined, 'worktree']])
})

function created(row: string): RemoteStarted {
  return { row: { id: row, title: 'Chat', kind: 'native', project: 'Repo', provider: 'test', status: 'free' } }
}

it('merkt je request die dauerhafte Session auch über das erneute Freigeben hinweg', async () => {
  const { pair, record } = await setup()
  const phone = await pair('Handy')
  const other = crypto.randomUUID()
  const alias = crypto.randomUUID()
  phone.sessionId.mockImplementation((row) => (row === other ? other : session))
  phone.reply.resolve(started)
  await phone.begin()
  await phone.allow(false)
  await phone.allow(true)
  phone.start.mockResolvedValueOnce(created(alias))
  await phone.begin()
  expect(record).toHaveBeenCalledOnce()
  const project = crypto.randomUUID()
  phone.start.mockResolvedValue(created(other))
  await Promise.all([phone.begin(project), phone.begin(project)])
  phone.start.mockResolvedValue(started)
  await phone.begin()
  expect(record.mock.calls).toEqual([
    [phone.id, 'sessions.start', session, 'ok'],
    [phone.id, 'sessions.start', other, 'ok']
  ])
})

it('beide Erfolge paralleler Starts mit gleicher request erscheinen je Session genau einmal', async () => {
  const { pair, record } = await setup()
  const phone = await pair('Handy')
  const other = crypto.randomUUID()
  phone.sessionId.mockImplementation((row) => row)
  const pending = phone.begin()
  await vi.waitFor(() => expect(phone.start).toHaveBeenCalledOnce())
  phone.start.mockResolvedValue(created(other))
  const project = crypto.randomUUID()
  await Promise.all([phone.begin(project), phone.begin(project)])
  expect(record.mock.calls).toEqual([[phone.id, 'sessions.start', other, 'ok']])
  phone.reply.resolve(started)
  await pending
  expect(record.mock.calls).toEqual([
    [phone.id, 'sessions.start', other, 'ok'],
    [phone.id, 'sessions.start', session, 'ok']
  ])
})
