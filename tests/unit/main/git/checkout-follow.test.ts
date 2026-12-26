/** Der Checkout einer offenen Umgebung ohne Fenster (workflow-board/77): Es sieht immer genau einer nach. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCheckoutWatch } from '@src/main/git/checkout-watch'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakeGitCli } from '@tests/fakes/git-cli'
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
  return { observers, status, sources, checkouts: createCheckoutWatch(observer) }
}

it('sieht ohne Fenster nach, bis die Umgebung schließt', async () => {
  const { observers, status, sources, checkouts } = setup()
  const following = checkouts.followEnvironment(repo, sources)
  await look()
  expect(status).toHaveBeenCalled()
  expect(observers.size).toBe(1)
  following.dispose()
  expect([observers.size, vi.getTimerCount()]).toEqual([0, 0])
})

it('zeigt ein Fenster den Checkout, sieht nur dieses nach; schließt es, übernimmt die Umgebung', async () => {
  const { observers, sources, checkouts } = setup()
  const { scopeOf, endScopeOf } = createConnectionScopes(vi.fn())
  const following = checkouts.followEnvironment(repo, sources)
  await look()
  const page = fakePage(1)
  checkouts.showGitCheckout(repo, page, scopeOf, sources)
  expect([...observers]).toEqual([2])
  await look()
  expect(vi.getTimerCount()).toBe(1)
  endScopeOf(page)
  expect([...observers]).toEqual([3])
  await look()
  expect(vi.getTimerCount()).toBe(1)
  following.dispose()
  expect([observers.size, vi.getTimerCount()]).toEqual([0, 0])
})

it('mit dem Ende der Erweiterung sieht niemand mehr nach', async () => {
  const { observers, sources, checkouts } = setup()
  checkouts.followEnvironment(repo, sources)
  await look()
  checkouts.dispose()
  expect([observers.size, vi.getTimerCount()]).toEqual([0, 0])
})
