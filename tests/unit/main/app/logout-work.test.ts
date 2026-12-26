/** Der Entscheid bei before-quit arbeitet ohne einen asynchronen Aufruf. */
import { afterEach, expect, it, vi } from 'vitest'
import { logoutWork } from '@src/main/app/logout-work'
import { createSessionRegister } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'

afterEach(() => vi.useRealTimers())
it('ein ruhendes Projekt lässt die Abmeldung durch, eine Änderung macht den bisherigen Stand ungültig', async () => {
  vi.useFakeTimers()
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  let scope = 'eins'
  const by = vi.fn(async (): Promise<'unsaved-changes' | undefined> => undefined)
  const work = logoutWork({ now: () => undefined, by }, book, () => scope)
  expect(work.reason()).toBe('not-checked')
  await vi.advanceTimersByTimeAsync(0)
  expect(work.reason()).toBeUndefined()
  scope = 'zwei'
  expect(work.reason()).toBe('not-checked')
  await vi.advanceTimersByTimeAsync(1000)
  expect(work.reason()).toBeUndefined()
  by.mockResolvedValue('unsaved-changes')
  const cwd = absolutePath('/a')
  book.start({ kind: 'native', holder: 'core', place: { cwd, environment: cwd }, provider: 'claude' })
  expect(work.reason()).toBe('not-checked')
  await vi.advanceTimersByTimeAsync(0)
  expect(work.reason()).toBe('unsaved-changes')
  work.dispose()
  const calls = by.mock.calls.length
  await vi.advanceTimersByTimeAsync(3000)
  expect(by).toHaveBeenCalledTimes(calls)
})
