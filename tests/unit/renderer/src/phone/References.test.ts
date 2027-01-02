/** Verweise im Chat am Handy (remote-control/275): antippen, öffnen und an dieselbe Stelle zurück. */
import { enableAutoUnmount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { narrow, open, pairedPage, settle } from './phone-page'

const CHAT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  computer.state.pulls = true
  const pull = computer.addPull({ id: 'p', number: 12, title: 'CSV-Export' })
  const view = { description: '', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
  computer.pullViews.set('p', { row: pull, view: { ...view, tickets: { items: [], total: 0 } } })
  computer.add({ id: CHAT, title: 'Projektleitung', kind: 'native', project: 'minimap' }, { writable: true })
  computer.histories.set(CHAT, [
    { kind: 'message', role: 'user', text: 'Wie steht\nshop/7? Und #99?' },
    { kind: 'message', role: 'assistant', text: 'Zu shop/7 gibt es #12.' },
    { kind: 'message', role: 'user', text: 'Weiter' },
    { kind: 'message', role: 'assistant', text: '- shop/7 ist fertig' }
  ])
  computer.marks.set(CHAT, {
    links: { 'shop/7': { kind: 'ticket', ticket: 'shop/07' }, '#12': { kind: 'pull', pull } }
  })
  computer.linked.set(`${CHAT}/ticket/shop%2F07`, { title: '07: Kasse', text: 'Alle Spalten.' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const links = (page: VueWrapper) => page.findAll('.history [role=link]')
const heading = (page: VueWrapper) => page.findAll('h1').at(-1)!.text()
async function opened(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  return page
}
async function tap(target: Pick<DOMWrapper<Element>, 'trigger'>, event = 'click'): Promise<void> {
  await target.trigger(event)
  await settle()
}

it('zeigt nur, was der Rechner fand, als Link, mit Tastatur erreichbar', async () => {
  const page = await opened()
  expect(links(page).map((link) => link.text())).toEqual(['shop/7', 'shop/7', '#12', 'shop/7'])
  expect(links(page).every((link) => link.attributes('tabindex') === '0')).toBe(true)
  expect(page.get('.own .text').element.textContent).toBe('Wie steht\nshop/7? Und #99?')
})

it.each([0, 1, 3])('öffnet das Ticket und führt auf genau diesen Verweis zurück: der %i.', async (nth) => {
  const page = await opened()
  await tap(links(page)[nth]!)
  expect(page.text()).toContain('Alle Spalten.')
  await tap(page.get('button[aria-label="Zurück"]'))
  expect(heading(page)).toBe('Projektleitung')
  expect(document.activeElement).toBe(links(page)[nth]!.element)
})

it('öffnet den Pull Request, auch mit der Eingabetaste, und führt in den Chat zurück', async () => {
  const page = await opened()
  await tap(links(page)[2]!, 'keydown.enter')
  expect(page.text()).toContain('CSV-Export')
  await tap(page.get('button[aria-label="Zurück"]'))
  expect(heading(page)).toBe('Projektleitung')
  expect(document.activeElement).toBe(links(page)[2]!.element)
})

it('behält den Verweis, wenn der Rechner denselben Stand noch einmal schickt', async () => {
  const page = await opened()
  const before = links(page)[1]!.element
  computer.changed()
  await settle(1_000)
  expect(links(page)[1]!.element).toBe(before)
})
