/** Vom echten Gerätebestand durch das Tor bis zum Dienst der gewählten Umgebung (agenten-zugriff/49). */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate } from '@src/main/agent-api'
import { gateWhileOn } from '@src/main/app/agent-api-parts'
import { createEnvironmentServices } from '@src/main/environment'
import type { PairedDevices } from '@src/main/ports/remote-control'
import type { CallerInEnvironment } from '@src/shared/agent-api/caller'
import { DEVICE_LIFETIME_MS } from '@src/shared/agent-api/devices'
import { absolutePath } from '@src/shared/brands'
import { echo } from '@tests/support/agent-api-example'
import { deviceStock, pairOne } from '@tests/support/device-stock'

const project = crypto.randomUUID()
const a = absolutePath('/a')
const b = absolutePath('/b')

function setup(devices: PairedDevices, token: string) {
  const read = { ...echo, id: 'sessions.read', input: v.strictObject({ session: v.string() }) } as const
  const pulls = { ...echo, id: 'pull-requests.list', input: v.strictObject({ project: v.string() }) } as const
  const open = [b]
  const released = vi.fn()
  const resolver = createEnvironmentServices<{ title: string }>({
    services: {
      title: {
        create: (root) => ({
          for: () => (root === a ? 'Alpha' : 'Beta'),
          dispose: () => released(root)
        })
      }
    },
    openEnvironments: () => open,
    extensionOn: () => true,
    pathPlatform: 'posix',
    log: { error: vi.fn() }
  })
  const environmentOpen = vi.fn(async () => false)
  const run = vi.fn(({ caller }: { caller: CallerInEnvironment }) =>
    resolver.use(
      'title',
      { caller, environment: caller.environment },
      async (said) => ({ ok: true, value: { said } }) as const
    )
  )
  const handler = { device: true, scope: callerScope, run } as const
  const gate = createAgentApiGate({
    devices,
    operations: [read, pulls] as const,
    handlers: { 'sessions.read': handler, 'pull-requests.list': handler },
    access: { check: vi.fn() },
    environmentOpen
  })
  const off = gateWhileOn(gate, { on: () => false, onChange: () => ({ dispose: vi.fn() }) })
  const phone = off.forDevice(token, {
    session: (id) => (id === 's1' ? a : id === 's2' ? b : undefined),
    project: (id) => (id === project ? b : undefined),
    hasWindow: (root) => open.includes(root)
  })
  return { phone, run, released, environmentOpen }
}

it('erreicht bei ausgeschaltetem MCP je Session und Projekt den richtigen Dienst, ohne Ordner zu öffnen', async () => {
  const { devices } = deviceStock()
  await devices.start()
  const { phone, environmentOpen, released } = setup(devices, await pairOne(devices))
  expect(await phone.call('sessions.read', { session: 's1', before: 1 })).toMatchObject({ value: { said: 'Alpha' } })
  expect(released).toHaveBeenCalledWith(a)
  expect(await phone.call('sessions.read', { session: 's2', before: 1 })).toMatchObject({ value: { said: 'Beta' } })
  expect(await phone.call('pull-requests.list', { project })).toMatchObject({ value: { said: 'Beta' } })
  expect(released).not.toHaveBeenCalledWith(b)
  expect(environmentOpen).not.toHaveBeenCalled()
})

it.each(['abgelaufen', 'widerrufen', 'ohne Journalzeile'])('weist das Token ab (%s)', async (reason) => {
  let time = 1_000
  const now = () => time
  const { devices, file } = deviceStock({ now })
  await devices.start()
  const token = await pairOne(devices)
  const stock = reason === 'ohne Journalzeile' ? deviceStock({ now, file }).devices : devices
  if (stock !== devices) await stock.start()
  const { phone, run } = setup(stock, token)
  if (reason === 'abgelaufen') time += DEVICE_LIFETIME_MS
  if (reason === 'widerrufen') await devices.revokeAll()
  expect(await phone.call('sessions.read', { session: 's1', before: 1 })).toEqual({ reason: 'no-caller' })
  expect(run).not.toHaveBeenCalled()
})
