import { it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { allowClose } from '@src/main/app/native-lifecycle'
import type { Page } from '@src/main/ports/page'

const page = (id: number): Page => ({
  id,
  isDestroyed: () => false,
  isCrashed: () => false,
  isLoading: () => false,
  send: vi.fn()
})
const environment = { path: absolutePath('/repo'), name: 'Repo' }
function setup(ids: number[]) {
  const root = environment.path
  const windows = {
    environmentOf: () => environment,
    environmentPages: () => ids.map((id) => ({ page: page(id), environment }))
  }
  const native = { runningCount: vi.fn(() => 1), stop: vi.fn(async () => {}) }
  const ask = vi.fn(async () => true)
  return { root, ask, native, run: () => allowClose(page(1), windows, native, 0, ask) }
}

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
