import { it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { allowClose, confirmHistory, finishNativeChats } from '@src/main/app/native-lifecycle'
import type { Page } from '@src/main/ports/page'

const page = (id: number): Page => ({
  id,
  isDestroyed: () => false,
  isCrashed: () => false,
  isLoading: () => false,
  send: vi.fn()
})
const environment = { path: absolutePath('/repo'), name: 'Repo' }
it('fragt nur beim Verlust ungesicherter Antworten und bleibt bei Abbruch offen', async () => {
  const message = vi.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(1)
  expect(await confirmHistory(null, { message }, true)).toBe(true)
  expect(message).not.toHaveBeenCalled()
  expect(await confirmHistory(null, { message }, false)).toBe(false)
  expect(message).toHaveBeenCalledWith(null, expect.objectContaining({ cancelId: 0, defaultId: 0 }))
  expect(await confirmHistory(null, { message }, false)).toBe(true)
})
it('prüft beim Beenden die erst während des Stopps eingetroffene Antwort', async () => {
  let saved = true
  const native = {
    stop: async () => {
      saved = false
    },
    flushHistory: () => saved
  }
  const message = vi.fn().mockResolvedValue(0)
  expect(await finishNativeChats(native, null, { message })).toBe(false)
  expect(message).toHaveBeenCalledOnce()
})
function setup(ids: number[], confirmSave?: () => Promise<boolean>) {
  const root = environment.path
  const windows = {
    environmentOf: () => environment,
    environmentPages: () => ids.map((id) => ({ page: page(id), environment }))
  }
  const native = { runningCount: vi.fn(() => 1), stop: vi.fn(async () => {}) }
  const ask = vi.fn(async () => true)
  return { root, ask, native, run: () => allowClose(page(1), windows, native, 0, ask, confirmSave) }
}

it('lässt das letzte Fenster bei ungesichertem Abschluss nach dem Stopp offen', async () => {
  const check = vi.fn(async () => false)
  const { run, native } = setup([1], check)
  const permission = await run()
  expect(check).not.toHaveBeenCalled()
  if (typeof permission !== 'object') throw Error('Stopp fehlt')
  expect(await permission.stop()).toBe(false)
  expect(native.stop).toHaveBeenCalledBefore(check)
  native.runningCount.mockReturnValue(0)
  expect(await run()).toBe(false)
})

it('lässt beim Schließen eines von zwei Fenstern den Auftrag weiterlaufen', async () => {
  const { run, ask, native } = setup([1, 2])
  expect(await run()).toBe(true)
  expect(ask).not.toHaveBeenCalled()
  expect(native.stop).not.toHaveBeenCalled()
})

it('beendet nur nach Bestätigung im letzten Fenster die Aufträge der eigenen Umgebung', async () => {
  const { run, ask, native, root } = setup([1])
  ask.mockResolvedValueOnce(false)
  expect(await run()).toBe(false)
  expect(native.stop).not.toHaveBeenCalled()
  const permission = await run()
  expect(permission).toBeTypeOf('object')
  expect(native.stop).not.toHaveBeenCalled()
  if (typeof permission === 'object') await permission.stop()
  expect(native.stop).toHaveBeenCalledExactlyOnceWith(root)
})

it('prüft vor dem Stopp erneut, ob inzwischen ein weiteres Fenster geöffnet wurde', async () => {
  const ids = [1]
  const { run, native } = setup(ids)
  const permission = await run()
  ids.push(2)
  if (typeof permission === 'object') await permission.stop()
  expect(native.stop).not.toHaveBeenCalled()
})
