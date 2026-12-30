// Vorgaben für neue Chats unter „Gerät“ (remote-control/45).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteOffer } from '@src/shared/remote'
import { fakeComputer } from '../../fake-computer'
import { openPage, openTab, pairedPage, settle } from '../../phone-page'

const A = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const offer: RemoteOffer = {
  worktree: true,
  providers: [
    {
      id: 'claude',
      state: 'ready',
      models: [
        { id: 'opus', efforts: ['low', 'high'], defaultEffort: 'high' },
        { id: 'haiku', efforts: [], defaultEffort: null }
      ],
      profiles: ['read-only', 'ask-first', 'allow-all']
    }
  ]
}
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  computer.state.start = true
  computer.projects.push({ id: A, name: 'minimap' })
  computer.offers.set(A, offer)
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const field = (page: VueWrapper, name: string, inside = '') =>
  page.find<HTMLSelectElement>(`${inside} select[aria-label="${name}"]`)
const value = (page: VueWrapper, name: string) => field(page, name, '.master').element.value

it('gilt sofort im unberührten Eingabefeld und nach dem Neuladen', async () => {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await field(page, 'Aufwand', '.master').setValue('low')
  await field(page, 'Berechtigungen', '.master').setValue('allow-all')
  await openTab(page, 'Chats')
  expect([value(page, 'Aufwand'), value(page, 'Berechtigungen')]).toEqual(['low', 'allow-all'])
  page.unmount()

  const again = await openPage()
  await openTab(again, 'Chats')
  expect([value(again, 'Aufwand'), value(again, 'Berechtigungen')]).toEqual(['low', 'allow-all'])
})

it('sperrt den Aufwand, wo das Modell keinen kennt, und merkt den Ordner', async () => {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await field(page, 'Modell', '.master').setValue('claude haiku')
  expect(field(page, 'Aufwand', '.master').element.disabled).toBe(true)
  await field(page, 'Arbeitsordner', '.master').setValue('worktree')
  expect(JSON.parse(localStorage.getItem('minimap-start-defaults') ?? '')).toEqual({
    provider: 'claude',
    model: 'haiku',
    folder: 'worktree'
  })
})

/** Die Beschriftungen und ob ihre Auswahl gesperrt ist. */
const fields = (page: VueWrapper) =>
  page
    .findAll<HTMLSelectElement>('[data-slot=of-device] select')
    .map(({ element }) => [
      element.getAttribute('aria-label'),
      element.matches(':disabled') || !!element.closest('fieldset:disabled')
    ])
const all = (locked: boolean) => ['Modell', 'Aufwand', 'Berechtigungen', 'Arbeitsordner'].map((name) => [name, locked])
/** Hält alle Antworten des Rechners auf Projekte und Angebot an. */
function hold(): () => void {
  let release = () => {}
  const waiting = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path === '/projects' || path.startsWith('/offer')) await waiting
    return computer.fetch(path, init)
  })
  return release
}

it('steht vom ersten Bild an da, erst leer und gesperrt, beim nächsten Öffnen mit den letzten Werten', async () => {
  const page = await pairedPage()
  const answer = hold()
  await openTab(page, 'Einstellungen')
  expect(fields(page)).toEqual(all(true))
  expect(page.get('[aria-busy="true"] [role="status"]').text()).toBe('Lädt …')
  answer()
  await settle()
  expect(fields(page)).toEqual(all(false))
  await openTab(page, 'Chats')

  const later = hold()
  await openTab(page, 'Einstellungen')
  expect(value(page, 'Modell')).toBe('claude opus')
  expect(fields(page)).toEqual(all(true))
  later()
  await settle()
  expect(fields(page)).toEqual(all(false))
})

it('steht nach dem Neuladen sofort da, bevor der Rechner die Rechte nennt', async () => {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  page.unmount()
  vi.stubGlobal('fetch', () => new Promise(() => {}))
  const again = await openPage()
  expect(fields(again)).toEqual(all(true))
})

it.each([
  ['Kein Projekt geöffnet', () => void computer.projects.splice(0)],
  ['Angebot nicht lesbar', () => computer.offers.clear()]
])('nennt am selben Platz den Grund: %s', async (reason, prepare) => {
  const page = await pairedPage()
  prepare()
  await openTab(page, 'Einstellungen')
  expect(page.get('[data-slot=of-device] section [role="status"]').text()).toBe(reason)
  expect(fields(page)).toEqual(all(true))
})

it('fehlt ohne das Recht zu starten und übergeht Unlesbares', async () => {
  localStorage.setItem('minimap-start-defaults', '{"profile":"alles"}')
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  expect(field(page, 'Berechtigungen', '.master').element.value).toBe('ask-first')
  page.unmount()
  computer.state.start = false
  const reading = await pairedPage()
  await openTab(reading, 'Einstellungen')
  expect(field(reading, 'Modell', '.master').exists()).toBe(false)
})
