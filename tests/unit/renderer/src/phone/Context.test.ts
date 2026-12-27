/** Der belegte Kontext im Kopf und der Weg ins Archiv auf dem Handy (remote-control/58, 67). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import type { RemoteAction, RemoteView } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, openMenu, openPage, openTab, pairedPage, settle, way } from './phone-page'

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
  computer.add({ id: 'chat', title: 'Export', projectId: A, nth: 1 }, { writable: true, context })
  computer.histories.set('chat', [{ kind: 'message', role: 'assistant', text: 'Der Export fehlt.' }])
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

it('zeigt den Kontext oben rechts, seine Zahlen auf Antippen, und archiviert den Chat mit seinen Zweigen', async () => {
  computer.add({ id: 'b', title: 'Format', projectId: A, nth: 2, origins: [{ session: 'chat' }] })
  computer.add({ id: 'c', title: 'Anderes', projectId: A, nth: 3 })
  const page = await pairedPage()
  await open(page)
  // Am Knopf nur der Kreis (273); die Zahl hören Vorleser.
  expect(meter(page).text()).toBe('')
  expect(meter(page).attributes('aria-label')).toMatch(/23\s%$/)
  await meter(page).trigger('click')
  expect(page.get('dialog').text()).toContain('45.000 von 200.000 Token')
  await click(page, 'Schließen')
  await openMenu(page, 'Mit 1 Zweig archivieren')
  expect(page.get('.dock').text()).toContain('Mit 1 Zweig archivieren?')
  expect(computer.actions()).toEqual([])
  await settle(GUARD_MS)
  await click(page, 'Archivieren')
  expect(computer.sent.at(-1)?.body as RemoteAction).toMatchObject({ id: 'chat', decision: 'archive' })
  // Noch bevor die nächste Liste es sagt.
  expect(page.findAll('[data-slot=row-title]').map((row) => row.text())).toEqual(['Anderes'])
  expect(page.text()).not.toContain('nicht mehr verfügbar')
})

// remote-control/241
it('zeigt auch einen berechneten Wert, seine Stufe ohne Farbe und unterscheidet „nicht gemessen“ von 0 %', async () => {
  const view = computer.views.get('chat')!
  view.context = { ...context, fraction: 0.96, used: 192_000, estimated: true, level: 3 }
  const page = await pairedPage()
  await open(page)
  expect(meter(page).text()).toBe('')
  expect(meter(page).attributes('aria-label')).toMatch(/ca\. 96\s%, Geschätzt, Fast voll$/)
  expect(meter(page).find('path').exists()).toBe(true)
  await meter(page).trigger('click')
  expect(page.get('dialog').text()).toMatch(/ca\. 96\s%/)
  expect(page.get('dialog').text()).toContain('Geschätzt · Fast voll')
  const arcs = async (next: RemoteView['context']) => {
    view.context = next
    computer.changed()
    await settle(1_000)
    expect(meter(page).text()).toBe('')
    return meter(page)
      .findAll('circle')
      .map((circle) => circle.attributes('stroke-dasharray'))
  }
  expect(await arcs({ ...context, used: 0, fraction: 0 })).toEqual([undefined, '0 100'])
  expect(await arcs(undefined)).toEqual(['2.1 2'])
})

it('archiviert nicht, solange der Agent arbeitet, und bietet es ohne das Recht und bei fremden Sessions nicht an', async () => {
  Object.assign(computer.views.get('chat')!, { status: 'running' })
  const page = await pairedPage()
  await open(page)
  await openMenu(page, 'Archivieren')
  expect(way(page, 'Archivieren')!.text()).toContain('Der Agent arbeitet noch')
  expect(way(page, 'Archivieren')!.attributes('aria-disabled')).toBe('true')
  expect(page.find('.dock [role="group"]').exists()).toBe(false)
  expect(computer.actions()).toEqual([])
  page.unmount()
  Object.assign(computer.views.get('chat')!, { status: 'needs-you' })
  const asking = await pairedPage()
  await open(asking)
  await openMenu(asking)
  expect(way(asking, 'Archivieren')!.text()).toContain('Eine Frage ist offen')
  asking.unmount()
  delete computer.rows[0]!.projectId
  const other = await pairedPage()
  await open(other)
  await openMenu(other)
  expect(way(other, 'Archivieren')).toBeUndefined()
  other.unmount()
  computer.rows[0]!.projectId = A
  computer.state.control = false
  const reading = await pairedPage()
  await open(reading)
  if (reading.find('[data-slot="menu-button"]').exists()) await openMenu(reading)
  expect(way(reading, 'Archivieren')).toBeUndefined()
})

it('zeigt beim Zurückkehren sofort den letzten Stand, ohne darauf etwas anzunehmen', async () => {
  const page = await pairedPage()
  await open(page)
  await openTab(page, 'Chats')
  computer.state.online = false
  await page.get('[data-slot=row]').trigger('click')
  expect(page.text()).toContain('Der Export fehlt.')
  await page.get('textarea').setValue('Weiter')
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
})

it('lädt eine Ansicht beim Öffnen einmal und sieht erst später nach, ob dabei etwas entging', async () => {
  const page = await pairedPage()
  await open(page)
  const reads = () => computer.reads.filter((path) => path === '/chat/chat').length
  expect(reads()).toBe(1)
  expect(page.get('.view h1').text()).toBe('Export')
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
