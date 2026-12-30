/** Der Weg zur Mindmap: im Eingabefeld des Chats (remote-control/307), im Kopf von Pull Request und Ticket (274). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle } from './phone-page'

const P = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, start: true })
  computer.projects.push({ id: P, name: 'minimap' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
let nth = 0
const chat = (id: string, title: string, from?: string): RemoteRow =>
  computer.add(
    { ...{ id, title, projectId: P, nth: ++nth }, ...(from !== undefined && { origins: [{ session: from }] }) },
    { writable: true }
  ) as unknown as RemoteRow
const knob = (page: VueWrapper) => page.find('.view [data-slot=map-button]')
const heading = (page: VueWrapper) => page.get('.view h1').text()
async function tap(page: VueWrapper): Promise<void> {
  await knob(page).trigger('click')
  await settle()
}
async function back(page: VueWrapper): Promise<void> {
  await click(page, 'Zurück')
  await settle()
}

const way = (page: VueWrapper) => page.find('.view .phone-composer .beside .way')
const field = (page: VueWrapper) => page.get<HTMLTextAreaElement>('.view textarea')
async function cross(page: VueWrapper): Promise<void> {
  await way(page).trigger('click')
  await settle()
}

/** Die Knöpfe des Eingabefelds, wie Vorleser und Tab-Taste sie treffen. */
const row = (page: VueWrapper) =>
  page
    .get('.view .phone-composer')
    .findAll('button, select')
    .map((one) => one.attributes('aria-label')?.replace(/[:,].*/, ''))

it('steht direkt vor „Senden“, „PR erstellen“ und „Abzweigen“ davor', async () => {
  chat(P, 'Export')
  Object.assign(computer.state, { control: true })
  computer.places.set(P, { repository: 'example/minimap', isPublic: true })
  computer.works.set(P, { title: 'Export', files: ['a.ts'], total: 1, version: 'a'.repeat(64) })
  computer.histories.set(P, [{ kind: 'message', role: 'assistant', text: 'Fertig.' }])
  const page = await pairedPage()
  await open(page)
  await settle()
  expect(row(page).slice(-2)).toEqual(['PR erstellen', 'Senden'])
  chat('b', 'Format', P)
  computer.changed()
  await settle(10_000)
  expect(row(page).slice(-3)).toEqual(['PR erstellen', 'Mindmap', 'Senden'])
  await field(page).trigger('focusin')
  await field(page).setValue('Weiter')
  expect(row(page).slice(-3)).toEqual(['PR erstellen', 'Mindmap', 'Senden'])
  await cross(page)
  expect(row(page).slice(-3)).toEqual(['Abzweigen', 'Zurück zum Chat', 'Senden'])
})

it('steht im Eingabefeld des Chats erst da, wenn sein Gespräch mehrere Chats hat, und führt hin und zurück', async () => {
  chat('a', 'Export')
  const page = await pairedPage()
  await open(page)
  expect(way(page).exists()).toBe(false)
  expect(page.find('.view .beside').exists()).toBe(false)
  chat('b', 'Format', 'a')
  computer.changed()
  await settle(10_000)
  expect(knob(page).exists()).toBe(false)
  expect(way(page).attributes('aria-label')).toBe('Mindmap: 2 Chats')
  await field(page).trigger('focusin')
  expect(way(page).exists()).toBe(true)
  await cross(page)
  expect(page.findAll('[data-slot=node]')).toHaveLength(2)
  expect(way(page).attributes('aria-label')).toBe('Zurück zum Chat: Export')
  await cross(page)
  expect(heading(page)).toBe('Export')
  expect(page.find('[data-slot=node]').exists()).toBe(false)
})

it('füllt den Verlauf beim Hin und Her nicht, und beide Felder teilen sich den Entwurf', async () => {
  chat('a', 'Export')
  chat('b', 'Format', 'a')
  const page = await pairedPage()
  await open(page)
  const title = heading(page)
  await field(page).setValue('Für den Chat')
  const before = history.length
  await cross(page)
  expect(field(page).element.value).toBe('Für den Chat')
  await field(page).setValue('Von der Karte')
  await cross(page)
  expect(field(page).element.value).toBe('Von der Karte')
  await cross(page)
  await cross(page)
  expect(history.length).toBeLessThanOrEqual(before + 1)
  await back(page)
  expect(page.find('.view h1').exists() && heading(page) === title).toBe(false)
  expect(page.find('[data-slot=node]').exists()).toBe(false)
})

it('fehlt in der Mindmap, solange man Zweige auswählt; „Abbrechen“ bringt ihn wieder', async () => {
  chat('a', 'Export')
  chat('b', 'Format', 'a')
  const page = await pairedPage()
  await open(page)
  await cross(page)
  await click(page, 'Zusammenführen')
  expect(way(page).exists()).toBe(false)
  await click(page, 'Abbrechen')
  expect(way(page).exists()).toBe(true)
})

async function pullWith(sessions: string[]): Promise<VueWrapper> {
  const row = computer.addPull({ id: 'p', number: 12, title: 'CSV-Export' })
  const view = { description: '', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
  computer.pullViews.set('p', { row, view: { ...view, tickets: { items: [], total: 0 } } })
  computer.pullSessions.set('p', { sessions, worktree: true })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  await settle()
  return page
}

it('steht am Pull Request, wenn ein Chat dazu verzweigt ist; „Zurück“ führt wieder zu ihm', async () => {
  chat('a', 'Export')
  chat('b', 'Format', 'a')
  const page = await pullWith(['b'])
  await tap(page)
  expect(page.findAll('[data-slot=node]')).toHaveLength(2)
  vi.spyOn(history, 'go').mockImplementation(() => {})
  await back(page)
  expect(heading(page)).toBe('CSV-Export')
})

it('fehlt am Pull Request, dessen Chat allein ist', async () => {
  chat('a', 'Export')
  expect(knob(await pullWith(['a'])).exists()).toBe(false)
})

it('lässt bei mehreren Gesprächen wählen', async () => {
  chat('a', 'Export')
  chat('b', 'Format', 'a')
  chat('c', 'Suche')
  chat('d', 'Filter', 'c')
  const page = await pullWith(['a', 'b', 'd'])
  expect(knob(page).attributes('aria-label')).toBe('Mindmap wählen')
  await tap(page)
  const rows = page.findAll('dialog [data-slot=row]')
  expect(rows.map((row) => row.text())).toEqual(['Export2 Chats', 'Suche2 Chats'])
  await rows[1]!.trigger('click')
  await settle()
  expect(page.findAll('[data-slot=node]').map((node) => node.text())).toEqual([
    expect.stringContaining('Suche'),
    expect.stringContaining('Filter')
  ])
})

it('steht am Ticket eines Berichts, das mit einem solchen Chat verknüpft ist; „Zurück“ führt zum Ticket', async () => {
  chat('a', 'Export')
  chat('b', 'Format', 'a')
  computer.pages.add(
    { id: 'stand', title: 'Stand' },
    { summary: 'export/07 fertig.' },
    {
      'export/07': { kind: 'ticket', ticket: 'export/07' }
    }
  )
  computer.pages.tickets.set('stand/export/07', {
    ticket: 'export/07',
    title: 'Umlaute',
    text: 'Text',
    sessions: ['b']
  })
  const page = await pairedPage()
  await openTab(page, 'Projekte')
  await click(page, 'Berichte')
  await page
    .findAll('[data-slot=row]')
    .find((row) => row.text().includes('Stand'))!
    .trigger('click')
  await settle()
  await page.get('[data-slot=page-link]').trigger('click')
  await settle()
  expect(heading(page)).toBe('Umlaute')
  await tap(page)
  expect(page.findAll('[data-slot=node]')).toHaveLength(2)
  vi.spyOn(history, 'go').mockImplementation(() => {})
  await back(page)
  expect(heading(page)).toBe('Umlaute')
})
