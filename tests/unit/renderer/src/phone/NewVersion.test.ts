/** Der Hinweis auf eine neuere Fassung der Seite, auf dem Handy (remote-control/123). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { MockInstance } from 'vitest'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle } from './phone-page'

const RECONNECT_MS = 2_000
let computer: ReturnType<typeof fakeComputer>
let reload: MockInstance
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  computer.add({ id: 'chat', title: 'Umsetzung' }, { writable: true, images: true })
  vi.stubGlobal('fetch', computer.fetch)
  reload = vi.spyOn(location, 'reload').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})
/** Der Rechner startet mit dieser Fassung neu; das Handy verbindet sich wieder. */
async function updated(page: string): Promise<void> {
  computer.state.page = page
  computer.drop()
  await settle(RECONNECT_MS)
}
const shows = (page: VueWrapper): boolean => page.find('[data-slot=newer]').exists()
/** Ein Tipp auf den Hinweis im Kopf öffnet das Blatt mit „Neu laden“. */
async function look(page: VueWrapper): Promise<void> {
  await page.get('[data-slot=newer]').trigger('click')
  await settle()
}

it('nennt eine neuere Fassung nach dem Wiederverbinden, je Fassung einmal, und lädt nie von selbst', async () => {
  const page = await pairedPage()
  await updated('alt')
  expect(shows(page)).toBe(false)
  await updated('neu')
  expect(shows(page)).toBe(true)
  await look(page)
  await click(page, 'Schließen')
  expect(shows(page)).toBe(false)
  await updated('neu')
  expect(shows(page)).toBe(false)
  await updated('noch neuer')
  expect(shows(page)).toBe(true)
  await settle(60_000)
  expect(reload).not.toHaveBeenCalled()
  await look(page)
  await click(page, 'Neu laden')
  expect(reload).toHaveBeenCalledOnce()
})

it('schweigt bei einem Rechner, der keine Fassung nennt', async () => {
  computer.state.page = ''
  expect(shows(await pairedPage())).toBe(false)
})

it('warnt vor dem Verlust ausgewählter Anhänge und lädt erst beim zweiten Tipp', async () => {
  computer.state.page = 'neu'
  const page = await pairedPage()
  await open(page)
  const paste = new Event('paste', { bubbles: true, cancelable: true })
  const files = [new File(['a'], 'notiz.txt', { type: 'text/plain' })]
  Object.assign(paste, { clipboardData: { files, items: [], getData: () => '' } })
  page.get('textarea').element.dispatchEvent(paste)
  await settle()
  expect(page.text()).toContain('notiz.txt')
  await look(page)
  await click(page, 'Neu laden')
  expect(page.text()).toContain('Ausgewählte Anhänge gehen verloren')
  expect(reload).not.toHaveBeenCalled()
  await click(page, 'Neu laden')
  expect(reload).toHaveBeenCalledOnce()
})

it('lädt nicht, solange ein Auftrag unterwegs ist', async () => {
  computer.state.page = 'neu'
  const page = await pairedPage()
  await open(page)
  let arrive = (): void => {}
  const answered = new Promise<void>((resolve) => (arrive = resolve))
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (init.method === 'POST') await answered
    return computer.fetch(path, init)
  })
  await page.get('textarea').setValue('Weiter')
  await click(page, 'Senden')
  await look(page)
  expect(button(page, 'Neu laden').attributes('disabled')).toBeDefined()
  arrive()
  await settle()
  expect(button(page, 'Neu laden').attributes('disabled')).toBeUndefined()
})
