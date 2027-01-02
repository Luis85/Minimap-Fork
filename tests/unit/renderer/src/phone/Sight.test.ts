// @vitest-environment happy-dom
/** Wann die Handyseite dem Rechner sagt, welche Session offen steht (remote-control/252). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SIGHT_MS } from '@src/shared/remote/sight'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let hidden = false
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
  hidden = false
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  computer = fakeComputer()
  computer.add({ id: 'chat', title: 'Geheimer Titel' }, { writable: true })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const last = () => computer.sights.at(-1)
async function hide(now: boolean): Promise<void> {
  hidden = now
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
}
async function opened(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  return page
}

it('meldet die geöffnete Session, für eine Liste keine', async () => {
  const page = await opened()
  expect(last()).toMatchObject({ shown: true, session: 'chat' })
  await click(page, 'Zurück')
  expect(last()).toMatchObject({ shown: true })
  expect(last()).not.toHaveProperty('session')
})

it('nimmt sie beim Sperren sofort zurück und meldet sie danach wieder', async () => {
  await opened()
  await hide(true)
  expect(last()).toMatchObject({ shown: false })
  expect(last()).not.toHaveProperty('session')
  await hide(false)
  expect(last()).toMatchObject({ shown: true, session: 'chat' })
  const steps = computer.sights.map(({ step }) => step)
  expect(steps).toEqual([...new Set(steps)].toSorted((a, b) => a - b))
})

it('meldet sich weiter, solange sie zu sehen ist, und verstummt danach', async () => {
  await opened()
  const before = computer.sights.length
  await settle(SIGHT_MS)
  expect(computer.sights).toHaveLength(before + 1)
  expect(last()).toMatchObject({ shown: true, session: 'chat' })
  await hide(true)
  const quiet = computer.sights.length
  await settle(3 * SIGHT_MS)
  expect(computer.sights).toHaveLength(quiet)
})

it('schickt nie Titel oder Text', async () => {
  await opened()
  for (const sight of computer.sights)
    expect(Object.keys(sight).every((key) => ['shown', 'session', 'step'].includes(key))).toBe(true)
})

it('schweigt, sobald es abgeschaltet ist, auch nach einem Neuladen', async () => {
  const page = await opened()
  await openTab(page, 'Einstellungen')
  const toggle = page.findAll('[role=switch]').find((one) => one.text().includes('Offene Session mitteilen'))!
  expect(toggle.attributes('aria-checked')).toBe('true')
  await toggle.trigger('click')
  expect(last()).toMatchObject({ shown: false })
  page.unmount()
  computer.sights.length = 0
  await opened()
  expect(computer.sights).toEqual([])
})
