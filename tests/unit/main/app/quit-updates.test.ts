import { expect, it, vi } from 'vitest'
import { updateService } from '@src/main/updates'
import { restartUpdate } from '@src/main/app/update-parts'
import { quitFlow, quitTimeouts } from '@src/main/app/quit-flow'
import { fakeApp } from './quit-flow.testutil'
import { fakeUpdater } from '@tests/fakes/updater'
function setup(quiet = false) {
  const port = fakeUpdater()
  const recovery = vi.fn()
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const service = updateService({
    updater: port,
    recovery,
    automatic: () => true,
    prereleases: () => false,
    changed: vi.fn(),
    log
  })
  const app = fakeApp()
  const ask = vi.fn(async () => true)
  const flow = quitFlow(app.app, {
    ...quitTimeouts,
    ask,
    quiet: () => quiet,
    log,
    systemEnding: service.sessionEnd,
    steps: () => [{ name: 'updates.install', run: service.finish }]
  })
  return { recovery, service, port, app, ask, flow }
}

it('vergisst beim Abbruch den Neustart und installiert beim nächsten Beenden still', async () => {
  const { port, service, flow, ask, app } = setup()
  await service.check()
  expect(port.install).not.toHaveBeenCalled()
  ask.mockResolvedValueOnce(false)
  service.requestRestart(flow.request)
  await vi.waitFor(() => expect(service.restarting()).toBe(false))
  app.requestQuit()
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(port.install).toHaveBeenCalledWith(false, expect.any(Function))
})

it.each(['session-end', 'query-session-end'] as const)('installiert bei %s nicht', async (event) => {
  const { port, service, app } = setup()
  await service.check()
  app.passes(event)
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(port.install).not.toHaveBeenCalled()
})

it.each([['minimap-inbox.exe'], [undefined]])(
  'warnt vor dem Update bei laufenden oder unbekannten Prozessen (%s)',
  async (name) => {
    const { port, service, app, flow } = setup()
    await service.check()
    port.windowsProcesses.mockResolvedValue(name ? [name] : undefined)
    const message = vi.fn(async () => 0)
    await restartUpdate(service, { message }, flow)
    expect(message).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ detail: expect.stringContaining(name ?? ''), cancelId: 0 })
    )
    expect(service.restarting()).toBe(false)
    message.mockResolvedValue(1)
    await restartUpdate(service, { message }, flow)
    await vi.waitFor(() => expect(app.quitted()).toBe(true))
    expect(port.install).toHaveBeenCalledWith(true, expect.any(Function))
  }
)

it('erlaubt nach einer abgebrochenen Abmeldung wieder den Neustart', async () => {
  const { port, service, app, flow, ask } = setup()
  await service.check()
  ask.mockResolvedValueOnce(false)
  app.passes('query-session-end')
  await vi.waitFor(() => expect(flow.isAsking()).toBe(false))
  service.requestRestart(flow.request)
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(port.install).toHaveBeenCalledWith(true, expect.any(Function))
})

it('bleibt offen für ein normales Beenden, wenn Windows die Abmeldung nicht bestätigt', async () => {
  const { port, service, app } = setup(true)
  await service.check()
  expect(app.passes('query-session-end')).toBe(true)
  app.requestQuit()
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(port.install).toHaveBeenCalledWith(false, expect.any(Function))
})

it('startet bei gescheitertem ausdrücklichem Neustart die alte Version mit Grund', async () => {
  const { service, port, recovery, app, flow } = setup()
  port.install.mockResolvedValueOnce({ reason: 'checksum' })
  await service.check()
  service.requestRestart(flow.request)
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(recovery).toHaveBeenCalledWith('checksum')
})

it('lässt nur eine Neustartabfrage gleichzeitig zu und gibt sie nach Abbruch wieder frei', async () => {
  const { port, service, flow } = setup()
  await service.check()
  port.windowsProcesses.mockResolvedValue(['minimap.exe'])
  const message = vi.fn(async () => 0)
  await Promise.all([restartUpdate(service, { message }, flow), restartUpdate(service, { message }, flow)])
  expect(message).toHaveBeenCalledOnce()
  await restartUpdate(service, { message }, flow)
  expect(message).toHaveBeenCalledTimes(2)
})
