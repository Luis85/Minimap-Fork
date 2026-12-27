/** Einen Chat am Handy umbenennen (remote-control/204). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, pairedPage, settle } from './phone-page'

const P = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  computer.add({ id: 'a', title: 'Export', projectId: P }, { writable: true, control: true, status: 'running' })
  computer.add({ id: 'b', title: 'Format', projectId: P, origins: [{ session: 'a' }] })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const field = (page: VueWrapper) => page.get<HTMLInputElement>('input[aria-label="Name des Chats"]')
const heading = (page: VueWrapper) => page.get('.view header h1').text()
async function naming(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  await page.get('.meter').trigger('click')
  await click(page, 'Umbenennen')
  return page
}
const renames = () => computer.actions().filter(({ decision }) => decision === 'rename')

it('benennt nur den geöffneten Chat um, auch während er arbeitet; der Name steht danach überall', async () => {
  const page = await naming()
  expect(field(page).element.value).toBe('Export')
  expect(document.activeElement).toBe(field(page).element)
  await field(page).setValue('Umsetzung')
  await click(page, 'Speichern')
  computer.changed()
  await settle()
  expect(renames()).toEqual([expect.objectContaining({ id: 'a', name: 'Umsetzung' })])
  expect(heading(page)).toBe('Umsetzung')
  expect(page.find('input[aria-label="Name des Chats"]').exists()).toBe(false)
  await click(page, 'Zurück')
  expect(page.findAll('[data-slot=row-title]').map((row) => row.text())).toEqual(['Umsetzung', 'Format'])
})

it('lässt sich verlassen, ohne etwas zu ändern', async () => {
  const page = await naming()
  await field(page).setValue('Anders')
  await click(page, 'Abbrechen')
  await click(page, 'Schließen')
  expect(renames()).toEqual([])
  expect(heading(page)).toBe('Export')
})

it('behält bei einem Fehler den alten Namen und die Eingabe und nennt den Grund', async () => {
  const page = await naming()
  computer.state.refuse = 'no-name'
  await field(page).setValue(' ')
  await click(page, 'Speichern')
  expect(page.text()).toContain('Der Name fehlt.')
  expect(field(page).element.value).toBe(' ')
  computer.state.refuse = 'failed'
  await field(page).setValue('Anders')
  await click(page, 'Speichern')
  expect(page.get('[role="alert"]').text()).not.toBe('')
  expect(field(page).element.value).toBe('Anders')
  expect(heading(page)).toBe('Export')
})

it.each([
  ['ohne das Recht', () => (computer.state.control = false)],
  ['in einem geschlossenen Projekt', () => Object.assign(computer.views.get('a')!, { closed: true })],
  ['bei einer Session im Terminal', () => Object.assign(computer.rows[0]!, { kind: 'terminal' })]
])('bietet es %s nicht an', async (_, change) => {
  change()
  const page = await pairedPage()
  await open(page)
  const meter = page.find('.meter')
  if (meter.exists()) await meter.trigger('click')
  expect(page.findAll('button').map((item) => item.text())).not.toContain('Umbenennen')
})
