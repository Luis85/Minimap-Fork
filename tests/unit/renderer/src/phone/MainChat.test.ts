/** Der belegte Kontext im Kopf und das Leeren des Hauptchats auf dem Handy (remote-control/58, 60). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteAction } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, openPage, openTab, settle } from './phone-page'

const A = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const context = { used: 45_000, limit: 200_000, fraction: 0.225, level: 0, current: true } as const
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  computer.state.start = true
  computer.state.control = true
  computer.projects.push({ id: A, name: 'minimap' })
  computer.offers.set(A, { worktree: true, providers: [] })
  computer.add({ id: 'haupt', title: 'Minimap', main: A }, { writable: true, context })
  computer.histories.set('haupt', [{ kind: 'message', role: 'assistant', text: 'Der Export fehlt.' }])
  vi.stubGlobal('fetch', computer.fetch)
  localStorage.setItem('minimap-profil', 'zugang')
  history.replaceState(null, '')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const meter = (page: VueWrapper) => page.get('.meter')

it('zeigt den Kontext oben rechts, seine Zahlen auf Antippen, und leert den Hauptchat', async () => {
  const page = await openPage()
  expect(meter(page).text()).toMatch(/^23\s?%$/)
  await meter(page).trigger('click')
  expect(page.get('.dock').text()).toContain('Kontext: 45.000 von 200.000 Token')
  // Der Rechner kennt danach keinen Hauptchat mehr.
  computer.rows.splice(0)
  computer.views.clear()
  await click(page, 'Chat leeren')
  expect(computer.sent.at(-1)?.body as RemoteAction).toMatchObject({ id: 'haupt', decision: 'clear' })
  expect(page.text()).toContain('Was steht an?')
  expect(page.text()).not.toContain('nicht mehr verfügbar')
  expect(page.find('.meter').exists()).toBe(false)
})

it('leert nicht, solange der Agent arbeitet, und bietet es an anderen Chats nicht an', async () => {
  Object.assign(computer.views.get('haupt')!, { status: 'running' })
  computer.add({ id: 'b', title: 'Suchindex' }, { writable: true, context })
  const page = await openPage()
  await meter(page).trigger('click')
  expect(button(page, 'Chat leeren').attributes('disabled')).toBeDefined()
  await openTab(page, 'Sessions')
  await open(page)
  await meter(page).trigger('click')
  expect(page.get('.dock').text()).toContain('Kontext:')
  expect(page.text()).not.toContain('Chat leeren')
})

it('zeigt beim Zurückkehren sofort den letzten Stand, ohne darauf etwas anzunehmen', async () => {
  const page = await openPage()
  await openTab(page, 'Sessions')
  computer.state.online = false
  await page.findAll('nav.tabs button')[0]!.trigger('click')
  expect(page.text()).toContain('Der Export fehlt.')
  await page.get('textarea').setValue('Weiter')
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
})

it('lädt eine Ansicht beim Öffnen einmal und sieht erst später nach, ob dabei etwas entging', async () => {
  const page = await openPage()
  const reads = () => computer.reads.filter((path) => path.includes('haupt') && !path.includes('events')).length
  expect(reads()).toBe(1)
  expect(page.get('.view h1').text()).toBe('minimap')
  await settle(1_000)
  expect(reads()).toBe(2)
  await settle(10_000)
  expect(reads()).toBe(2)
  computer.changed()
  await settle()
  expect(reads()).toBe(3)
})

it('meldet das Gerät erst nach einer Rückfrage ab', async () => {
  const page = await openPage()
  await openTab(page, 'Einstellungen')
  await click(page, 'Abmelden')
  expect(localStorage.getItem('minimap-profil')).toBe('zugang')
  await click(page, 'Abmelden')
  await settle()
  expect(localStorage.getItem('minimap-profil')).toBe('')
  expect(page.find('nav.tabs').exists()).toBe(false)
})
