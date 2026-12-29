/** ADR 0054: Ein Entzug stoppt die Übergabe, ein zugestellter Auftrag darf nicht zum erneuten Senden verleiten. */
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { writeClient } from '@src/main/agent-api/device-write-client'
import { deviceStartHandlers, deviceStartOperations } from '@src/main/agent-api/devices/device-starts'
import { deviceWriteHandlers, deviceWriteOperations } from '@src/main/agent-api/devices/write-sessions'
import { absolutePath } from '@src/shared/brands'
import type { RemoteReceipt, RemoteStarted } from '@src/shared/remote'
import { deferred } from '@tests/support/deferred'
import { deviceStock, pairOne } from '@tests/support/device-stock'

const session = '7189ba6b-7a13-433b-82a2-62f88591cb3c'
const answer = {
  session,
  action: { id: session, sequence: 1, runId: 'Lauf', decision: 'approve', requestId: 'Frage', actionId: 'Antwort' }
}
const message = { session, sequence: 1, prompt: 'Hallo' }

async function setup() {
  const { devices } = deviceStock()
  await devices.start()
  const token = await pairOne(devices)
  const { id } = devices.recognize(token)!
  await devices.setRights(id, { control: true, start: true })
  const gate = createAgentApiGate({
    devices,
    operations: deviceWriteOperations,
    handlers: deviceWriteHandlers,
    access: { check: vi.fn() }
  })
  const waiting = deferred<void>()
  const proceed = deferred<void>()
  const delivered = deferred<void>()
  const reply = deferred<void>()
  const provider = vi.fn(() => delivered.resolve())
  const phone = gate.forDevice(token, {
    session: (key) => (key === session ? absolutePath('/a') : undefined),
    project: () => undefined,
    hasWindow: () => true,
    writer(_id, current, order) {
      // Vor dem Anbieterruf wird noch geprüft. Danach ist die Wirkung eingetreten, nur die Antwort steht aus.
      async function submit(valid: () => boolean): Promise<RemoteReceipt> {
        waiting.resolve()
        await proceed.promise
        if (!valid()) return { reason: 'gone' }
        provider()
        await reply.promise
        return { value: true }
      }
      return {
        act: () => submit(current),
        send: () => submit(order.valid),
        steer: async () => ({ reason: 'unsuited' }),
        read: async () => undefined,
        canSteer: () => false
      }
    }
  })
  return {
    answer: () => phone.call('sessions.answer', answer),
    send: () => phone.call('sessions.send', message),
    remove: () => devices.revoke(id),
    drop: (right: 'start' | 'control') => devices.setRights(id, { [right]: false }),
    provider,
    waiting: waiting.promise,
    proceed: proceed.resolve,
    delivered: delivered.promise,
    reply: reply.resolve
  }
}

it('ohne Zusatzrechte nimmt das Tor keine Antwort an', async () => {
  const phone = await setup()
  await phone.drop('control')
  expect(await phone.answer()).toEqual({ reason: 'no-access' })
  expect(phone.provider).not.toHaveBeenCalled()
})

it('vor Übergabe der Antwort stoppt der Verlust der Zusatzrechte den Auftrag', async () => {
  const phone = await setup()
  const result = phone.answer()
  await phone.waiting
  await phone.drop('control')
  phone.proceed()
  phone.reply()
  expect(await result).toEqual({ reason: 'access-revoked' })
  expect(phone.provider).not.toHaveBeenCalled()
})

it('die zugestellte Antwort bleibt nach Verlust der Zusatzrechte erfolgreich', async () => {
  const phone = await setup()
  const result = phone.answer()
  phone.proceed()
  await phone.delivered
  await phone.drop('control')
  phone.reply()
  expect(await result).toEqual({ ok: true, value: {} })
  expect(phone.provider).toHaveBeenCalledOnce()
  expect(await phone.answer()).toEqual({ reason: 'no-access' })
})

it('der Verlust des Startrechts hindert die Antwort nicht', async () => {
  const phone = await setup()
  const result = phone.answer()
  await phone.waiting
  await phone.drop('start')
  phone.proceed()
  phone.reply()
  expect(await result).toEqual({ ok: true, value: {} })
  expect(phone.provider).toHaveBeenCalledOnce()
})

it('zum Senden genügt die Kopplung, auch bei Verlust beider Zusatzrechte während des Auftrags', async () => {
  const phone = await setup()
  const result = phone.send()
  await phone.waiting
  await phone.drop('start')
  await phone.drop('control')
  phone.proceed()
  phone.reply()
  expect(await result).toEqual({ ok: true, value: {} })
  expect(phone.provider).toHaveBeenCalledOnce()
})

it.each(['vor', 'nach'] as const)('Entkopplung %s der Übergabe sperrt die Antwort auf sessions.send', async (when) => {
  const phone = await setup()
  const result = phone.send()
  await phone.waiting
  if (when === 'nach') {
    phone.proceed()
    await phone.delivered
  }
  await phone.remove()
  if (when === 'vor') phone.proceed()
  phone.reply()
  expect(await result).toEqual({ reason: 'access-revoked' })
  expect(phone.provider).toHaveBeenCalledTimes(when === 'vor' ? 0 : 1)
})

it.each(['abgelehnt nach Entzug', 'gestartet vor Entzug', 'abgelehnt mit Recht'] as const)(
  'wartender Start: %s',
  async (scenario) => {
    const { devices } = deviceStock()
    await devices.start()
    const token = await pairOne(devices)
    const { id } = devices.recognize(token)!
    await devices.setRights(id, { start: true })
    const gate = createAgentApiGate({
      devices,
      operations: deviceStartOperations,
      handlers: deviceStartHandlers,
      access: { check: vi.fn() }
    })
    const waiting = deferred<void>()
    const reply = deferred<RemoteStarted>()
    const phone = gate.forDevice(token, {
      session: () => undefined,
      project: () => absolutePath('/a'),
      hasWindow: () => true,
      starts: {
        worktree: vi.fn(),
        capabilities: vi.fn(),
        connection: vi.fn(),
        start: () => {
          waiting.resolve()
          return reply.promise
        }
      }
    })
    const result = phone.call('sessions.start', {
      project: crypto.randomUUID(),
      request: crypto.randomUUID(),
      kind: 'native',
      provider: 'test',
      model: 'test',
      effort: null,
      profile: 'read-only',
      folder: 'worktree',
      prompt: 'Hallo'
    })
    await waiting.promise
    if (scenario !== 'abgelehnt mit Recht') await devices.setRights(id, { start: false })
    const value: RemoteStarted =
      scenario === 'gestartet vor Entzug'
        ? { row: { id: session, title: 'Chat', kind: 'native', project: 'Repo', provider: 'test', status: 'free' } }
        : { reason: 'worktree', worktree: 'nicht-freigeben' }
    reply.resolve(value)
    expect(await result).toEqual(
      scenario === 'abgelehnt nach Entzug' ? { reason: 'access-revoked' } : { ok: true, value }
    )
  }
)

it.each(['sessions.send', 'sessions.steer'] as const)(
  '%s: meldet den Ablauf der Vormerkung sofort an Server und Protokoll, auch beim Rückfall vom Lenken',
  async (operation) => {
    const { devices } = deviceStock()
    await devices.start()
    const token = await pairOne(devices)
    const { id } = devices.recognize(token)!
    const record = vi.fn()
    const gate = createAgentApiGate({
      devices,
      deviceJournal: { record, seen: vi.fn(), read: vi.fn() },
      operations: deviceWriteOperations,
      handlers: deviceWriteHandlers,
      access: { check: vi.fn() }
    })
    const queued = deferred<() => void>()
    const reply = deferred<RemoteReceipt>()
    const phone = gate.forDevice(token, {
      sessionId: () => session,
      session: () => absolutePath('/a'),
      project: () => undefined,
      hasWindow: () => true,
      writer(_id, _current, order) {
        const submit = () => {
          queued.resolve(order.expired)
          return reply.promise
        }
        return { send: submit, steer: submit, act: vi.fn() }
      }
    })
    const expired = vi.fn()
    const result = writeClient(phone, () => operation).send(session, 'Danach', 1, () => true, expired)
    const expire = await queued.promise
    expect(expired).not.toHaveBeenCalled()
    expire()
    expect(expired).toHaveBeenCalledOnce()
    expect(record).toHaveBeenCalledWith(id, operation, session, 'expired')
    reply.resolve({ reason: 'gone' })
    expect(await result).toEqual({ reason: 'gone' })
    expect(record).toHaveBeenCalledOnce()
    expect(expired).toHaveBeenCalledOnce()
  }
)
