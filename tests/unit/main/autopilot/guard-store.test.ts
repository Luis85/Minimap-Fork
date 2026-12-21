import { expect, it, vi } from 'vitest'
import { guardStore } from '@src/main/autopilot/guard-store'
import { world, ENV } from './watcher-world'

it('erkennt die Freigabe durch den Prozess ohne Fenster', () => {
  const { deps } = world()
  let locked = true
  const store = guardStore(
    deps.store,
    { busy: () => locked, acquire: () => !locked, release: vi.fn(), dispose: vi.fn() },
    (path) => path
  )
  const changed = vi.fn()
  vi.useFakeTimers()
  try {
    const stop = store.watch(ENV, changed)
    expect(store.busy(ENV)).toBe(true)
    expect(store.take(ENV)).toBe(false)
    locked = false
    vi.advanceTimersByTime(2000)
    expect(changed).toHaveBeenCalledTimes(2)
    expect(store.busy(ENV)).toBe(false)
    expect(store.take(ENV)).toBe(true)
    stop?.()
  } finally {
    vi.useRealTimers()
  }
})
