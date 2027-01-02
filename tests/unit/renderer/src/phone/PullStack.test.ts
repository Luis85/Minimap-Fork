// Backlog „Nach Aufbau“ (remote-control/319): der Baum aus den Branches, nur zum Lesen.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { remotePaths } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { narrow, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, control: true })
  vi.stubGlobal('fetch', computer.fetch)
  // Nach Aufbau steht Zwei unter Eins, in der eigenen Ordnung Eins unter Drei.
  computer.addPull({ id: '1', title: 'Eins', number: 11, branch: 'eins', base: 'main', quietMs: 9000, under: '3' })
  computer.addPull({ id: '2', title: 'Zwei', number: 12, branch: 'zwei', base: 'eins', quietMs: 2000 })
  computer.addPull({ id: '3', title: 'Drei', number: 13, branch: 'drei', base: 'release', quietMs: 5000 })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const rows = () => page.findAll('.master ul > li')
const shape = () =>
  rows().map(
    (row) => '·'.repeat(Number(row.attributes('aria-level') ?? 1) - 1) + row.get('[data-slot=row-title]').text()
  )
const onto = () => page.findAll('[data-slot=row-onto]').map((one) => one.text())
const headings = () => page.findAll('.master h2').map((one) => one.text())
const note = () => page.find('.master [role=status].line-clamp-4')
async function sortBy(value: string): Promise<void> {
  await page.get('select[aria-label="Sortierung"]').setValue(value)
  await settle()
}
async function backlog(): Promise<void> {
  page = await pairedPage()
  await openTab(page, 'Backlog')
}
const finger = (type: string) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'touch',
    clientX: 100,
    clientY: 130
  })

it('zeigt je Ziel den Baum und nennt statt der Aktivität, worauf jeder aufbaut', async () => {
  await backlog()
  await sortBy('stack')
  expect(headings()).toEqual(['main', 'release'])
  expect(shape()).toEqual(['Eins', '·Zwei', 'Drei'])
  expect(onto()).toEqual(['auf main', 'auf #11', 'auf release'])
})

it('hebt nichts an und sagt nach langem Drücken, warum; ordnen geht auch über kein Menü', async () => {
  await backlog()
  expect(page.findAll('button[aria-label^="Aktionen:"]').length).toBeGreaterThan(0)
  await sortBy('stack')
  expect(page.findAll('button[aria-label^="Aktionen:"]')).toHaveLength(0)
  rows()[0]!.get('[data-slot=row]').element.dispatchEvent(finger('pointerdown'))
  await vi.advanceTimersByTimeAsync(500)
  expect(note().text()).toContain('Ziehen geht in den anderen Sortierungen')
  expect(page.find('[data-lifted]').exists()).toBe(false)
  document.dispatchEvent(finger('pointerup'))
  await settle()
  expect(computer.sent.some(({ path }) => path === remotePaths.arrange)).toBe(false)
  await sortBy('activity')
  expect(note().exists()).toBe(false)
})

it('lässt den eigenen Baum beim Wechseln, wie er ist, und merkt sich Zugeklapptes getrennt', async () => {
  await backlog()
  const own = shape()
  expect(own).toEqual(['Zwei', 'Drei', '·Eins'])
  await sortBy('stack')
  await page.get('[data-slot=fold]').trigger('click')
  expect(shape()).toEqual(['Eins', 'Drei'])
  await sortBy('activity')
  expect(shape()).toEqual(own)
  await sortBy('stack')
  expect(shape()).toEqual(['Eins', 'Drei'])
})
