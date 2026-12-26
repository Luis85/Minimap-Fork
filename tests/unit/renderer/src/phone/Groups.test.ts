// Eigene Gruppen in der Übersicht der Chats (remote-control/120).
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, openPage, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  computer.state.start = true
  computer.add({ id: 'a', title: 'Anfang', quietMs: 5 })
  computer.add({ id: 'b', title: 'Zweig', quietMs: 5, origins: [{ session: 'a' }] })
  computer.add({ id: 'c', title: 'Anderer', quietMs: 9, project: 'webapp' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const headings = () => page.findAll('h2').map((heading) => heading.text())
/** Die Titel unter jeder Überschrift. */
const listed = () =>
  Object.fromEntries(
    page.findAll('section > .head').map((head) => {
      const section = head.element.parentElement!
      const titles = [...section.querySelectorAll('.row-title')].map((title) => title.textContent.trim())
      return [head.get('h2').text(), titles]
    })
  )
const choice = (title: string) => page.get(`select[aria-label="Gruppe: ${title}"]`)
const field = () => page.get<HTMLInputElement>('input[aria-label="Name der Gruppe"]')
async function choose(title: string, name: string): Promise<void> {
  const option = choice(title)
    .findAll('option')
    .find((one) => one.text() === name)!
  await choice(title).setValue(option.element.value)
  await settle()
}
async function name(text: string): Promise<void> {
  await field().setValue(text)
  await click(page, 'Speichern')
}
async function ownGroups(): Promise<void> {
  page = await pairedPage()
  await page.get('select[aria-label="Gruppierung"]').setValue('own')
  await settle()
}
const orders = () => computer.sent.filter(({ path }) => path === '/groups').map(({ body }) => body)

it('legt eine Gruppe an, benennt sie um und löscht sie erst nach der Rückfrage; die Gespräche bleiben', async () => {
  await ownGroups()
  expect(headings()).toEqual(['Ohne Gruppe · 2'])
  await click(page, 'Neue Gruppe')
  expect(document.activeElement).toBe(field().element)
  expect(page.find('textarea').exists()).toBe(false)
  await name('Themen')
  expect(headings()).toEqual(['Themen · 0', 'Ohne Gruppe · 2'])
  expect(page.find('textarea').exists()).toBe(true)
  await choose('Anderer', 'Themen')
  await click(page, 'Gruppe bearbeiten: Themen')
  expect(field().element.value).toBe('Themen')
  await field().setValue('Ideen')
  await field().trigger('keydown', { key: 'Enter' })
  await settle()
  expect(headings()).toEqual(['Ideen · 1', 'Ohne Gruppe · 1'])
  expect(document.activeElement).toBe(button(page, 'Gruppe bearbeiten: Ideen').element)
  await click(page, 'Gruppe bearbeiten: Ideen')
  await click(page, 'Löschen')
  expect(page.text()).toContain('Gruppe „Ideen“ löschen?')
  expect(headings()).toHaveLength(2)
  vi.advanceTimersByTime(1_000)
  await settle()
  await click(page, 'Löschen')
  expect(headings()).toEqual(['Ohne Gruppe · 2'])
})

it('legt ein Gespräch mit seinen Zweigen hinein, verschiebt es und nimmt es heraus', async () => {
  computer.groups.push({ id: 'g1', name: 'Eins' }, { id: 'g2', name: 'Zwei' })
  await ownGroups()
  await choose('Anfang', 'Eins')
  expect(orders()).toEqual([{ do: 'put', sessions: ['a', 'b'], group: 'g1' }])
  expect(listed()).toEqual({ 'Eins · 1': ['Anfang', 'Zweig'], 'Zwei · 0': [], 'Ohne Gruppe · 1': ['Anderer'] })
  expect(document.activeElement).toBe(choice('Anfang').element)
  await choose('Anfang', 'Zwei')
  expect(headings()).toEqual(['Eins · 0', 'Zwei · 1', 'Ohne Gruppe · 1'])
  await choose('Anfang', 'Ohne Gruppe')
  expect(orders().at(-1)).toEqual({ do: 'put', sessions: ['a', 'b'] })
  expect(headings()).toEqual(['Eins · 0', 'Zwei · 0', 'Ohne Gruppe · 2'])
})

it('legt ein Gespräch gleich in eine neue Gruppe; abgebrochen bleibt es, wo es war', async () => {
  await ownGroups()
  await choose('Anfang', 'Neue Gruppe …')
  await click(page, 'Abbrechen')
  expect(orders()).toEqual([])
  expect(document.activeElement).toBe(choice('Anfang').element)
  await choose('Anfang', 'Neue Gruppe …')
  await name('Themen')
  expect(orders()).toEqual([{ do: 'create', name: 'Themen', sessions: ['a', 'b'] }])
  expect(listed()).toEqual({ 'Themen · 1': ['Anfang', 'Zweig'], 'Ohne Gruppe · 1': ['Anderer'] })
})

it('nennt den Grund, wenn der Rechner einen Namen nicht annimmt, und behält das Getippte', async () => {
  computer.groups.push({ id: 'g1', name: 'Eins' })
  await ownGroups()
  await click(page, 'Neue Gruppe')
  await name(' ')
  expect(page.get('.dock [role="alert"]').text()).toBe('Der Name fehlt.')
  await name('Eins')
  expect(page.get('.dock [role="alert"]').text()).toBe('Diesen Namen gibt es schon.')
  expect(field().element.value).toBe('Eins')
  computer.state.online = false
  await name('Zwei')
  expect(page.get('.dock [role="alert"]').text()).toContain('Nicht bestätigt.')
  expect(computer.groups).toHaveLength(1)
})

it('lässt Favoriten oben; ohne den Stern gilt ihre Gruppe wieder', async () => {
  computer.groups.push({ id: 'g1', name: 'Eins' })
  Object.assign(computer.rows[2]!, { group: 'g1', favorite: true })
  await ownGroups()
  expect(listed()).toEqual({ 'Favoriten · 1': ['Anderer'], 'Eins · 0': [], 'Ohne Gruppe · 1': ['Anfang', 'Zweig'] })
  await click(page, 'Favorit: Anderer')
  expect(headings()).toEqual(['Eins · 1', 'Ohne Gruppe · 1'])
})

it('zeigt Gruppen ohne das Recht, ändern lassen sie sich dann nicht; die Wahl der Ansicht bleibt', async () => {
  computer.state.control = false
  computer.groups.push({ id: 'g1', name: 'Eins' })
  Object.assign(computer.rows[2]!, { group: 'g1' })
  await ownGroups()
  expect(headings()).toEqual(['Eins · 1', 'Ohne Gruppe · 1'])
  expect(page.findAll('select[aria-label^="Gruppe: "], .create, .edit')).toHaveLength(0)
  page.unmount()
  page = await openPage()
  expect(headings()).toEqual(['Eins · 1', 'Ohne Gruppe · 1'])
})
