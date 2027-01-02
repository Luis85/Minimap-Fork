// Das Backlog steht nach dem Neuladen sofort da und bleibt während einer Abfrage bedienbar (remote-control/213). Filter und Sortierung bleiben am Gerät (215).
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { remoteItems, remotePaths } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openPage, openTab, pairedPage, settle } from './phone-page'

const KEY = 'minimap-pulls'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true })
  computer.pullViews.set('a', 'pending')
  computer.addPull({ id: 'a', number: 12, title: 'CSV-Export', ci: 'pending', quietMs: 60_000 })
  computer.addPull({ id: 'z', title: 'Hilfe', stage: 'in-review', ci: 'pending', quietMs: 120_000 })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

/** Der Rechner antwortet auf Fragen nach der Liste erst mit `release`. */
function holdList(): { release(): Promise<void> } {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    if (new URL(url, 'http://rechner').pathname.endsWith('/pulls')) await held
    return computer.fetch(url, options)
  })
  return {
    release: () => {
      release()
      return settle()
    }
  }
}
type Page = Awaited<ReturnType<typeof pairedPage>>
/** Ohne den alten Stand, der darüber noch vergeht (354). */
const titles = (page: Page) => page.findAll('.scroll:not([aria-hidden]) [data-slot=row-title]').map((row) => row.text())

/** Einmal gelesen, dann zehn Minuten später neu geladen; die Antwort lässt auf sich warten. */
async function reloaded() {
  const before = await pairedPage()
  await openTab(before, 'Backlog')
  before.unmount()
  const kept = JSON.parse(localStorage.getItem(KEY)!) as { at: number }
  localStorage.setItem(KEY, JSON.stringify({ ...kept, at: kept.at - 600_000 }))
  const { release } = holdList()
  return { page: await openPage(), release }
}

it('zeigt nach dem Neuladen den letzten Stand mit seinem Alter, bis der Rechner antwortet', async () => {
  const { page, release } = await reloaded()
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
  expect(page.get('[data-slot=row]').text()).toContain('vor 11 Min.')
  expect(page.get('[data-slot=sync]').text()).toMatch(/^Stand: vor 15 Min\.\s*Neues kommt vom Rechner$/)
  computer.addPull({ id: 'b', title: 'Import', quietMs: 0 })
  await release()
  expect(titles(page)).toEqual(['Import', 'CSV-Export', 'Hilfe'])
  expect(page.get('[data-slot=sync]').text()).toBe('Abgeglichen vor 5 Min.')
})

it('reagiert auf Reiter, Filter und Öffnen, während die Abfrage läuft', async () => {
  narrow()
  const { page } = await reloaded()
  await openTab(page, 'Chats')
  expect(page.get('nav.tabs [aria-current]').text()).toBe('Chats')
  await openTab(page, 'Backlog')
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
  await page.get('select[aria-label="Stufe"]').setValue('in-review')
  expect(titles(page)).toEqual(['Hilfe'])
  await page.get('select[aria-label="Stufe"]').setValue('')
  await open(page)
  expect(page.get('.view h1').text()).toContain('CSV-Export')
})

it('ist mit dem Abmelden weg', async () => {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  expect(localStorage.getItem(KEY)).toContain('CSV-Export')
  await openTab(page, 'Einstellungen')
  await click(page, 'Abmelden')
  await click(page, 'Abmelden')
  expect(localStorage.getItem(KEY)).toBeNull()
})

it('ist weg, sobald der Rechner den Zugang nicht mehr annimmt', async () => {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  computer.state.token = 'anderer'
  await settle(15_000)
  expect(page.text()).not.toContain('CSV-Export')
  expect(localStorage.getItem(KEY)).toBeNull()
})

it('ist ohne Zugang schon beim Öffnen weg, und Unlesbares gilt als nichts', async () => {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  page.unmount()
  localStorage.removeItem('minimap-profil')
  ;(await openPage()).unmount()
  expect(localStorage.getItem(KEY)).toBeNull()
  localStorage.setItem(KEY, '{"list":1}')
  const again = await pairedPage()
  await openTab(again, 'Backlog')
  expect(titles(again)).toEqual(['CSV-Export', 'Hilfe'])
})

const FILTER = 'minimap-pull-filter'
const pick = async (page: Page, name: string, value: string) => {
  await page.get(`select[aria-label="${name}"]`).setValue(value)
  await settle()
}
const chosen = (page: Page, name: string) => page.get<HTMLSelectElement>(`select[aria-label="${name}"]`).element.value

it('merkt sich die lesende Roadmap und behält Sortierung und Stufe der Arbeit', async () => {
  const project = { id: crypto.randomUUID(), name: 'minimap' }
  computer.projects.push(project)
  const request = vi.fn(async (path: string, init?: RequestInit) =>
    path === remoteItems.roadmap + project.id
      ? Response.json({ reason: 'roadmap-missing' })
      : computer.fetch(path, init)
  )
  vi.stubGlobal('fetch', request)
  const before = await pairedPage()
  await openTab(before, 'Backlog')
  await pick(before, 'Sortierung', 'own')
  await pick(before, 'Stufe', 'in-review')
  const options = before.get('.master select[aria-label="Ansicht"]').findAll('option')
  expect(options.map((option) => option.text())).toEqual(['Arbeit', 'Features', 'Roadmap'])
  await pick(before, 'Ansicht', 'roadmap')
  expect(before.findAll('.master .chips select').map((select) => select.attributes('aria-label'))).toEqual(['Ansicht'])
  expect(before.findAll('.master header button').map((button) => button.attributes('aria-label'))).toEqual([
    'Roadmap neu laden'
  ])
  expect(before.get('.master').text()).toContain('Keine Roadmap in diesem Projekt')
  const workReads = computer.reads.filter((path) => path === remotePaths.pulls).length
  await click(before, 'Roadmap neu laden')
  await settle(30_000)
  expect(computer.reads.filter((path) => path === remotePaths.pulls)).toHaveLength(workReads)
  expect(
    request.mock.calls.filter(([path]) => path === remoteItems.roadmap + project.id).map(([, init]) => init?.method)
  ).toEqual(['GET', 'GET'])
  before.unmount()

  const page = await openPage()
  expect(chosen(page, 'Ansicht')).toBe('roadmap')
  expect(computer.reads.filter((path) => path === remotePaths.pulls)).toHaveLength(workReads)
  await pick(page, 'Ansicht', 'work')
  expect([titles(page), chosen(page, 'Sortierung'), chosen(page, 'Stufe')]).toEqual([['Hilfe'], 'own', 'in-review'])
})

it('behält Filter und Sortierung über das Neuladen und wenn der Rechner vorübergehend kein Backlog anbietet', async () => {
  const before = await pairedPage()
  await openTab(before, 'Backlog')
  await pick(before, 'Sortierung', 'own')
  await pick(before, 'Stufe', 'in-review')
  before.unmount()
  const page = await openPage()
  expect(titles(page)).toEqual(['Hilfe'])
  computer.state.pulls = false
  computer.drop()
  await settle(5_000)
  expect(page.text()).not.toContain('Hilfe')
  computer.state.pulls = true
  computer.drop()
  await settle(5_000)
  await openTab(page, 'Backlog')
  expect([titles(page), chosen(page, 'Sortierung')]).toEqual([['Hilfe'], 'own'])
  await pick(page, 'Stufe', '')
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
})

it('sagt, wenn der Filter nichts übrig lässt, und setzt ihn dort zurück', async () => {
  localStorage.setItem(FILTER, JSON.stringify({ stage: 'ideation', sort: 'own' }))
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  expect(titles(page)).toEqual([])
  expect(page.get('.master').text()).toContain('Keine')
  await click(page, 'Filter zurücksetzen')
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
  expect(chosen(page, 'Sortierung')).toBe('own')
})

it('lässt Filter aus älteren Fassungen nicht unsichtbar weiterwirken', async () => {
  const old = { lane: 'question', ci: 'failed', stage: 'gibt-es-nicht', sort: 'oldest', folds: 7 }
  localStorage.setItem(FILTER, JSON.stringify(old))
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
  expect([chosen(page, 'Sortierung'), chosen(page, 'Stufe')]).toEqual(['activity', ''])
  await pick(page, 'Sortierung', 'own')
  expect(JSON.parse(localStorage.getItem(FILTER)!)).toEqual({
    sort: 'own',
    folds: { shut: [] },
    stackFolds: { shut: [] },
    featureFolds: { shut: [] }
  })
})

it('merkt sich Zugeklapptes, nennt darunter Wartendes und klappt alles zu und wieder auf', async () => {
  computer.addPull({ id: 'k', title: 'Kind', under: 'a', ci: 'failed', quietMs: 200_000 })
  computer.addPull({ id: 'e', title: 'Enkel', under: 'k', quietMs: 300_000 })
  const before = await pairedPage()
  await openTab(before, 'Backlog')
  const all = ['CSV-Export', 'Kind', 'Enkel', 'Hilfe']
  expect(titles(before)).toEqual(all)
  await click(before, 'Unter Kind')
  expect(titles(before)).toEqual(['CSV-Export', 'Kind', 'Hilfe'])
  before.unmount()
  const page = await openPage()
  expect(titles(page)).toEqual(['CSV-Export', 'Kind', 'Hilfe'])
  await click(page, 'Alles zuklappen')
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
  expect(page.get('[data-slot=row]').text()).toMatch(/2 darunter.*1 darunter braucht dich/s)
  await click(page, 'Wieder aufklappen')
  expect(titles(page)).toEqual(['CSV-Export', 'Kind', 'Hilfe'])
  await click(page, 'Unter Kind')
  expect(titles(page)).toEqual(all)
  // Ohne Baum ist der Knopf gesperrt, steht aber noch da.
  const fold = () => page.get('[aria-label="Alles zuklappen"]').attributes('disabled')
  expect(fold()).toBeUndefined()
  await pick(page, 'Stufe', 'design')
  expect(titles(page)).toEqual(['CSV-Export', 'Kind', 'Enkel'])
  expect(page.findAll('[data-slot=row-above]').map((row) => row.text())).toEqual(['Unter CSV-Export', 'Unter Kind'])
  expect(fold()).toBeDefined()
})

it('gilt ohne Speicher bis zum Neuladen, und mit dem Abmelden ist der Filter weg', async () => {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('voll', 'QuotaExceededError')
  })
  await pick(page, 'Stufe', 'in-review')
  expect(titles(page)).toEqual(['Hilfe'])
  expect(page.find('[role="alert"]').exists()).toBe(false)
  full.mockRestore()
  await pick(page, 'Sortierung', 'own')
  expect(localStorage.getItem(FILTER)).toContain('own')
  await openTab(page, 'Einstellungen')
  await click(page, 'Abmelden')
  await click(page, 'Abmelden')
  expect(localStorage.getItem(FILTER)).toBeNull()
})

it('zeigt mit dem Schalter nur, was dich braucht, merkt ihn sich und schaltet ihn aus, wenn nichts mehr wartet', async () => {
  const waiting = computer.addPull({ id: 'x', title: 'Export', ci: 'failed', quietMs: 5 })
  computer.addPull({ id: 'y', title: 'Suche', conflict: true, quietMs: 90 })
  const all = ['Export', 'Suche']
  const before = await pairedPage()
  await openTab(before, 'Backlog')
  const toggle = (page: typeof before) => page.findAll('button').find((one) => one.text() === 'Braucht dich · 2')!
  expect(toggle(before).attributes('aria-pressed')).toBe('false')
  await toggle(before).trigger('click')
  await settle()
  expect(titles(before)).toEqual(['Suche', 'Export'])
  before.unmount()
  const page = await openPage()
  expect([titles(page), toggle(page).attributes('aria-pressed')]).toEqual([['Suche', 'Export'], 'true'])
  Object.assign(waiting, { ci: 'passed' })
  computer.pulls.rows.find(({ id }) => id === 'y')!.conflict = false
  await settle(16_000)
  expect(page.text()).not.toContain('Braucht dich')
  expect(titles(page)).toEqual(expect.arrayContaining([...all, 'Hilfe']))
  expect(localStorage.getItem(FILTER)).not.toContain('waiting')
})
