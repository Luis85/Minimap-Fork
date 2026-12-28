// Das Backlog steht nach dem Neuladen sofort da und bleibt während einer Abfrage bedienbar (remote-control/213). Filter und Sortierung bleiben am Gerät (215).
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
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
  computer.addPull({ id: 'z', title: 'Hilfe', ci: 'passed', quietMs: 120_000 })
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
const titles = (page: Page) => page.findAll('[data-slot=row-title]').map((row) => row.text())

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
  expect(page.get('[data-slot=sync]').text()).toBe('Abgeglichen vor 15 Min.')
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
  await page.get('select[aria-label="Prüfungen"]').setValue('passed')
  expect(titles(page)).toEqual(['Hilfe'])
  await click(page, 'Filter zurücksetzen')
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

it('behält Filter und Sortierung über das Neuladen und wenn der Rechner vorübergehend kein Backlog anbietet', async () => {
  const before = await pairedPage()
  await openTab(before, 'Backlog')
  await pick(before, 'Sortierung', 'oldest')
  await pick(before, 'Prüfungen', 'passed')
  before.unmount()
  const page = await openPage()
  expect(titles(page)).toEqual(['Hilfe'])
  expect(page.find('[aria-label="Filter zurücksetzen"]').exists()).toBe(true)
  computer.state.pulls = false
  computer.drop()
  await settle(5_000)
  expect(page.text()).not.toContain('Hilfe')
  computer.state.pulls = true
  computer.drop()
  await settle(5_000)
  await openTab(page, 'Backlog')
  expect([titles(page), chosen(page, 'Sortierung')]).toEqual([['Hilfe'], 'oldest'])
  await click(page, 'Filter zurücksetzen')
  expect(titles(page)).toEqual(['Hilfe', 'CSV-Export'])
})

it('sagt, wenn der Filter nichts übrig lässt, und setzt ihn dort zurück', async () => {
  localStorage.setItem(FILTER, JSON.stringify({ ci: 'failed', stage: 'gibt-es-nicht', sort: 'oldest' }))
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  expect(titles(page)).toEqual([])
  expect(page.get('.master').text()).toContain('Keine')
  await click(page, 'Filter zurücksetzen')
  // Die ungültige Stufe galt wie nicht gewählt, die Sortierung weiter.
  expect(titles(page)).toEqual(['Hilfe', 'CSV-Export'])
  expect(chosen(page, 'Sortierung')).toBe('oldest')
})

it('gilt ohne Speicher bis zum Neuladen, und mit dem Abmelden ist der Filter weg', async () => {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('voll', 'QuotaExceededError')
  })
  await pick(page, 'Prüfungen', 'passed')
  expect(titles(page)).toEqual(['Hilfe'])
  expect(page.find('[role="alert"]').exists()).toBe(false)
  full.mockRestore()
  await pick(page, 'Sortierung', 'newest')
  expect(localStorage.getItem(FILTER)).toContain('newest')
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
  expect([titles(before), before.find('.master h2').exists()]).toEqual([['Suche', 'Export'], false])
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
