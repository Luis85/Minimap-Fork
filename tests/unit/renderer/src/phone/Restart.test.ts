/**
 * Startet die App am Rechner neu, kennt sie das Geöffnete kurz nicht: Bericht, Ticket, Unterhaltung, Agent und Pull
 * Request bleiben stehen und werden danach wieder aktuell (remote-control/155; der Chat selbst: `PhoneApp.test.ts`).
 */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SURE_MS } from '@src/renderer/src/phone/composables/use-sure-gone'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle, stubResize } from './phone-page'

const PROJECT = '7d1f0c52-6f0b-4a55-8a2e-1b2f3c4d5e6f'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, pulls: true, start: true, control: true })
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.inbox.addProject(PROJECT, 'minimap')
  computer.pages.list.projects.push({ id: PROJECT, name: 'minimap', access: 'on' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

/** Wer zur Seite zurückkehrt, liest sofort neu. */
async function look(): Promise<void> {
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
}
async function openReport(): Promise<VueWrapper> {
  computer.pages.add(
    { id: 'stand', title: 'Stand' },
    { summary: 'Siehe shop/9.' },
    { 'shop/9': { kind: 'ticket', ticket: 'shop/9' } }
  )
  computer.pages.tickets.set('stand/shop/9', { ticket: 'shop/9', title: 'Export', text: 'Alter Text' })
  const page = await pairedPage()
  await openTab(page, 'Projekte')
  await click(page, 'Berichte')
  await page
    .findAll('.view [data-slot=row]')
    .find((row) => row.text().includes('Stand'))!
    .trigger('click')
  await settle()
  return page
}

interface Case {
  view: string
  open: () => Promise<VueWrapper>
  /** Wo der Rechner es hält, und unter welcher Kennung. */
  kept: () => { store: Map<string, unknown>; id: string }
  title: string
  lost: string
}
const cases: Case[] = [
  {
    view: 'Bericht',
    open: openReport,
    kept: () => ({ store: computer.pages.opened, id: 'stand' }),
    title: 'Stand',
    lost: 'Dieser Bericht ist nicht mehr verfügbar.'
  },
  {
    view: 'Ticket',
    async open() {
      const page = await openReport()
      await page.get('[data-slot=page-link]').trigger('click')
      await settle()
      return page
    },
    kept: () => ({ store: computer.pages.tickets, id: 'stand/shop/9' }),
    title: 'Export',
    lost: 'Dieses Ticket ist nicht mehr verfügbar.'
  },
  {
    view: 'Unterhaltung',
    async open() {
      computer.inbox.add('brief', { row: { title: 'Migration' } })
      const page = await pairedPage()
      await openTab(page, 'Inbox')
      await open(page)
      return page
    },
    kept: () => ({ store: computer.inbox.chats, id: 'brief' }),
    title: 'Migration',
    lost: 'Diese Unterhaltung ist nicht mehr verfügbar.'
  },
  {
    view: 'Agent',
    async open() {
      const page = await pairedPage()
      await openTab(page, 'Einstellungen')
      await click(page, 'Agenten')
      await page.get('.view [data-slot=row]').trigger('click')
      await settle()
      return page
    },
    kept: () => ({ store: computer.inbox.agents, id: PROJECT + '/reviewer' }),
    title: 'Reviewer',
    lost: 'Dieser Agent ist nicht mehr verfügbar.'
  },
  {
    view: 'Pull Request',
    async open() {
      const row = computer.addPull({ id: 'p', number: 12, title: 'CSV-Export' })
      const view = { description: '', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
      computer.pullViews.set('p', { row, view: { ...view, tickets: { items: [], total: 0 } } })
      const page = await pairedPage()
      await openTab(page, 'Backlog')
      await open(page)
      return page
    },
    kept: () => ({ store: computer.pullViews, id: 'p' }),
    title: 'CSV-Export',
    lost: 'Dieser Pull Request ist nicht mehr verfügbar.'
  }
]
const heading = (page: VueWrapper) => page.findAll('h1').at(-1)!.text()

it.each(cases)('$view bleibt offen, wenn der neu gestartete Rechner es kurz nicht kennt', async (one) => {
  const page = await one.open()
  expect(heading(page)).toBe(one.title)
  const { store, id } = one.kept()
  const held = store.get(id)
  store.delete(id)
  await look()
  await look()
  expect(heading(page)).toBe(one.title)
  store.set(id, held)
  const read = vi.spyOn(store, 'get')
  await settle(SURE_MS)
  expect(read).toHaveBeenCalledWith(id)
  expect(heading(page)).toBe(one.title)
  expect(page.text()).not.toContain('nicht mehr verfügbar')
})

it.each(cases)('$view geht mit einem Satz zu, wenn es wirklich fort ist', async (one) => {
  const page = await one.open()
  const { store, id } = one.kept()
  store.delete(id)
  await look()
  expect(heading(page)).toBe(one.title)
  await settle(SURE_MS)
  expect(page.text()).toContain(one.lost)
})

it('behält dabei, was im Formular und in der Antwort steht', async () => {
  const page = await cases[2]!.open()
  await page.get('.view textarea').setValue('Bitte mit Index')
  const { store, id } = cases[2]!.kept()
  const held = store.get(id)
  store.delete(id)
  await look()
  store.set(id, held)
  await settle(SURE_MS)
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Bitte mit Index')
})
