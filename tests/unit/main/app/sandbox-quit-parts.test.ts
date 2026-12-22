// sandbox-projekt/09: die Fenster einer behaltenen Sandbox schließen, bevor sie umzieht.
import { expect, it, vi } from 'vitest'
import { closeWindowsIn } from '@src/main/app/sandbox-quit-parts'

function setup(others: number, closes = true) {
  let environments = [
    { environment: { path: '/box' }, page: { pageId: 1 } },
    { environment: { path: '/box/tief' }, page: { pageId: 2 } }
  ]
  const calls: string[] = []
  const rest = Array.from({ length: others }, (_, index) => ({ pageId: 10 + index }))
  const windows = {
    showStartWindow: () => void calls.push('start'),
    updateStartWindow: vi.fn(),
    registry: {
      pages: () => [...environments.map(({ page }) => page), ...rest],
      pageShown: (pageId: number) => pageId !== 11,
      environmentPages: () => environments,
      focusedPage: () => null,
      closePage(pageId: number, permission: unknown) {
        calls.push(`zu ${pageId}`)
        expect(permission).toEqual({ transition })
        if (closes) setTimeout(() => (environments = environments.filter(({ page }) => page.pageId !== pageId)), 5)
      }
    }
  } as unknown as Parameters<typeof closeWindowsIn>[0]
  const transition = Symbol()
  return {
    calls,
    run: (showStart = false) =>
      closeWindowsIn(windows, (folder) => folder.startsWith('/box'), transition, { limitMs: 300, showStart })
  }
}

it('wartet, bis die Fenster zu sind; ist sonst keines da, kommt zuerst die Startseite, sonst endete die App', async () => {
  const alone = setup(0)
  expect(await alone.run()).toBe(true)
  expect(alone.calls).toEqual(['start', 'zu 1', 'zu 2'])
  const beside = setup(1)
  expect(await beside.run()).toBe(true)
  expect(beside.calls).toEqual(['zu 1', 'zu 2'])
  const asked = setup(1)
  expect(await asked.run(true)).toBe(true)
  expect(asked.calls).toEqual(['start', 'zu 1', 'zu 2'])
})

it('nennt ein Fenster, das offen bleibt', async () => {
  expect(await setup(1, false).run()).toBe(false)
})
