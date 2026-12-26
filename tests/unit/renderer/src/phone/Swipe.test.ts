// Wischgesten der installierten Seite (remote-control/201): vom linken Rand zurück, vom rechten wieder vor.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
const WIDTH = 390
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  installed(true)
  vi.stubGlobal('innerWidth', WIDTH)
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, start: true })
  computer.add({ id: 'a', title: 'Suchindex' }, { writable: true })
  vi.stubGlobal('fetch', computer.fetch)
  // Der Browser geht im Verlauf und meldet die neue Stelle; happy-dom tut beides nicht.
  vi.spyOn(history, 'forward').mockImplementation(() => void step(1))
  vi.spyOn(history, 'go').mockImplementation((by = 0) => void step(by))
})
afterEach(() => {
  Reflect.deleteProperty(navigator, 'standalone')
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

function installed(on: boolean): void {
  Object.defineProperty(navigator, 'standalone', { value: on, configurable: true })
}
function step(by: number): void {
  const state = { place: (history.state as { place: number }).place + by }
  history.replaceState(state, '')
  dispatchEvent(new PopStateEvent('popstate', { state }))
}

let clock = 0
function touch(on: Element, type: string, x: number, y: number, cancelable = true): Event {
  const event = new Event(type, { bubbles: true, cancelable })
  const touches = type === 'touchend' ? [] : [{ identifier: 1, clientX: x, clientY: y }]
  Object.defineProperties(event, { touches: { value: touches }, timeStamp: { value: (clock += 50) } })
  on.dispatchEvent(event)
  return event
}
/** Zieht langsam über die genannten Stellen und lässt los. */
async function swipe(on: Element, ...path: [number, number][]): Promise<void> {
  const [first, ...rest] = path as [[number, number], ...[number, number][]]
  touch(on, 'touchstart', ...first)
  for (const at of rest) touch(on, 'touchmove', ...at)
  touch(on, 'touchend', 0, 0)
  await settle()
}
const content = (page: VueWrapper) => page.get('.panes .scroll').element
const inView = (page: VueWrapper) => page.get('.view .scroll').element
const back = (page: VueWrapper) => swipe(inView(page), [5, 300], [40, 302], [90, 305], [120, 305])
const forward = (page: VueWrapper) => swipe(content(page), [385, 300], [350, 302], [300, 305], [270, 305])
const heading = (page: VueWrapper) => (page.find('.view h1').exists() ? page.get('.view h1').text() : undefined)

it('geht vom linken Rand zurück wie der Knopf und vom rechten wieder vor, mit dem angefangenen Text', async () => {
  const page = await pairedPage()
  await open(page)
  await page.get('.view textarea').setValue('Angefangen')
  await back(page)
  expect(heading(page)).toBeUndefined()
  expect(document.activeElement?.textContent).toContain('Suchindex')
  await forward(page)
  expect(heading(page)).toBe('Suchindex')
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Angefangen')
  // Der Knopf bleibt.
  await click(page, 'Zurück')
  expect(heading(page)).toBeUndefined()
})

it('geht von den Chats zu den Projekten und dort nicht weiter', async () => {
  const page = await pairedPage()
  const fromEdge = () => swipe(content(page), [5, 300], [60, 300], [150, 300])
  await fromEdge()
  expect(page.get('nav.tabs [aria-current]').text()).toBe('Projekte')
  vi.mocked(history.go).mockClear()
  await fromEdge()
  expect(page.get('nav.tabs [aria-current]').text()).toBe('Projekte')
  expect(history.go).not.toHaveBeenCalled()
})

it('tut ohne Zurück oder Vor nichts, auch nicht zwischen den Reitern', async () => {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await swipe(content(page), [5, 300], [60, 300], [150, 300])
  await forward(page)
  expect(page.get('nav.tabs [aria-current]').text()).toBe('Einstellungen')
  expect(history.go).not.toHaveBeenCalled()
  expect(history.forward).not.toHaveBeenCalled()
})

it('führt aus einem Pull Request zurück ins Backlog', async () => {
  const view = { description: '', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
  const row = computer.addPull({ id: 'p', number: 12, title: 'CSV-Export' })
  computer.pullViews.set('p', { row, view: { ...view, tickets: { items: [], total: 0 } } })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  expect(heading(page)).toBe('CSV-Export')
  await back(page)
  expect(heading(page)).toBeUndefined()
  expect(page.get('nav.tabs [aria-current]').text()).toBe('Backlog')
})

it.each<[string, [number, number][]]>([
  [
    'senkrechtes Rollen am Rand',
    [
      [5, 300],
      [8, 330],
      [90, 400]
    ]
  ],
  [
    'ein Wisch mitten im Inhalt',
    [
      [60, 300],
      [120, 300],
      [220, 300]
    ]
  ],
  [
    'ein abgebrochener',
    [
      [5, 300],
      [90, 300],
      [40, 300],
      [20, 300]
    ]
  ],
  ['ein Tipper', [[5, 300]]]
])('%s löst keinen Wechsel aus', async (_name, path) => {
  const page = await pairedPage()
  await open(page)
  await swipe(inView(page), ...path)
  expect(heading(page)).toBe('Suchindex')
  expect(page.find('.hint').exists()).toBe(false)
})

it('überlässt dem Browser, was schon rollt, und markiertem Text den Finger', async () => {
  const page = await pairedPage()
  await open(page)
  const on = inView(page)
  touch(on, 'touchstart', 5, 300)
  touch(on, 'touchmove', 90, 300, false)
  touch(on, 'touchend', 0, 0)
  const field = page.get<HTMLTextAreaElement>('.view textarea')
  await field.setValue('Ein Auftrag')
  field.element.setSelectionRange(0, 3)
  await swipe(field.element, [5, 700], [60, 700], [150, 700])
  expect(heading(page)).toBe('Suchindex')
})

it('zeigt beim Ziehen, ob der Wisch gilt', async () => {
  const page = await pairedPage()
  await open(page)
  const on = inView(page)
  touch(on, 'touchstart', 5, 300)
  // Unterdrückt das Rollen, sobald er einer ist.
  expect(touch(on, 'touchmove', 41, 300).defaultPrevented).toBe(true)
  await settle()
  expect(page.get('.hint').classes()).toEqual(['hint', 'left'])
  touch(on, 'touchmove', 95, 300)
  await settle()
  expect(page.get('.hint').classes()).toContain('counts')
  touch(on, 'touchcancel', 95, 300)
  await settle()
  expect(page.find('.hint').exists()).toBe(false)
  expect(heading(page)).toBe('Suchindex')
})

it('gilt auch, wenn das berührte Element dabei verschwindet, und nie doppelt', async () => {
  const page = await pairedPage()
  await open(page)
  const on = inView(page).appendChild(document.createElement('p'))
  touch(on, 'touchstart', 5, 300)
  touch(on, 'touchmove', 95, 300)
  // Liefert iOS die Geste doch selbst, ist der Schritt getan.
  step(-1)
  on.remove()
  touch(on, 'touchend', 0, 0)
  await settle()
  expect(heading(page)).toBeUndefined()
  expect(history.go).not.toHaveBeenCalled()
})

it('lässt in Safari und auf Android dem Browser seine eigene Geste', async () => {
  installed(false)
  const page = await pairedPage()
  await open(page)
  await back(page)
  expect(heading(page)).toBe('Suchindex')
})

/** happy-dom kennt keine Höhen: Der Inhalt ist 2000 px hoch, sobald er da ist, das Bild 500. */
function heights(): void {
  const tops = new WeakMap<Element, number>()
  const most = (element: Element) => (element.childElementCount ? 1500 : 0)
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(2000)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500)
  vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
    return tops.get(this) ?? 0
  })
  vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, top: number) {
    tops.set(this, Math.min(Math.max(0, top), most(this)))
    this.dispatchEvent(new Event('scroll'))
  })
}

it('steht nach Zurück und Vor wieder an der Leseposition; neu geöffnet beginnt es am Ende', async () => {
  heights()
  const page = await pairedPage()
  await open(page)
  inView(page).scrollTop = 420
  await back(page)
  await forward(page)
  expect(inView(page).scrollTop).toBe(420)
  await back(page)
  await open(page)
  expect(inView(page).scrollTop).not.toBe(420)
})

it('folgt nach Zurück und Vor wieder dem Ende, wenn man dort las', async () => {
  heights()
  const page = await pairedPage()
  await open(page)
  inView(page).scrollTop = 1500
  await back(page)
  await forward(page)
  expect(page.find('.to-end').exists()).toBe(false)
})
