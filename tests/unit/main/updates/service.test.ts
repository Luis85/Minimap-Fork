import { afterEach, expect, it, vi } from 'vitest'
import { updateService } from '@src/main/updates'
import { restartUpdate } from '@src/main/app/update-parts'
import { quitFlow, quitTimeouts } from '@src/main/app/quit-flow'
import { readSettings } from '@src/shared/settings'
import { fakeUpdater, release } from '@tests/fakes/updater'
import { fakeApp } from '../app/quit-flow.testutil'

function setup(enabled = true, cached = false, quiet = false) {
  const port = fakeUpdater()
  const recovery = vi.fn()
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const changed = vi.fn()
  const automatic = vi.fn(() => true)
  const prereleases = vi.fn(() => false)
  const service = updateService({
    updater: enabled ? { ...port, cached } : undefined,
    recovery,
    automatic,
    prereleases,
    changed,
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
  return { recovery, service, port, log, changed, automatic, prereleases, app, ask, flow }
}

afterEach(() => {
  vi.useRealTimers()
})

it('liest Häkchen und ersetzt ungültige Werte durch die Vorgaben', () => {
  expect(readSettings({ updateAutomatically: 1, updatePrereleases: 'ja' }).values).toMatchObject({
    updateAutomatically: true,
    updatePrereleases: false
  })
  expect(readSettings({ updateAutomatically: false, updatePrereleases: true }).values).toMatchObject({
    updateAutomatically: false,
    updatePrereleases: true
  })
})

it('prüft ohne Port nie, auch von Hand nicht', async () => {
  const { service, changed } = setup(false)
  service.schedule()
  expect(await service.check()).toEqual({ status: 'off' })
  expect(changed).not.toHaveBeenCalled()
})

it('prüft sofort, nach sechs Stunden und bei abgeschalteter Automatik nur von Hand', async () => {
  vi.useFakeTimers()
  const { service, port, automatic, prereleases } = setup()
  port.check.mockResolvedValue({ value: null })
  service.schedule()
  expect(port.check).toHaveBeenCalledWith(false)
  prereleases.mockReturnValue(true)
  const interval = 6 * 60 * 60 * 1000
  await vi.advanceTimersByTimeAsync(interval - 1)
  expect(port.check).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(port.check).toHaveBeenLastCalledWith(true)
  automatic.mockReturnValue(false)
  service.schedule()
  await vi.advanceTimersByTimeAsync(interval)
  expect(port.check).toHaveBeenCalledTimes(2)
  expect(await service.check()).toEqual({ status: 'idle', checked: true })
  expect(port.check).toHaveBeenCalledTimes(3)
  service.dispose()
})

it('unterscheidet stille Fehler, manuelle Wiederholung und ungültigen Download', async () => {
  const { service, port, log } = setup()
  port.check.mockResolvedValueOnce({ reason: 'offline' })
  expect(await service.check(false)).toEqual({ status: 'failed', reason: 'offline', manual: false })
  port.download.mockResolvedValueOnce({ reason: 'checksum' })
  const first = service.check(false)
  expect(service.check()).toBe(first)
  expect(await first).toEqual({ status: 'failed', reason: 'checksum', manual: true })
  expect(log.warn).toHaveBeenCalledTimes(2)
  await service.finish()
  expect(port.install).not.toHaveBeenCalled()
})

it('lädt im Hinweis-Modus nichts', async () => {
  const { port, service } = setup()
  port.check.mockResolvedValue({ value: { ...release, mode: 'notice' } })
  expect((await service.check()).status).toBe('notice')
  expect(port.download).not.toHaveBeenCalled()
})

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

it('verwirft eine fertige Vorabversion nach dem Wechsel auf stabile Releases', async () => {
  const { port, service, prereleases } = setup()
  prereleases.mockReturnValue(true)
  port.check.mockResolvedValueOnce({ value: { ...release, version: '0.3.0-beta.1' } })
  await service.check()
  prereleases.mockReturnValue(false)
  service.channelChanged()
  await service.finish()
  expect(port.install).not.toHaveBeenCalled()
  expect(await service.check()).toEqual({ status: 'ready', release })
})

it('verwirft eine Vorabversion auch bei Wechsel während des Ladens', async () => {
  const { port, service, prereleases } = setup()
  prereleases.mockReturnValue(true)
  port.check.mockResolvedValueOnce({ value: { ...release, version: '0.3.0-beta.1' } })
  port.download.mockImplementationOnce(async () => {
    prereleases.mockReturnValue(false)
    service.channelChanged()
    return { value: true }
  })
  expect(await service.check()).toEqual({ status: 'idle', checked: false })
  await service.finish()
  expect(port.install).not.toHaveBeenCalled()
})

it('prüft bei Automatik auch einen aufgeschobenen Download beim Start erneut', async () => {
  const { service, port } = setup(true, true)
  service.schedule()
  expect(port.check).toHaveBeenCalledOnce()
  expect(await service.check()).toEqual({ status: 'ready', release })
  expect(port.download).toHaveBeenCalledWith(release.version)
  service.dispose()
})
it('wartet ohne Automatik selbst mit Cache auf die Prüfung von Hand', async () => {
  const { service, port, automatic } = setup(true, true)
  automatic.mockReturnValue(false)
  service.schedule()
  expect(service.state()).toEqual({ status: 'cached' })
  await service.finish()
  expect(port.check).not.toHaveBeenCalled()
  expect(port.install).not.toHaveBeenCalled()
  expect(await service.check()).toEqual({ status: 'ready', release })
})
it('behält den ungeprüften Download offline als Hinweis', async () => {
  const { service, port } = setup(true, true)
  port.check.mockResolvedValue({ reason: 'offline' })
  expect(await service.check()).toEqual({ status: 'cached', reason: 'offline' })
  await service.finish()
  expect(port.install).not.toHaveBeenCalled()
})
it('verwendet nur die neuere Version aus dem Feed', async () => {
  const { service, port } = setup(true, true)
  const newer = { ...release, version: '0.3.0' }
  port.check.mockResolvedValue({ value: newer })
  expect(await service.check()).toEqual({ status: 'ready', release: newer })
  expect(port.download).toHaveBeenCalledWith(newer.version)
})

it('bleibt offen für ein normales Beenden, wenn Windows die Abmeldung nicht bestätigt', async () => {
  const { port, service, app } = setup(true, false, true)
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

it.each(['busy', 'unknown'])('meldet den voraussichtlichen Aufschub (%s) bereits vor dem Beenden', async (reason) => {
  const { service, port } = setup()
  port.windowsProcesses.mockResolvedValue(reason === 'busy' ? ['server.exe'] : undefined)
  expect(await service.check()).toEqual({ status: 'ready', release, deferred: reason })
})
