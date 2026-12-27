/** Der Checkout einer offenen Umgebung ohne Fenster (workflow-board/77): Es sieht immer genau einer nach. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCheckoutWatch } from '@src/main/git/checkout-watch'
import { absolutePath } from '@src/shared/brands'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { CLEAN, VERSION } from './worktree-watch-fakes'

const repo = absolutePath('/repo')
const files = {
  kind: async (path: string) => (/[\\/]\.git$/.test(path) ? ('directory' as const) : undefined),
  readText: async () => undefined
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const look = () => vi.advanceTimersByTimeAsync(10_000)

function setup() {
  const observers = new Set<number>()
  let made = 0
  const observer = {
    open() {
      const number = ++made
      observers.add(number)
      return { seen: vi.fn(), close: () => void observers.delete(number) }
    }
  }
  const status = vi.fn(() => CLEAN)
  const sources = { cli: fakeGitCli({ version: VERSION, status }), files }
  return { observers, status, checkouts: createCheckoutWatch(sources, observer) }
}

it('sieht ohne Fenster nach, bis die Umgebung schließt', async () => {
  const { observers, status, checkouts } = setup()
  const following = checkouts.follow(repo)
  await look()
  expect(status).toHaveBeenCalled()
  expect(observers.size).toBe(1)
  following.dispose()
  expect([observers.size, vi.getTimerCount()]).toEqual([0, 0])
})

it('zwei Abonnenten und die offene Umgebung teilen sich einen Wächter; wer später kommt, bekommt den Stand sofort', async () => {
  const { observers, checkouts } = setup()
  const following = checkouts.follow(repo)
  await look()
  const [first, second] = [vi.fn(), vi.fn()]
  const one = checkouts.follow(repo, first)
  const two = checkouts.follow(repo, second)
  expect(first.mock.calls).toEqual(second.mock.calls)
  expect(first).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ changes: 0 }))
  await look()
  expect([[...observers], vi.getTimerCount()]).toEqual([[1], 1])
  one.dispose()
  one.dispose()
  following.dispose()
  await look()
  expect([[...observers], vi.getTimerCount()]).toEqual([[1], 1])
  two.dispose()
  expect([observers.size, vi.getTimerCount()]).toEqual([0, 0])
})

it('ohne nutzbares Git startet er nichts weiter; nach einer Installation sieht er gleich nach', async () => {
  const status = vi.fn(() => CLEAN)
  const cli = fakeGitCli({ version: gitOutput('', 1), status })
  const checkouts = createCheckoutWatch({ cli, files })
  const seen = vi.fn()
  const following = checkouts.follow(repo, seen)
  await look()
  expect([seen.mock.calls, status.mock.calls, vi.getTimerCount()]).toEqual([[[null]], [], 0])
  cli.version = async () => VERSION
  checkouts.installationChanged()
  await look()
  expect(seen).toHaveBeenLastCalledWith(expect.objectContaining({ changes: 0 }))
  following.dispose()
})

it('mit dem Ende der Erweiterung sieht niemand mehr nach', async () => {
  const { observers, checkouts } = setup()
  checkouts.follow(repo)
  await look()
  checkouts.dispose()
  expect([observers.size, vi.getTimerCount()]).toEqual([0, 0])
})
