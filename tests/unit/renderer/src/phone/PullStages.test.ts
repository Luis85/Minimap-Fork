// Ein Pull Request öffnet aus Git, die Plattform kommt nach (remote-control/214).
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  computer.state.pulls = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

type View = RemotePullView['view']
const git: View = {
  description: 'Listen exportieren.',
  author: 'kim',
  assignees: [],
  branch: 'csv',
  base: 'main',
  tickets: { items: [{ name: 'export/04 CSV schreiben', state: 'Prüfen' }], total: 1 },
  files: {
    items: [{ path: 'src/export.ts', added: 1, removed: 1, patch: '@@ -1 +1 @@\n-alt\n+neu\n' }],
    total: 1,
    added: 1,
    removed: 1
  }
}
const checks: View['checks'] = [{ name: 'Lint', state: 'failed' }]
const comments: View['comments'] = { items: [{ author: 'alex', body: 'Bitte prüfen' }], total: 1 }

/** `full`: was der volle Stand nennt; ohne wartet der Rechner noch auf die Plattform. */
async function openPull(full?: Partial<View>, atOnce: Partial<RemotePullView> = {}) {
  const row = computer.addPull({ id: 'a', number: 12, title: 'CSV-Export', ci: 'failed' })
  computer.pullsAtOnce.set('a', { row, view: git, pending: true, ...atOnce })
  computer.pullViews.set('a', full ? { row, view: { ...git, ...full } } : 'pending')
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  const panel = () => page.get('[role="tabpanel"]').text()
  const arrive = async (view: Partial<View>) => {
    computer.pullViews.set('a', { row, view: { ...git, ...view } })
    await settle(3_000)
  }
  return { page, panel, arrive }
}

it('steht aus Git da, solange GitHub nicht antwortet; Prüfungen und Diskussion laden für sich', async () => {
  const { page, panel, arrive } = await openPull()
  expect(panel()).toMatch(/Prüfung fehlgeschlagen\s*Lädt ….*Listen exportieren.*export\/04 CSV schreiben.*csv → main/s)
  await click(page, 'Änderungen')
  expect(panel()).toContain('src/export.ts')
  for (const tab of ['Prüfungen', 'Diskussion']) {
    await click(page, tab)
    expect(panel()).toBe('Lädt …')
  }
  // Der gewählte Reiter bleibt, wenn der Rest kommt.
  await arrive({ checks, comments })
  expect(panel()).toContain('Bitte prüfen')
  await click(page, 'Prüfungen')
  expect(panel()).toContain('Lint')
  await page.get('.back').trigger('click')
  await settle()
  expect(page.find('[data-slot=pull-tabs]').exists()).toBe(false)
})

it('nennt in einem Satz, was fehlt, und lässt stehen, was da ist', async () => {
  const { page, panel, arrive } = await openPull({ checks, problem: 'unavailable' })
  expect(page.get('.view .notice').text()).toContain('Ohne Diskussion: Nicht verfügbar')
  await click(page, 'Prüfungen')
  expect(panel()).toContain('Lint')
  expect(panel()).not.toContain('Nicht verfügbar')
  await click(page, 'Diskussion')
  expect(panel()).toMatch(/^Nicht verfügbar\s*Erneut versuchen$/)
  await arrive({ checks, comments })
  await click(page, 'Erneut versuchen')
  expect(panel()).toContain('Bitte prüfen')
})

it.each([
  [{ ahead: 1 }, 'Auf dem Rechner liegt 1 Commit, der noch nicht auf GitHub ist'],
  [{ ahead: 2 }, 'Auf dem Rechner liegen 2 Commits, die noch nicht auf GitHub sind'],
  [
    { ahead: 0, rewritten: true as const },
    'Der Branch wurde auf GitHub umgeschrieben, auf dem Rechner liegt noch der alte Stand'
  ]
])('zeigt den Stand von GitHub und sagt ruhig, was der Rechner anders hat (%o)', async (apart, sentence) => {
  const { page, panel } = await openPull({ checks, comments, apart })
  expect(page.get('[data-slot=apart]').text()).toBe(sentence)
  await click(page, 'Änderungen')
  expect(panel()).toMatch(/^Auf dem Rechner|^Der Branch/)
  expect(panel()).toContain('src/export.ts')
  expect(panel()).not.toContain('Erneut versuchen')
  await click(page, 'Prüfungen')
  expect(panel()).toMatch(/^(?!.*GitHub).*Lint/s)
})

it('zeigt beim erneuten Öffnen den letzten Stand mit seinem Alter, bis der neue da ist', async () => {
  const { page, panel, arrive } = await openPull(undefined, {
    view: { ...git, checks: [{ name: 'Lint', state: 'passed' }], comments },
    agoMs: 300_000
  })
  expect(page.get('[data-slot=pull-state]').text()).toContain('vor 5 Min.')
  // Gemerkte Prüfungen gehen dem Stand der Liste nicht vor.
  expect(page.get('[data-slot=pull-state]').text()).toContain('Prüfung fehlgeschlagen')
  await click(page, 'Prüfungen')
  expect(panel()).toMatch(/Lint.*Bestanden/s)
  await arrive({ checks, comments })
  expect(panel()).toMatch(/Lint.*Fehlgeschlagen/s)
  expect(page.get('[data-slot=pull-state]').text()).not.toContain('vor 5 Min.')
})

it('schreibt die Nummer wie die Plattform', async () => {
  const row = computer.addPull({ id: 'b', number: 12, platform: 'azure-devops', title: 'Azure' })
  computer.pullViews.set('b', { row, view: git })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  expect(page.get('[data-slot=row]').text()).toMatch(/!12/)
  await open(page)
  expect(page.get('[data-slot=pull-state]').text()).toMatch(/^!12/)
})
