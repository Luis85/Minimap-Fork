// Das Backlog steht nach dem Neuladen sofort da und bleibt während einer Abfrage bedienbar (remote-control/213).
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
const titles = (page: Page) => page.findAll('.row-title').map((row) => row.text())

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
  expect(page.get('.row-button').text()).toContain('vor 11 Min.')
  expect(page.get('.sync').text()).toBe('Letzter Abgleich vor 15 Min.')
  computer.addPull({ id: 'b', title: 'Import', quietMs: 0 })
  await release()
  expect(titles(page)).toEqual(['Import', 'CSV-Export', 'Hilfe'])
  expect(page.get('.sync').text()).toBe('Letzter Abgleich vor 5 Min.')
})

it('reagiert auf Reiter, Filter und Öffnen, während die Abfrage läuft', async () => {
  narrow()
  const { page } = await reloaded()
  await openTab(page, 'Chats')
  expect(page.get('h1').text()).toBe('Chats')
  await openTab(page, 'Backlog')
  expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
  await page.get('select[aria-label="CI"]').setValue('passed')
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
