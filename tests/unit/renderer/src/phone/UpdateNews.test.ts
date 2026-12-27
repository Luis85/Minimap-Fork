// Was das Handy unter „Einstellungen“ zum Update der App sagt (remote-control/122).
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { fakeComputer } from './fake-computer'
import { narrow, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const rows = () => page.findAll('[data-slot=fact]').map((row) => row.text())

it('sagt nach einem Rückfall, dass das Update gescheitert ist und welcher Stand läuft', async () => {
  computer.state.update = { failed: { target: 'a'.repeat(40), running: 'b'.repeat(40) } }
  page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await settle()
  expect(rows()).toEqual(expect.arrayContaining(['Letztes UpdateGescheitert', 'Aktueller Standbbbbbbbbbb']))
})

it('nennt den Grund, solange ein Update anhält, und sonst nichts', async () => {
  computer.state.update = { held: 'dependencies' }
  page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await settle()
  expect(rows()).toContain('Updates angehaltenNeue Abhängigkeiten installieren')
  computer.state.update = { held: 'backup' }
  await vi.advanceTimersByTimeAsync(30_000)
  expect(rows()).toContain('Updates angehaltenChats nicht gesichert')
  computer.state.update = {}
  await vi.advanceTimersByTimeAsync(30_000)
  expect(page.text()).not.toMatch(/Update/)
})
