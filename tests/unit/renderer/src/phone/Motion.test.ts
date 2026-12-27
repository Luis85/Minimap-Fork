/** Der Schalter „Tastatur messen“ (remote-control/219): nur auf iOS, höchstens zehn Minuten, mit der Zahl der Abläufe. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { narrow, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
  narrow()
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'standalone')
  Reflect.deleteProperty(navigator, 'maxTouchPoints')
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const toggle = (page: VueWrapper) =>
  page.findAll('[role="switch"]').find((item) => item.text().includes('Tastatur messen'))

it('steht auf dem iPhone, zählt, was ankam, und geht von selbst aus', async () => {
  Object.defineProperty(navigator, 'standalone', { value: true, configurable: true })
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true })
  vi.stubGlobal(
    'visualViewport',
    Object.assign(new EventTarget(), { width: 390, height: 780, pageTop: 0, offsetTop: 0, scale: 1 })
  )
  // Ohne Gleiten: Die Bewegung selbst prüft `VisibleArea.test.ts`.
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await toggle(page)!.trigger('click')
  expect(toggle(page)!.attributes('aria-checked')).toBe('true')
  const field = document.body.appendChild(document.createElement('textarea'))
  field.focus()
  await settle(1_500)
  field.remove()
  expect(computer.sent.filter(({ path }) => path === '/motion')).toHaveLength(1)
  expect(toggle(page)!.text()).toContain('1 am Rechner')
  await settle(10 * 60_000)
  expect(toggle(page)!.attributes('aria-checked')).toBe('false')
})

it('fehlt auf anderen Geräten', async () => {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  expect(toggle(page)).toBeUndefined()
})
