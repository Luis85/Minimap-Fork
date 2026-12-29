import { expect, it, vi } from 'vitest'
import { updateService } from '@src/main/updates'
import { restartUpdate } from '@src/main/app/update-parts'
import { quitFlow, quitTimeouts } from '@src/main/app/quit-flow'
import { fakeApp, pending } from './quit-flow.testutil'
import { fakeUpdater, release } from '@tests/fakes/updater'
function setup(quiet = false, prereleases = () => false) {
  const port = fakeUpdater()
  const recovery = vi.fn()
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const service = updateService({
    updater: port,
    recovery,
    automatic: () => true,
    prereleases,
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

it.each([
  { first: 'Neustart', then: 'Beenden', restart: false },
  { first: 'Beenden', then: 'Neustart', restart: true }
])('nach Abbruch von „$first“ gilt die zweite Antwort nur für „$then“', async ({ restart }) => {
  const { port, service, flow, ask, app } = setup()
  await service.check()
  const first = pending<boolean>()
  const second = pending<boolean>()
  ask.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
  if (restart) flow.request()
  service.requestRestart(flow.request)
  if (!restart) flow.request()
  expect(ask).toHaveBeenCalledOnce()
  expect(service.restarting()).toBe(true)
  first.resolve(false)
  await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(2))
  expect(service.restarting()).toBe(restart)
  expect(port.install).not.toHaveBeenCalled()
  second.resolve(true)
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(port.install).toHaveBeenCalledExactlyOnceWith(restart, expect.any(Function))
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
    expect(await restartUpdate(service, { message }, () => flow)()).toBe('cancelled')
    expect(message).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ detail: expect.stringContaining(name ?? ''), cancelId: 0 })
    )
    expect(service.restarting()).toBe(false)
    message.mockResolvedValue(1)
    expect(await restartUpdate(service, { message }, () => flow)()).toBe('accepted')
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
  const restart = restartUpdate(service, { message }, () => flow)
  expect(await Promise.all([restart(), restart()])).toEqual(['cancelled', 'pending'])
  expect(message).toHaveBeenCalledOnce()
  await restart()
  expect(message).toHaveBeenCalledTimes(2)
})

it.each(['Rückfrage', 'Beenden', 'Kanalwechsel'])(
  'zeigt nach der Prozessabfrage keine Neustartwarnung mehr bei %s',
  async (change) => {
    let beta = true
    const { port, service, flow, app, ask } = setup(change === 'Beenden', () => beta)
    port.check.mockResolvedValueOnce({ value: { ...release, version: '0.2.0-beta.1' } })
    await service.check()
    const processes = pending<string[]>()
    port.windowsProcesses.mockClear().mockReturnValueOnce(processes.promise)
    const message = vi.fn(async () => 1)
    const restart = restartUpdate(service, { message }, () => flow)()
    expect(port.windowsProcesses).toHaveBeenCalledOnce()

    const question = pending<boolean>()
    if (change === 'Kanalwechsel') {
      beta = false
      service.channelChanged()
      expect(service.state().status).toBe('idle')
    } else {
      ask.mockReturnValueOnce(question.promise)
      app.requestQuit()
      if (change === 'Rückfrage') expect(flow.isAsking()).toBe(true)
      else expect(flow.isQuitting()).toBe(true)
    }
    processes.resolve(['minimap.exe'])
    expect(await restart).toBe(change === 'Rückfrage' ? 'asking' : change === 'Beenden' ? 'quitting' : 'unavailable')
    question.resolve(false)
    expect(message).not.toHaveBeenCalled()
    expect(service.restarting()).toBe(false)
    if (change === 'Beenden') await vi.waitFor(() => expect(app.quitted()).toBe(true))
  }
)

it('erlaubt mit der Zusage zum normalen Beenden keinen später angefragten Neustart', async () => {
  const { port, service, flow, ask, app } = setup()
  await service.check()
  const first = pending<boolean>()
  ask.mockReturnValueOnce(first.promise)
  flow.request()
  service.requestRestart(flow.request)
  first.resolve(true)
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(ask).toHaveBeenCalledOnce()
  expect(port.install).toHaveBeenCalledExactlyOnceWith(false, expect.any(Function))
})

it('behält bei erneuter Rückfrage die Abmeldung bis zum endgültigen Beschluss bei', async () => {
  const { port, service, flow, ask, app } = setup()
  await service.check()
  const first = pending<boolean>()
  ask.mockReturnValueOnce(first.promise).mockResolvedValueOnce(true)
  app.passes('query-session-end')
  flow.request()
  first.resolve(false)
  await vi.waitFor(() => expect(app.quitted()).toBe(true))
  expect(ask).toHaveBeenCalledTimes(2)
  expect(port.install).not.toHaveBeenCalled()
})

it('meldet ein bereits offenes Beenden vor der Prozessprüfung und nach der Warnung', async () => {
  const { port, service, flow, app, ask } = setup()
  await service.check()
  const question = pending<boolean>()
  ask.mockReturnValueOnce(question.promise)
  port.windowsProcesses.mockClear().mockResolvedValue(['minimap.exe'])
  const message = vi.fn(async () => {
    app.requestQuit()
    return 1
  })
  const restart = restartUpdate(service, { message }, () => flow)
  expect(await restart()).toBe('asking')
  expect(await restart()).toBe('asking')
  expect(port.windowsProcesses).toHaveBeenCalledOnce()
  expect(message).toHaveBeenCalledOnce()
  expect(service.restarting()).toBe(false)
  question.resolve(false)
})

it('bestätigt keinen Neustart, den der Dienst bei einer Abmeldung nicht annimmt', async () => {
  const { service, flow } = setup()
  await service.check()
  service.sessionEnd(true)
  expect(await restartUpdate(service, { message: vi.fn() }, () => flow)()).toBe('quitting')
  expect(service.restarting()).toBe(false)
})
