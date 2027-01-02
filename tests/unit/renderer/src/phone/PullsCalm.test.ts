// Ein neuer Stand kommt im Backlog ruhig an: angekündigt vom Abgleichzeichen (remote-control/355), nie unter dem Finger (354).
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true })
  computer.addPull({ id: 'a', number: 12, title: 'CSV-Export', quietMs: 60_000 })
  computer.addPull({ id: 'z', title: 'Hilfe', quietMs: 120_000 })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

type Page = Awaited<ReturnType<typeof pairedPage>>
const titles = (page: Page) => page.findAll('.scroll:not([aria-hidden]) [data-slot=row-title]').map((row) => row.text())
const sign = (page: Page) => page.get('[aria-label="Abgleichen"]')
const turns = (page: Page) => sign(page).html().includes('animate-spin')
/** Antworten auf Fragen nach der Liste dauern so lange. */
function slowList(ms: number, fails = false) {
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    if (/\/pull(s|-features)$/.test(new URL(url, 'http://rechner').pathname)) {
      await new Promise((resolve) => setTimeout(resolve, ms))
      if (fails) return new Response('{}', { status: 500 })
    }
    return computer.fetch(url, options)
  })
}
function touch(type: 'touchstart' | 'touchend'): void {
  const event = new Event(type, { bubbles: true })
  Object.assign(event, { touches: type === 'touchstart' ? [{}] : [] })
  document.body.dispatchEvent(event)
}
async function backlog(): Promise<Page> {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await settle(1000)
  expect(turns(page)).toBe(false)
  return page
}

describe('Abgleichzeichen', () => {
  it('dreht sich beim Laden von selbst, bleibt bedienbar und beendet seine Umdrehung', async () => {
    const page = await backlog()
    slowList(300)
    await settle(14_100)
    expect(turns(page)).toBe(true)
    expect(sign(page).attributes()).toMatchObject({ 'aria-busy': 'false' })
    expect(sign(page).attributes('disabled')).toBeUndefined()
    await settle(500)
    expect(turns(page)).toBe(true)
    await settle(600)
    expect(turns(page)).toBe(false)
  })

  it('dreht sich beim Öffnen des Backlogs und beim Zurückkehren in die App', async () => {
    const page = await pairedPage()
    slowList(300)
    await openTab(page, 'Backlog')
    expect(turns(page)).toBe(true)
    await settle(2000)
    expect(turns(page)).toBe(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await settle()
    expect(turns(page)).toBe(true)
  })

  it('dreht sich beim Wechsel zu „Features“; mit „Bewegung reduzieren“ zeigt es das Laden ohne Drehung', async () => {
    const page = await backlog()
    slowList(300)
    await page.get('.master select[aria-label="Ansicht"]').setValue('features')
    await settle()
    expect(sign(page).html()).toContain('motion-safe:animate-spin motion-reduce:opacity-50')
  })

  it('steht still, wenn das Laden scheitert', async () => {
    const page = await backlog()
    slowList(300, true)
    await settle(14_100)
    expect(turns(page)).toBe(true)
    await settle(300)
    expect(turns(page)).toBe(false)
  })

  it('sagt Vorlesern nur einen verlangten Abgleich', async () => {
    const page = await backlog()
    slowList(300)
    await click(page, 'Abgleichen')
    expect(sign(page).attributes()).toMatchObject({ 'aria-busy': 'true' })
    expect(turns(page)).toBe(true)
    await settle(2000)
    expect(sign(page).attributes()).toMatchObject({ 'aria-busy': 'false' })
  })
})

describe('Neuer Stand', () => {
  const arrives = () => computer.addPull({ id: 'neu', title: 'Import', quietMs: 0 })

  it('wartet, solange ein Finger aufliegt, und kommt direkt danach', async () => {
    const page = await backlog()
    arrives()
    touch('touchstart')
    await settle(16_000 - 8000)
    touch('touchstart')
    await settle(8000)
    expect(titles(page)).toEqual(['CSV-Export', 'Hilfe'])
    touch('touchend')
    await settle(400)
    expect(titles(page)).toEqual(['Import', 'CSV-Export', 'Hilfe'])
  })

  it('wartet, solange die Liste rollt oder ein Menü offen ist', async () => {
    const page = await backlog()
    arrives()
    await settle(13_900)
    for (let i = 0; i < 6; i++) {
      document.dispatchEvent(new Event('scroll'))
      await settle(100)
    }
    expect(titles(page)).not.toContain('Import')
    await settle(400)
    expect(titles(page)).toContain('Import')
    computer.addPull({ id: 'zwei', title: 'Druck', quietMs: 0 })
    const menu = document.createElement('div')
    menu.setAttribute('role', 'menu')
    document.body.append(menu)
    await settle(16_000)
    expect(titles(page)).not.toContain('Druck')
    menu.remove()
    await settle(200)
    expect(titles(page)).toContain('Druck')
  })

  it('blendet bei einem anderen Stand über: der alte vergeht darüber, der neue ist gleich bedienbar', async () => {
    const page = await backlog()
    const ghost = () => document.querySelector<HTMLElement>('.scroll[aria-hidden=true]')
    await settle(15_000)
    expect(ghost()).toBeNull()
    arrives()
    for (let step = 0; step < 200 && !ghost(); step++) await settle(100)
    expect(ghost()?.textContent).not.toContain('Import')
    expect(ghost()?.style.pointerEvents).toBe('none')
    expect(page.find('.scroll:not([aria-hidden])').text()).toContain('Import')
    await settle(180)
    expect(ghost()).toBeNull()
  })
})
