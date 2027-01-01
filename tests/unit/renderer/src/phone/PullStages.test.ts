// Ein Pull Request öffnet aus Git, die Plattform kommt nach (remote-control/214).
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { remoteItems } from '@src/shared/remote'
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
  expect(panel()).toMatch(/Prüfung fehlgeschlagen\s*Lädt ….*csv → main.*0 von 1 gebaut.*Listen exportieren/s)
  await click(page, 'Änderungen')
  expect(panel()).toContain('src/export.ts')
  for (const [tab, sentence] of [
    ['Prüfungen', 'Prüfungen kommen von GitHub'],
    ['Diskussion', 'Kommentare kommen von GitHub']
  ] as const) {
    await click(page, tab)
    expect(panel()).toBe(sentence)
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

it('zeigt neue Tickets und Beschreibung vom Rechner von selbst und lässt stehen, was GitHub nannte', async () => {
  const fetch = vi.fn(computer.fetch)
  vi.stubGlobal('fetch', fetch)
  const { page, panel } = await openPull({ checks, comments })
  const asked = () => fetch.mock.calls.filter(([path]) => String(path).includes(remoteItems.pull)).length
  const before = asked()
  const row = { ...computer.pullsAtOnce.get('a') } as RemotePullView
  const tickets = { items: [{ name: 'export/04 CSV schreiben', state: 'Fertig' }], total: 1 }
  computer.pullsAtOnce.set('a', { ...row, view: { ...git, description: 'Neu beschrieben.', tickets } })
  await click(page, 'Fortschritt0 von 1 gebaut')
  await settle(15_000)
  expect(panel()).toMatch(/export\/04 CSV schreiben\s*Fertig.*Neu beschrieben/s)
  // Fällt der Rechner kurz aus, bleibt alles stehen.
  computer.pullsAtOnce.delete('a')
  await settle(15_000)
  expect(panel()).toContain('Neu beschrieben.')
  await click(page, 'Prüfungen')
  expect(panel()).toContain('Lint')
  await click(page, 'Diskussion')
  expect(panel()).toContain('Bitte prüfen')
  // Dafür fragt niemand die Plattform.
  expect(asked()).toBe(before)
})

it('nennt in einem Satz, was fehlt, und lässt stehen, was da ist', async () => {
  const { page, panel, arrive } = await openPull({ checks, problem: 'unavailable' })
  expect(page.get('[data-slot=details]').text()).toMatch(/Nicht verfügbar\s*Erneut$/)
  expect(panel()).toContain('Listen exportieren.')
  await click(page, 'Prüfungen')
  expect(panel()).toContain('Lint')
  expect(panel()).not.toContain('Nicht verfügbar')
  await click(page, 'Diskussion')
  expect(panel()).toMatch(/^Nicht verfügbar\s*Erneut$/)
  await arrive({ checks, comments })
  await click(page, 'Erneut')
  expect(panel()).toContain('Bitte prüfen')
})

it.each([
  [{ ahead: 1 }, 'Auf dem Rechner liegt 1 Commit, der noch nicht auf GitHub ist'],
  [{ ahead: 2 }, 'Auf dem Rechner liegen 2 Commits, die noch nicht auf GitHub sind'],
  [
    { ahead: 0, rewritten: true as const },
    'Der Branch wurde auf GitHub umgeschrieben, auf dem Rechner liegt noch der alte Stand'
  ],
  [{ ahead: 0, further: true as const }, 'GitHub ist weiter als dieser Rechner']
])('zeigt den Stand von GitHub und sagt ruhig, was der Rechner anders hat (%o)', async (apart, sentence) => {
  const { page, panel } = await openPull({ checks, comments, apart })
  expect(page.get('[data-slot=apart]').text()).toBe(sentence)
  await click(page, 'Änderungen')
  expect(panel()).toMatch(/^Auf dem Rechner|^Der Branch|^GitHub ist weiter/)
  expect(panel()).toContain('src/export.ts')
  expect(panel()).not.toContain('Erneut versuchen')
  await click(page, 'Prüfungen')
  expect(panel()).toMatch(/^Aktualisiert(?!.*GitHub).*Lint/s)
})

it('zeigt beim erneuten Öffnen den letzten Stand mit seinem Alter, bis der neue da ist', async () => {
  const { page, panel, arrive } = await openPull(undefined, {
    view: { ...git, checks: [{ name: 'Lint', state: 'passed' }], comments },
    agoMs: 300_000
  })
  expect(page.get('[data-slot=part-state]').text()).toMatch(/^Stand: vor 5 Min\.\s*Neues kommt von GitHub$/)
  // Gemerkte Prüfungen gehen dem Stand der Liste nicht vor.
  expect(page.get('[data-slot=pull-state]').text()).toContain('Prüfung fehlgeschlagen')
  await click(page, 'Prüfungen')
  expect(panel()).toMatch(/Lint.*Bestanden/s)
  await arrive({ checks, comments })
  expect(panel()).toMatch(/Lint.*Fehlgeschlagen/s)
  expect(page.get('[data-slot=part-state]').text()).toBe('Aktualisiert')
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

it('behält den Platz der roten Prüfungen, wenn die Plattform ausfällt', async () => {
  const { page, arrive } = await openPull()
  const failed = () => page.get('[data-slot=note]').text()
  expect(failed()).toMatch(/Prüfung fehlgeschlagen\s*Lädt …/)
  await arrive({ problem: 'offline' })
  expect(failed()).toMatch(/Prüfung fehlgeschlagen\s*Kein Stand der Plattform/)
  await arrive({ checks: [{ name: 'Lint', state: 'passed' }] })
  await click(page, 'Erneut')
  expect(page.find('[data-slot=note]').exists()).toBe(false)
})

it('fragt von selbst nach, wenn nur die Dateien zu spät kamen', async () => {
  const { page, panel, arrive } = await openPull({
    checks,
    comments,
    problem: 'unavailable',
    files: undefined as never
  })
  await click(page, 'Änderungen')
  expect(panel()).not.toContain('src/export.ts')
  await arrive({ checks, comments })
  await settle(3_000)
  expect(panel()).toContain('src/export.ts')
})
