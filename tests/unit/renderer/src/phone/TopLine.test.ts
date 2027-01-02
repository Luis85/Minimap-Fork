/** Hinweise zur ganzen Seite stehen in der Titelleiste und verschieben nichts (remote-control/379). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { control: true, start: true, pulls: true, inbox: true })
  computer.add({ id: 'chat', title: 'Umsetzung', status: 'running' }, { writable: true })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const line = (page: VueWrapper, within = '') => page.find(`${within} [data-slot=offline]`)
async function lose(): Promise<void> {
  computer.state.online = false
  computer.changed()
  await settle(6_000)
}
async function find(): Promise<void> {
  computer.state.online = true
  await settle(15_000)
}
/** Was im Kopf Platz nimmt, ohne den Hinweis: Er liegt über der zweiten Zeile, die ihren Platz behält. */
function places(page: VueWrapper): string[] {
  const items = [...page.get('.view header').element.querySelectorAll('*')]
  const parts = [...page.get('.remote').element.children, ...page.get('.view').element.firstElementChild!.children]
  return [...items.filter((item) => !item.closest('[data-slot=offline]')), ...parts].map((item) => item.tagName)
}

it('steht im Kopf jeder Ansicht statt ihres Stands; Kopf, Verlauf und Eingabefeld bleiben, wie sie sind', async () => {
  const page = await pairedPage()
  await open(page)
  const before = places(page)
  await lose()
  expect(line(page, '.view header').text()).toBe('Getrennt')
  expect(line(page, '.view header').classes()).toContain('absolute')
  expect(places(page)).toEqual(before)
  await find()
  expect(line(page).exists()).toBe(false)
  expect(places(page)).toEqual(before)
})

it.each(['Projekte', 'Chats', 'Backlog', 'Inbox', 'Einstellungen'])('steht auch im Reiter „%s“', async (tab) => {
  const page = await pairedPage()
  await openTab(page, tab)
  await lose()
  expect(line(page, 'header').text()).toBe('Getrennt')
})

it('nennt auf einen Tipp, seit wann, versucht es auf Wunsch sofort und geht mit der Rückkehr von selbst', async () => {
  const page = await pairedPage()
  await lose()
  await line(page).trigger('click')
  await settle()
  expect(page.get('dialog h2').text()).toBe('Verbindung verloren')
  expect(page.get('dialog').text()).toMatch(/Seit \d\d:\d\d/)
  const asked = vi.fn(computer.fetch)
  vi.stubGlobal('fetch', asked)
  void button(page, 'Erneut versuchen').trigger('click')
  await settle()
  expect(asked).toHaveBeenCalled()
  expect(page.find('dialog').exists()).toBe(true)
  computer.state.online = true
  await click(page, 'Erneut versuchen')
  await settle(3_000)
  expect(page.find('dialog').exists()).toBe(false)
  await lose()
  expect(page.find('dialog').exists()).toBe(false)
})

it('lässt sich nicht wegschließen, solange die Verbindung fehlt', async () => {
  const page = await pairedPage()
  await lose()
  await line(page).trigger('click')
  await settle()
  await click(page, 'Schließen')
  expect(page.find('dialog').exists()).toBe(false)
  expect(line(page).exists()).toBe(true)
})

it('sagt Vorlesern Abriss und Rückkehr je einmal', async () => {
  const page = await pairedPage()
  const said: string[] = []
  const region = page.get('main > p[role=status]').element
  const heard = new MutationObserver(() => said.push(region.textContent))
  heard.observe(region, { childList: true, characterData: true, subtree: true })
  await lose()
  await settle(30_000)
  await find()
  await settle(30_000)
  heard.disconnect()
  expect(said).toEqual(['Verbindung verloren', 'Verbunden'])
  expect(page.find('[data-slot=row]').exists()).toBe(true)
})

it('geht vor der neuen Fassung, die danach dort steht', async () => {
  const page = await pairedPage()
  computer.state.page = 'neu'
  computer.drop()
  await settle(2_000)
  expect(page.find('[data-slot=newer]').text()).toBe('Neue Fassung der Seite')
  await lose()
  expect([line(page).exists(), page.find('[data-slot=newer]').exists()]).toEqual([true, false])
  await find()
  expect(page.find('[data-slot=newer]').exists()).toBe(true)
})

it('lässt die Zeilen des Backlogs stehen: Ihr Menü bleibt und ist nur gesperrt', async () => {
  computer.addPull({ id: 'p', number: 12, title: 'CSV-Export', url: 'https://github.com/kim/tabelle/pull/12' })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  const menu = () => page.find('button[aria-label="Aktionen: CSV-Export"]')
  const entries = async () => {
    await menu().trigger('click', { button: 0 })
    await settle()
    const items = [...document.querySelectorAll('[role=menuitem]')]
    return items.map((item) => [item.textContent.trim(), item.hasAttribute('data-disabled')])
  }
  await lose()
  expect(menu().exists()).toBe(true)
  const all = await entries()
  expect(all.length).toBeGreaterThan(1)
  // Der Weg zu GitHub braucht den Rechner nicht.
  expect(all.map(([, disabled]) => disabled)).toEqual(all.map((_, at) => at < all.length - 1))
})

it('zeigt einen Pull Request ohne Einzelheiten wie jede andere Seite, ohne zweite Meldung im Kopf', async () => {
  const row = computer.addPull({ id: 'p', number: 12, title: 'CSV-Export' })
  const view = { description: 'Listen exportieren.', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
  computer.pullViews.set('p', { row, view: { ...view, tickets: { items: [], total: 0 } } })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await lose()
  await open(page)
  await settle(20_000)
  expect(page.get('[role=tabpanel]').text()).toContain('Nicht geladen')
  expect(page.text()).not.toContain('Arbeit nicht lesbar')
  await find()
  expect(page.get('[role=tabpanel]').text()).toContain('Listen exportieren.')
})
