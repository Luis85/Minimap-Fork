import { deferred } from '@tests/support/deferred'
import { afterEach, expect, it, vi } from 'vitest'
import { updateService } from '@src/main/updates'
import { readSettings } from '@src/shared/settings'
import { fakeUpdater, release } from '@tests/fakes/updater'

function setup(enabled = true, cached = false) {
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
  return { recovery, service, port, log, changed, automatic, prereleases }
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

it.each(['busy', 'unknown'])('meldet den voraussichtlichen Aufschub (%s) bereits vor dem Beenden', async (reason) => {
  const { service, port } = setup()
  port.windowsProcesses.mockResolvedValue(reason === 'busy' ? ['server.exe'] : undefined)
  expect(await service.check()).toEqual({ status: 'ready', release, deferred: reason })
})

it('aktualisiert den Aufschub vor der Anzeige ohne erneute Suche oder zweiten Download', async () => {
  const { service, port, changed } = setup()
  port.windowsProcesses.mockResolvedValueOnce(['server.exe'])
  expect(await service.check()).toMatchObject({ deferred: 'busy' })
  expect(await service.displayState()).toEqual({ status: 'ready', release })
  expect(changed).toHaveBeenLastCalledWith({ status: 'ready', release })
  port.windowsProcesses.mockResolvedValue(undefined)
  expect(await service.check()).toMatchObject({ deferred: 'unknown' })
  expect(port.check).toHaveBeenCalledOnce()
  expect(port.download).toHaveBeenCalledOnce()
})

it('holt eine verworfene Vorabversion nach verspäteter Prozessprüfung nicht zurück', async () => {
  const { service, port, prereleases } = setup()
  prereleases.mockReturnValue(true)
  port.check.mockResolvedValue({ value: { ...release, version: '1.0.0-beta.1' } })
  await service.check()
  port.windowsProcesses.mockResolvedValue(undefined)
  const pending = service.displayState()
  prereleases.mockReturnValue(false)
  service.channelChanged()
  expect(await pending).toEqual({ status: 'idle', checked: false })
})

it('liefert sofort den bekannten Stand und reicht eine gemeinsame Prozessmessung nach', async () => {
  const { port, service, changed } = setup()
  const ready = await service.check()
  const held = deferred<readonly string[]>()
  port.windowsProcesses.mockClear().mockReturnValue(held.promise)
  expect(service.snapshot()).toBe(ready)
  expect(service.snapshot()).toBe(ready)
  expect(port.windowsProcesses).toHaveBeenCalledOnce()
  held.resolve(['minimap.exe'])
  await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ status: 'ready', release, deferred: 'busy' }))
})

it('prüft beim Einschalten der Vorabversionen sofort, wenn die Automatik an ist', async () => {
  const { service, port, prereleases, automatic } = setup()
  prereleases.mockReturnValue(true)
  automatic.mockReturnValue(false)
  service.channelChanged()
  expect(port.check).not.toHaveBeenCalled()
  automatic.mockReturnValue(true)
  service.channelChanged()
  expect(port.check).toHaveBeenCalledExactlyOnceWith(true)
  await service.check()
})

it('holt den Kanalwechsel nach einer laufenden Prüfung der stabilen Version nach', async () => {
  const { service, port, prereleases } = setup()
  const first = deferred<{ value: null }>()
  port.check.mockReturnValueOnce(first.promise)
  const result = service.check()
  prereleases.mockReturnValue(true)
  service.channelChanged()
  first.resolve({ value: null })
  await result
  await vi.waitFor(() => expect(port.check.mock.calls).toEqual([[false], [true]]))
})
