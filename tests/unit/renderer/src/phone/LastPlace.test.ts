// „Weiter, wo du warst“ am Haus (remote-control/131): die letzte Stelle nach einem Neustart der installierten App.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { fakeComputer } from './fake-computer'
import { click, narrow, openPage, openTab, pairedPage, settle } from './phone-page'

const KEY = 'minimap-last'
const minimap = { id: crypto.randomUUID(), name: 'minimap' }
const shop = { id: crypto.randomUUID(), name: 'shop' }
let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { start: true, control: true, inbox: true, pulls: true })
  computer.projects.push(minimap, shop)
  localStorage.setItem('minimap-project', 'shop')
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const line = () => page.findAll('.master button').find((button) => button.text().startsWith('Weiter, wo du warst'))
const tab = () => page.get('nav.tabs [aria-current]').text()
/** Die installierte App neu gestartet: Der Tab von vorhin ist weg. */
async function restart(): Promise<void> {
  page.unmount()
  sessionStorage.clear()
  history.replaceState(null, '')
  page = await openPage()
}
async function openRow(title: string): Promise<void> {
  await page
    .findAll('.master [data-slot=row]')
    .find((row) => row.text().includes(title))!
    .trigger('click')
  await settle()
}
async function back(): Promise<void> {
  history.back()
  await vi.waitFor(() => settle(10))
  await settle(50)
}

const places = {
  Chats: () => computer.add({ id: 'chat', title: 'Export planen', project: 'shop', projectId: shop.id }),
  Backlog: () => {
    computer.addPull({ id: 'pull', title: 'Export planen', project: 'shop' })
    computer.pullViews.set('pull', 'pending')
  },
  Inbox: () => {
    computer.inbox.addProject(shop.id, 'shop')
    computer.inbox.add('brief', { row: { title: 'Export planen', project: 'shop' } })
  }
}
it.each(Object.entries(places))('führt nach dem Neustart zurück zum Geöffneten: %s', async (list, add) => {
  add()
  page = await pairedPage()
  expect(line()).toBeUndefined()
  await openTab(page, list)
  await openRow('Export planen')
  await restart()
  expect(tab()).toBe('Projekte')
  expect(line()!.text()).toContain('Weiter, wo du warst')
  expect(line()!.text()).toContain('Export planen')
  expect(line()!.text()).toContain('shop')
  await line()!.trigger('click')
  await settle()
  expect(page.get('.view h1').text()).toBe('Export planen')
  expect(localStorage.getItem('minimap-project')).toBe('shop')
  // Zurück geht es über die Liste ins Haus.
  await back()
  expect(page.find('.view h1').exists()).toBe(false)
  expect(tab()).toBe(list)
  await back()
  expect(tab()).toBe('Projekte')
})

it('fehlt, wenn es die Stelle nicht mehr gibt oder ihr Projekt zu ist, und wartet auf die Liste', async () => {
  places.Chats()
  page = await pairedPage()
  await openRow('Export planen')
  computer.state.online = false
  await restart()
  expect(line()!.attributes('disabled')).toBeDefined()
  await line()!.trigger('click')
  expect(tab()).toBe('Projekte')
  computer.state.online = true
  await settle(30_000)
  expect(line()!.attributes('disabled')).toBeUndefined()
  Object.assign(computer.rows[0]!, { closed: true })
  computer.changed()
  await settle()
  expect(line()).toBeUndefined()
  computer.rows.length = 0
  await restart()
  expect(line()).toBeUndefined()
})

it('steht beim ersten Öffnen nicht da und lässt nach dem Abmelden nichts zurück', async () => {
  places.Chats()
  page = await pairedPage()
  expect(localStorage.getItem(KEY)).toBeNull()
  await openRow('Export planen')
  expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({
    ...{ kind: 'session', id: 'chat', title: 'Export planen', project: 'shop' }
  })
  await restart()
  await openTab(page, 'Einstellungen')
  await click(page, 'Abmelden')
  await click(page, 'Abmelden')
  await settle()
  expect(localStorage.getItem(KEY)).toBeNull()
  // Auch was ohne Zugang noch dalag, verschwindet.
  localStorage.setItem(KEY, JSON.stringify({ kind: 'session', id: 'x', title: 'Alt', project: 'shop' }))
  await restart()
  expect(localStorage.getItem(KEY)).toBeNull()
})
