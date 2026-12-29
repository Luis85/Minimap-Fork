// Wer Geräte ändern darf (agenten-zugriff/59, A23): nur der Nutzer am Fenster, auch auf der Startseite. Jeder andere
// Aufrufer bekommt am Tor `human-only`, gleich mit welcher Stufe, und am Bestand ändert sich nichts.
import { describe, expect, it, vi } from 'vitest'
import { createAccessRegister, createAgentApiGate, type RecognizedCaller } from '@src/main/agent-api'
import { deviceHandlers } from '@src/main/agent-api/devices/handlers'
import { holderOf } from '@src/shared/agent-api/caller'
import { recordingEvents } from '@tests/fakes/event-sink'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'
import { DEVICE_OPERATIONS, deviceStock, pairOne } from '@tests/support/device-stock'

const SWAPPED = 'AB:'.repeat(31) + 'AB'
const ownRun = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'r1' } } as const

async function setup() {
  const stock = deviceStock()
  await stock.devices.start()
  const token = await pairOne(stock.devices)
  // Ein unbekanntes Zertifikat neben einem Gerät: Es wartet auf den Besitzer.
  await stock.certificate.check({ fingerprint: SWAPPED, custom: false })
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const read = vi.fn(async (_id: string) => ({ seen: 60, acted: 40 }))
  const gate = createAgentApiGate({
    devices: stock.devices,
    operations: DEVICE_OPERATIONS,
    handlers: deviceHandlers({ deviceJournal: { read }, devices: stock.devices, remoteCertificate: stock.certificate }),
    access,
    // Eine Erweiterung, die alle unter `calls` nennt, mehr geht nicht.
    contributed: {
      callsOf: () => DEVICE_OPERATIONS.map(({ id }) => id),
      onChange: () => ({ dispose: () => {} })
    } as never,
    isOpen: () => true
  })
  const [device] = stock.devices.list()
  const calls = [
    { operation: 'devices.set-rights', input: { device: device!.id, control: true, start: true } },
    { operation: 'devices.revoke', input: { device: device!.id } },
    { operation: 'devices.revoke-all', input: {} },
    { operation: 'devices.accept-certificate', input: { fingerprint: SWAPPED } },
    { operation: 'devices.activity', input: { id: device!.id } }
  ]
  return { ...stock, read, access, gate, token, calls, id: device!.id }
}

describe.each<[string, RecognizedCaller]>([
  ['ein eigener Agent (minimap-agent)', ownAgent],
  ['ein eigener Lauf (minimap-agent)', ownRun],
  ['ein fremder Client (external)', codex]
])('%s', (_name, caller) => {
  it('mit „Steuern“ gibt und nimmt er keinem Gerät etwas', async () => {
    const { access, calls, certificate, devices, entries, gate, id, known, token } = await setup()
    access.grant(holderOf(caller), U, 'control', 'app')
    const before = entries.entries.length
    for (const { operation, input } of calls)
      expect(await gate.answer({ operation, caller, input }), operation).toEqual({ reason: 'human-only' })
    expect(devices.recognize(token)).toEqual({ id, control: false, start: false })
    expect(entries.entries).toHaveLength(before)
    expect([known.stored, certificate.waiting()?.fingerprint]).toEqual([undefined, SWAPPED])
  })
})

it('eine Erweiterung (plugin) erreicht sie auch dann nicht, wenn sie sie unter `calls` nennt', async () => {
  const { calls, devices, gate, token } = await setup()
  for (const { operation, input } of calls)
    for (const environment of [U, null])
      expect(await gate.forExtension('fremd').call(operation as never, input as never, { environment })).toEqual({
        reason: 'human-only'
      })
  expect(devices.recognize(token)).toMatchObject({ control: false, start: false })
})

it('ein Gerätetoken ersetzt kein Client-Token am normalen Eingang', async () => {
  const { calls, devices, gate, token } = await setup()
  for (const { operation, input } of calls)
    expect(await gate.answer({ operation, caller: { reason: 'no-caller' }, input })).toEqual({ reason: 'no-caller' })
  expect(devices.recognize(token)).toBeDefined()
})

it.each([
  ['im Fenster einer Umgebung', owner],
  ['auf der Startseite', { kind: 'owner' } as const]
])('der Nutzer %s gibt Rechte, entzieht sie und entfernt', async (_name, caller) => {
  const { calls, devices, gate, id, token } = await setup()
  const [setRights, revoke, revokeAll] = calls as [(typeof calls)[0], (typeof calls)[0], (typeof calls)[0]]
  const ask = (call: { operation: string; input: object }) => gate.forWindow.answer({ ...call, caller })
  expect(await ask(setRights)).toMatchObject({ ok: true, value: {} })
  expect(devices.recognize(token)).toEqual({ id, control: true, start: true })
  expect(await ask({ ...setRights, input: { device: id, start: false } })).toMatchObject({ ok: true })
  expect(devices.recognize(token)).toEqual({ id, control: true, start: false })
  expect(await ask(revoke)).toMatchObject({ ok: true })
  expect(await ask(revoke)).toEqual({ reason: 'not-found' })
  await pairOne(devices)
  expect(await ask(revokeAll)).toMatchObject({ ok: true })
  expect(devices.any()).toBe(false)
})

it('nur der Nutzer am Fenster übernimmt ein geändertes Zertifikat, und nur das wartende (agenten-zugriff/63)', async () => {
  const { entries, gate, known } = await setup()
  const operation = 'devices.accept-certificate'
  const accept = (fingerprint: string) =>
    gate.forWindow.answer({ operation, caller: { kind: 'owner' }, input: { fingerprint } })
  expect(await accept(SWAPPED.replace('AB', 'CD'))).toEqual({ reason: 'not-found' })
  expect(known.stored).toBeUndefined()
  expect(await accept(SWAPPED)).toMatchObject({ ok: true, value: {} })
  expect(known.stored).toBe(SWAPPED)
  expect(entries.entries.at(-1)).toMatchObject({ kind: 'certificate-confirmed', fingerprint: SWAPPED })
})

it('ohne Register gibt es kein Gerät', async () => {
  const gate = createAgentApiGate({
    operations: DEVICE_OPERATIONS,
    handlers: deviceHandlers({}),
    access: { check: vi.fn() as never }
  })
  const input = { device: crypto.randomUUID() }
  expect(
    await gate.forWindow.answer({ operation: 'devices.activity', caller: owner, input: { id: input.device } })
  ).toEqual({ reason: 'not-loaded' })
  for (const operation of ['devices.set-rights', 'devices.revoke'])
    expect(await gate.forWindow.answer({ operation, caller: owner, input })).toEqual({ reason: 'not-found' })
  expect(await gate.forWindow.answer({ operation: 'devices.revoke-all', caller: owner, input: {} })).toMatchObject({
    ok: true
  })
})

it('nur das Fenster liest die Aktivität, auch auf der Startseite und ohne offenen Ordner', async () => {
  const { gate, token, id, read } = await setup()
  const operation = 'devices.activity'
  const input = { id }
  const phone = gate.forDevice(token, { session: () => U, project: () => U, hasWindow: () => true })
  expect(await phone.call(operation, input)).toEqual({ reason: 'no-access' })
  expect(read).not.toHaveBeenCalled()
  for (const caller of [owner, { kind: 'owner' }] as const) {
    expect(await gate.forWindow.answer({ operation, caller, input })).toMatchObject({
      ok: true,
      value: { seen: 60, acted: 40 }
    })
    expect(read).toHaveBeenLastCalledWith(id)
  }
  expect(read).toHaveBeenCalledTimes(2)
})
