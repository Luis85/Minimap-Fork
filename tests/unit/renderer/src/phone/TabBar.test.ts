/** Die Reiter unten: ihre Reihenfolge, ihre Zahlen und wohin sie führen (remote-control/222). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { narrow, openPage, openTab, pairedPage, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, pulls: true, start: true, control: true })
  computer.inbox.addProject(crypto.randomUUID(), 'minimap')
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const tabs = (page: VueWrapper) => page.findAll('nav.tabs button').map((item) => item.text())

it.each([
  ['schmal', true],
  ['breit', false]
])('stehen in einer Folge, das Backlog in der Mitte (334): %s', async (_width, small) => {
  if (small) narrow()
  expect(tabs(await pairedPage())).toEqual(['Projekte', 'Chats', 'Backlog', 'Inbox', 'Einstellungen'])
})

it.each([
  [{ inbox: false }, ['Projekte', 'Chats', 'Backlog', 'Einstellungen']],
  [{ pulls: false }, ['Projekte', 'Chats', 'Inbox', 'Einstellungen']],
  [{ inbox: false, pulls: false }, ['Projekte', 'Chats', 'Einstellungen']]
])('behalten ihre Folge, wenn am Rechner etwas aus ist: %o', async (off, left) => {
  Object.assign(computer.state, off)
  expect(tabs(await pairedPage())).toEqual(left)
})

it('zeigen nur Zeichen, haben aber jeder einen Namen; den gewählten erkennt man auch ohne Farbe (232)', async () => {
  narrow()
  const page = await pairedPage()
  const all = page.findAll('nav.tabs button')
  expect(all.map((item) => item.attributes('title'))).toEqual(tabs(page))
  for (const item of all) expect(item.get('.sr-only').text()).not.toBe('')
  const strokes = all.map((item) => Number(item.get('svg').attributes('stroke-width')))
  const chosen = all.findIndex((item) => item.attributes('aria-current') === 'page')
  expect(chosen).toBe(1)
  for (const [at, stroke] of strokes.entries()) if (at !== chosen) expect(stroke).toBeLessThan(strokes[chosen]!)
})

it('zählen und öffnen das Eigene', async () => {
  narrow()
  computer.inbox.add(crypto.randomUUID(), { row: { title: 'Migration', asks: 'decision' } })
  computer.addPull({ id: 'pull', title: 'Export planen' })
  const page = await pairedPage()
  expect(tabs(page)).toEqual(['Projekte', 'Chats', 'Backlog', 'Inbox1 braucht dich', 'Einstellungen'])
  await openTab(page, 'Backlog')
  expect(page.get('.master').text()).toContain('Export planen')
  await openTab(page, 'Inbox')
  expect(page.get('.master').text()).toContain('Migration')
})

it.each([
  ['inbox', 'Inbox'],
  ['pulls', 'Backlog'],
  ['chats', 'Chats']
])('öffnen nach dem Neuladen, was vor dem Tausch gemerkt wurde: %s', async (tab, name) => {
  const before = await pairedPage()
  before.unmount()
  history.replaceState(null, '')
  const routes = [{ tab }]
  sessionStorage.setItem('minimap-place', JSON.stringify({ routes, drafts: [], orders: [] }))
  const page = await openPage()
  await settle()
  expect(page.get('nav.tabs [aria-current]').text()).toBe(name)
})
