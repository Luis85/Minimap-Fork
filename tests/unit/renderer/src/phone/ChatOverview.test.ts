// Die Übersicht der Chats (remote-control/96): Favoriten, Gruppen und Sortierung.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { fakeComputer } from './fake-computer'
import { chooseFor, narrow, openPage, pairedPage, rowMenu, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const headings = () => page.findAll('h2').map((heading) => heading.text())
const titles = () => page.findAll('[data-slot=row-title]').map((title) => title.text())
const star = (title: string) => chooseFor(page, title, 'Favorit')
const menuOf = (title: string) => page.get(`button[aria-label="Aktionen für „${title}“"]`)
const isStarred = async (title: string) => (await rowMenu(page, title))[0]!.getAttribute('aria-checked')
async function pick(label: string, value: string): Promise<void> {
  await page.get(`select[aria-label="${label}"]`).setValue(value)
  await settle()
}

it('stellt einen Favoriten nach oben, nennt dort seinen Status und nimmt ihn wieder weg', async () => {
  computer.add({ id: 'a', title: 'Frei', quietMs: 5 })
  computer.add({ id: 'b', title: 'Wartet', status: 'needs-you' })
  page = await pairedPage()
  await star('Frei')
  expect(computer.actions()).toEqual([{ id: 'a', decision: 'favorite', on: true }])
  expect(headings()).toEqual(['Favoriten · 1', 'Weitere · 1'])
  expect(page.get('[data-slot=row-meta]').text()).toContain('frei')
  await settle()
  expect(document.activeElement).toBe(menuOf('Frei').element)
  expect(await isStarred('Frei')).toBe('true')
  await star('Frei')
  await settle()
  expect(headings()).toEqual([])
  expect(titles()).toEqual(['Frei', 'Wartet'])
})

it('nimmt einem Gespräch den Favoriten auch, wenn ihn ein Zweig trägt', async () => {
  computer.add({ id: 'a', title: 'Anfang' })
  computer.add({ id: 'b', title: 'Zweig', favorite: true, origins: [{ session: 'a' }] })
  page = await pairedPage()
  await star('Anfang')
  await settle()
  expect(computer.actions()).toEqual([{ id: 'b', decision: 'favorite', on: false }])
  expect(headings()).toEqual([])
})

it('sagt, wenn der Rechner den Favoriten nicht annimmt, und zeigt wieder, was gilt', async () => {
  computer.add({ id: 'a', title: 'Frei' })
  computer.state.refuse = 'failed'
  page = await pairedPage()
  await star('Frei')
  await settle()
  expect(page.text()).toContain('Favorit nicht geändert.')
  expect(await isStarred('Frei')).toBe('false')
})

it('zeigt ohne das Recht dazu kein Menü, aber die Favoriten', async () => {
  computer.state.control = false
  computer.add({ id: 'a', title: 'Frei', favorite: true })
  page = await pairedPage()
  expect(headings()).toEqual(['Favoriten · 1'])
  expect(page.find('button[aria-label^="Aktionen für"]').exists()).toBe(false)
})

it('gruppiert und sortiert, wie man es wählt, auch nach dem Neuladen', async () => {
  computer.add({ id: 'a', title: 'Beta', project: 'shop', quietMs: 1 })
  computer.add({ id: 'b', title: 'Alpha', project: 'shop', quietMs: 9 })
  computer.add({ id: 'c', title: 'Gamma', status: 'running', quietMs: 5 })
  page = await pairedPage()
  await pick('Gruppierung', 'project')
  expect(headings()).toEqual(['minimap · 1', 'shop · 2'])
  expect(titles()).toEqual(['Gamma', 'Beta', 'Alpha'])
  await pick('Sortierung', 'oldest')
  expect(titles()).toEqual(['Gamma', 'Alpha', 'Beta'])
  await pick('Sortierung', 'active')
  expect(titles()).toEqual(['Gamma', 'Beta', 'Alpha'])
  await pick('Sortierung', 'title')
  expect(titles()).toEqual(['Gamma', 'Alpha', 'Beta'])
  page.unmount()
  page = await openPage()
  expect(titles()).toEqual(['Gamma', 'Alpha', 'Beta'])
  await pick('Gruppierung', 'none')
  expect(headings()).toEqual([])
  expect(titles()).toEqual(['Alpha', 'Beta', 'Gamma'])
})

it('filtert nach Projekt und zeigt wieder alle, wenn das gewählte keine Session mehr hat', async () => {
  computer.add({ id: 'a', title: 'Eins' })
  page = await pairedPage()
  expect(page.find('select[aria-label="Projekt"]').exists()).toBe(false)
  computer.add({ id: 'b', title: 'Zwei', project: 'shop' })
  computer.add({ id: 'c', title: 'Drei', project: 'wiki' })
  computer.changed()
  await settle()
  const filter = page.get<HTMLSelectElement>('select[aria-label="Projekt"]')
  expect(filter.findAll('option').map((row) => row.text())).toEqual(['Alle', 'minimap', 'shop', 'wiki'])
  await filter.setValue('shop')
  expect(page.findAll('[data-slot=row-title]').map((row) => row.text())).toEqual(['Zwei'])
  computer.rows.splice(1, 1)
  computer.changed()
  await settle()
  expect(page.findAll('[data-slot=row-title]').map((row) => row.text())).toEqual(['Eins', 'Drei'])
  expect(filter.element.value).toBe('')
})
