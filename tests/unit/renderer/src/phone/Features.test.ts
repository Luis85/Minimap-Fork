// Die Ansicht „Features“ im Backlog (remote-control/325).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remotePaths } from '@src/shared/remote'
import type { RemoteFeature } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, narrow, openPage, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let fetched: ReturnType<typeof vi.fn<ReturnType<typeof fakeComputer>['fetch']>>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  computer.state.pulls = true
  fetched = vi.fn(computer.fetch)
  vi.stubGlobal('fetch', fetched)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const feature = (id: string, part: Partial<RemoteFeature> = {}): RemoteFeature => ({
  ...{ id, title: id, project: 'minimap', open: 3 },
  ...part
})
function fill(): void {
  computer.board.epics = ['Bau', 'Still'].map((id) => ({ id, project: 'minimap', title: id }))
  computer.board.features = [
    feature('Export', { epic: 'Bau', open: 62 }),
    feature('Suche', { epic: 'Bau', chat: 'waiting', waitingMs: 9_000_000, quietMs: 3_600_000 }),
    feature('Kosten', { epic: 'Bau' }),
    feature('Karten', { epic: 'Still' }),
    feature('Frei', { chat: 'running', quietMs: 7_200_000 })
  ]
  computer.addPull({ id: 'csv', number: 7, features: ['Export', 'Suche'], ci: 'failed', quietMs: 300_000 })
  computer.addPull({ id: 'pdf', number: 8, features: ['Export'], quietMs: 600_000 })
  computer.addPull({ id: 'groß', number: 9, features: ['Export', 'Suche', 'Kosten', 'Karten'], conflict: true })
  computer.addPull({ id: 'ohne', number: 10 })
}
const view = async (page: VueWrapper, name: 'work' | 'features'): Promise<void> => {
  await page.get('.master select[aria-label="Ansicht"]').setValue(name)
  await settle()
}
async function features(): Promise<VueWrapper> {
  fill()
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await view(page, 'features')
  return page
}
const text = (row: { text(): string }) => row.text().replace(/\s+/g, ' ')
const titles = (page: VueWrapper) => page.findAll('.master [data-slot=row-title]').map((row) => row.text())
const rowOf = (page: VueWrapper, title: string) =>
  page.findAll('.master [data-slot=row]').find((row) => row.get('[data-slot=row-title]').text() === title)!
const tap = async (page: VueWrapper, title: string): Promise<void> => {
  await rowOf(page, title).trigger('click')
  await settle()
}

describe('Umschalter', () => {
  it('steht als Erstes in der Reihe, und das Gerät merkt sich die Wahl', async () => {
    const page = await features()
    const names = () => page.findAll('.master .chips select').map((one) => one.attributes('aria-label'))
    expect(names()).toEqual(['Ansicht', 'Sortierung'])
    expect(page.findAll('.master select[aria-label="Sortierung"] option').map((one) => one.text())).toEqual([
      'Letzte Aktivität'
    ])
    page.unmount()
    const again = await openPage()
    await openTab(again, 'Backlog')
    expect(titles(again)[0]).toBe('Bau')
    await view(again, 'work')
    expect(titles(again)).toContain('ohne')
  })
  it('fragt nur in dieser Ansicht nach den Features', async () => {
    fill()
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    const asked = () => fetched.mock.calls.filter(([path]) => String(path) === remotePaths.pullFeatures).length
    expect(asked()).toBe(0)
    await view(page, 'features')
    expect(asked()).toBe(1)
  })
  it('lässt Stufe und Reihenfolge der anderen Ansicht, wie sie waren', async () => {
    fill()
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    await page.get('.master select[aria-label="Stufe"]').setValue('done')
    await view(page, 'features')
    expect(titles(page)[0]).toBe('Bau')
    await view(page, 'work')
    expect(page.get<HTMLSelectElement>('.master select[aria-label="Stufe"]').element.value).toBe('done')
  })
})

describe('Zeilen', () => {
  it('zeigen Epics, darunter Features, unten „Übergreifend“ und „Ohne Epic“', async () => {
    const page = await features()
    expect(titles(page)).toEqual(['Bau', 'Export', 'Suche', 'Still', 'Übergreifend', 'groß', 'Ohne Epic', 'Frei'])
    expect(text(rowOf(page, 'Still'))).toBe('Still1 Feature')
    expect(text(rowOf(page, 'groß'))).toContain('4 Features')
  })
  it('nennen am Feature Arbeit, offene Tickets, Aktivität und höchstens eine Besonderheit', async () => {
    const page = await features()
    expect(text(rowOf(page, 'Export'))).toMatch(/^Export2 in Arbeit62 offenvor 5 Min\. ?1 braucht dich$/)
    expect(text(rowOf(page, 'Frei'))).toMatch(/^Frei3 offenvor 2 Std\. ?Chat arbeitet$/)
    computer.pulls.rows = computer.pulls.rows.filter(({ id }) => id !== 'csv')
    await settle(15_000)
    expect(text(rowOf(page, 'Suche'))).toContain('Chat wartet auf deine Antwort')
  })
  it('klappen auf und holen auf Wunsch die übrigen Features dazu', async () => {
    const page = await features()
    await tap(page, 'Export')
    expect(titles(page).slice(0, 5)).toEqual(['Bau', 'Export', 'csv', 'pdf', 'Suche'])
    await click(page, '1 weitere anzeigen')
    expect(titles(page)).toContain('Kosten')
    await click(page, 'Weniger anzeigen')
    expect(titles(page)).not.toContain('Kosten')
  })
  it('nennen zugeklappt, wie viel darunter dich braucht, mit eigenem Stand für „Alles zuklappen“', async () => {
    const page = await features()
    await click(page, 'Alles zuklappen')
    expect(titles(page)).toEqual(['Bau', 'Still', 'Übergreifend', 'Ohne Epic'])
    expect(text(rowOf(page, 'Bau'))).toMatch(/^Bau3 Features ?2 darunter brauchen dich$/)
    expect(text(rowOf(page, 'Übergreifend'))).toMatch(/^Übergreifend1 in Arbeit ?1 darunter braucht dich$/)
    await view(page, 'work')
    expect(titles(page)).toHaveLength(4)
    await view(page, 'features')
    await click(page, 'Wieder aufklappen')
    expect(titles(page)).toContain('Export')
  })
})

it('zeigt mit „Braucht dich“ nur diese Features, das am längsten Wartende zuerst, so viele, wie dort steht', async () => {
  const page = await features()
  await click(page, 'Braucht dich · 2')
  expect(titles(page)).toEqual(['Suche', 'Export'])
  computer.board.features = [feature('Export', { epic: 'Bau' })]
  computer.pulls.rows = []
  computer.addPull({ id: 'pdf', features: ['Export'] })
  await settle(15_000)
  expect(titles(page)).toEqual(['Bau', 'Export'])
})

it('öffnet Arbeit mit einem Tipp und kehrt zu genau der Zeile zurück, von der man kam', async () => {
  narrow()
  const page = await features()
  await tap(page, 'Export')
  await tap(page, 'Suche')
  const same = () => page.findAll('.master [data-slot=row]').filter((row) => text(row).startsWith('csv'))
  expect(same()).toHaveLength(2)
  await same()[1]!.trigger('click')
  await settle()
  expect(page.get('.detail').text()).toContain('csv')
  await click(page, 'Zurück')
  expect(document.activeElement).toBe(same()[1]!.element)
})

it('sagt, wenn sich die Features nicht lesen lassen, und die Arbeit bleibt da', async () => {
  computer.addPull({ id: 'csv' })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await view(page, 'features')
  expect(page.get('.master [role=alert]').text()).toContain('Features nicht lesbar')
  await view(page, 'work')
  expect(titles(page)).toEqual(['csv'])
})
