// Zurück-Geste und Neuladen (remote-control/18): Das Handy bleibt, wo es war.
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openPage, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, start: true })
  computer.add({ id: 'a', title: 'Suchindex' }, { writable: true })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

/** Was der Browser bei der Zurück-Geste meldet: den Eintrag davor. */
async function gesture(place: number): Promise<void> {
  history.replaceState({ place }, '')
  dispatchEvent(new PopStateEvent('popstate', { state: { place } }))
  await settle()
}

it('schließt mit der Zurück-Geste die Session und setzt den Fokus auf ihre Zeile', async () => {
  const page = await pairedPage()
  const push = vi.spyOn(history, 'pushState')
  await open(page)
  expect(push).toHaveBeenCalledOnce()
  expect(page.find('.view h1').text()).toBe('Suchindex')
  await gesture(0)
  expect(page.find('.view').exists()).toBe(false)
  expect(document.activeElement?.textContent).toContain('Suchindex')
})

it('geht mit „Zurück“ im Verlauf zurück und legt beim Wechsel der Reiter nichts an', async () => {
  const page = await pairedPage()
  await open(page)
  const back = vi.spyOn(history, 'go').mockImplementation(() => {})
  await click(page, 'Zurück')
  expect(back).toHaveBeenCalledWith(-1)
  expect(page.find('.view').exists()).toBe(false)
  const push = vi.spyOn(history, 'pushState')
  await click(page, 'Gerät')
  expect(push).not.toHaveBeenCalled()
})

it('steht nach dem Neuladen in derselben Session mit dem angefangenen Text', async () => {
  const page = await pairedPage()
  await open(page)
  await page.get('textarea').setValue('Angefangen')
  page.unmount()
  const again = await openPage()
  expect(again.get('.view h1').text()).toBe('Suchindex')
  expect(again.get('textarea').element.value).toBe('Angefangen')
  await gesture(0)
  expect(again.find('.view').exists()).toBe(false)
})

it('steht nach dem Neuladen im neuen Chat mit dem angefangenen Auftrag', async () => {
  const page = await pairedPage()
  await click(page, 'Neue Session')
  await page.get('textarea').setValue('Prüfe die Tests')
  page.unmount()
  expect((await openPage()).get('textarea').element.value).toBe('Prüfe die Tests')
})

it('vergisst alles, sobald der Zugang nicht mehr gilt, und liest nichts Fremdes', async () => {
  const page = await pairedPage()
  await open(page)
  await page.get('textarea').setValue('Geheim')
  page.unmount()
  localStorage.clear()
  const locked = await openPage()
  expect(sessionStorage.getItem('minimap-place')).toBeNull()
  locked.unmount()
  sessionStorage.setItem('minimap-place', '{"routes":[{"tab":"fremd"}]}')
  localStorage.setItem('minimap-profil', 'zugang')
  expect((await openPage()).find('.view').exists()).toBe(false)
})
