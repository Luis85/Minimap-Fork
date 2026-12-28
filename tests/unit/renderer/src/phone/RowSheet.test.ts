/** Aus der Übersicht umbenennen und die Umgebung ansehen, ohne den Chat zu öffnen (remote-control/285). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remoteItems } from '@src/shared/remote'
import type { RemoteAbout } from '@src/shared/remote/about'
import { fakeComputer } from './fake-computer'
import { chooseFor, click, narrow, pairedPage, rowMenu, settle } from './phone-page'

const P = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const fresh: RemoteAbout = {
  ...{ project: 'minimap', branch: 'feature/csv', folder: 'worktree', worktree: 'csv-export', quota: [] },
  ...{ model: 'claude-opus-5-6', effort: 'high', profile: 'workspace' }
}
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { control: true, start: true, pulls: true })
  computer.add({ id: 'a', title: 'Export', projectId: P }, { writable: true, control: true })
  computer.add(
    { id: 'b', title: 'Format', projectId: P, origins: [{ session: 'a' }] },
    { writable: true, control: true }
  )
  computer.add({ id: 't', title: 'Fremd', kind: 'terminal', place: 'external' }, { writable: false })
  computer.abouts.set('b', { known: fresh, fresh })
  computer.abouts.set('t', {
    known: { project: 'minimap', branch: 'main', quota: [] },
    fresh: { project: 'minimap', branch: 'main', quota: [] }
  })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const field = (page: VueWrapper) => page.get<HTMLInputElement>('dialog input[aria-label="Name des Chats"]')
const titles = (page: VueWrapper) => page.findAll('.master [data-slot=row-title]').map((row) => row.text())
async function entries(page: VueWrapper, title: string): Promise<string[]> {
  const found = (await rowMenu(page, title)).map(({ textContent }) => textContent.trim())
  // Zu, sonst zählten seine Einträge beim nächsten mit.
  await page.get(`button[aria-label="Aktionen für „${title}“"]`).trigger('click', { button: 0 })
  await settle()
  return found
}
const renames = () => computer.actions().filter(({ decision }) => decision === 'rename')
const facts = (page: VueWrapper) =>
  Object.fromEntries(page.findAll('dialog dl > div').map((row) => [row.get('dt').text(), row.get('dd').text()]))
const menuOf = (page: VueWrapper, title: string) => page.get(`button[aria-label="Aktionen für „${title}“"]`).element

it('hat an jeder Session ein Menü; was fürs ganze Gespräch gilt, steht nur am obersten Chat', async () => {
  const page = await pairedPage()
  expect(await entries(page, 'Format')).toEqual(['Umbenennen', 'Umgebung'])
  const root = await entries(page, 'Export')
  expect(root).toEqual(expect.arrayContaining(['Favorit', 'Umbenennen', 'Umgebung']))
  expect(await entries(page, 'Fremd')).not.toContain('Umbenennen')
})

describe('Umbenennen', () => {
  it('ändert genau diese Session über der Übersicht; danach steht der Fokus wieder an ihrer Zeile', async () => {
    const page = await pairedPage()
    await chooseFor(page, 'Format', 'Umbenennen')
    expect(field(page).element.value).toBe('Format')
    expect(document.activeElement).toBe(field(page).element)
    expect(page.find('.view h1').exists()).toBe(false)
    await field(page).setValue('JSON')
    await click(page, 'Speichern')
    await settle()
    expect(renames()).toEqual([expect.objectContaining({ id: 'b', name: 'JSON' })])
    expect(page.find('dialog').exists()).toBe(false)
    expect(titles(page)).toEqual(['Export', 'JSON', 'Fremd'])
    expect(document.activeElement).toBe(menuOf(page, 'JSON'))
  })

  it('ändert beim Abbrechen nichts', async () => {
    const page = await pairedPage()
    await chooseFor(page, 'Export', 'Umbenennen')
    await field(page).setValue('Anders')
    await click(page, 'Abbrechen')
    await settle()
    expect([renames(), titles(page)]).toEqual([[], ['Export', 'Format', 'Fremd']])
    expect(document.activeElement).toBe(menuOf(page, 'Export'))
  })

  it('behält bei einem Fehler alten Namen und Eingabe und nennt den Grund', async () => {
    const page = await pairedPage()
    await chooseFor(page, 'Export', 'Umbenennen')
    computer.state.refuse = 'no-name'
    await field(page).setValue(' ')
    await click(page, 'Speichern')
    await settle()
    expect(page.get('dialog [role=alert]').text()).toBe('Der Name fehlt.')
    expect(field(page).element.value).toBe(' ')
    expect(titles(page)[0]).toBe('Export')
  })

  it('fehlt ohne das Recht und in einem geschlossenen Projekt', async () => {
    computer.rows[1]!.closed = true
    const page = await pairedPage()
    expect(await entries(page, 'Format')).toEqual(['Umgebung'])
    page.unmount()
    delete computer.rows[1]!.closed
    computer.state.control = false
    expect(await entries(await pairedPage(), 'Format')).toEqual(['Umgebung'])
  })
})

describe('Umgebung', () => {
  it('zeigt das Blatt gleich mit diesem Reiter, ohne die Session zu öffnen; Schließen führt zur Übersicht', async () => {
    const page = await pairedPage()
    const before = history.length
    await chooseFor(page, 'Format', 'Umgebung')
    expect(page.get('dialog [role=tab][aria-selected=true]').text()).toBe('Umgebung')
    expect(facts(page)).toMatchObject({ Branch: 'feature/csv', Projekt: 'minimap' })
    expect([page.find('.view h1').exists(), history.length]).toEqual([false, before])
    await click(page, 'Schließen')
    await settle()
    expect(page.find('dialog').exists()).toBe(false)
    expect(document.activeElement).toBe(menuOf(page, 'Format'))
  })

  it('zeigt bei einer Session im Terminal nur, was bekannt ist', async () => {
    const page = await pairedPage()
    await chooseFor(page, 'Fremd', 'Umgebung')
    expect(facts(page)).toMatchObject({ Branch: 'main', Projekt: 'minimap' })
    expect(Object.values(facts(page))).not.toContain('unbekannt')
  })

  it('zeigt nichts Falsches, solange der Stand noch fehlt', async () => {
    const page = await pairedPage()
    let answer = () => {}
    const waiting = new Promise<void>((resolve) => (answer = resolve))
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path === remoteItems.chat + 'b') await waiting
      return computer.fetch(path, init)
    })
    Object.assign(computer.views.get('b')!, { allowsAll: true })
    await chooseFor(page, 'Format', 'Umgebung')
    expect(facts(page)).toEqual({})
    answer()
    await settle()
    expect(Object.values(facts(page))).toContain('Alles erlauben')
  })

  it('lässt sich ohne das Recht zu steuern ansehen, ändern lässt sich dann nichts', async () => {
    computer.state.control = false
    delete computer.views.get('b')!.control
    computer.abouts.set('b', {
      known: fresh,
      fresh: {
        ...fresh,
        links: [{ kind: 'ticket', id: 'x/1', title: 'Umlaute', by: 'agent' }]
      }
    })
    const page = await pairedPage()
    await chooseFor(page, 'Format', 'Umgebung')
    expect(facts(page)).toMatchObject({ Branch: 'feature/csv' })
    await openTabIn(page, 'Stand')
    expect(page.get('dialog').text()).toContain('Umlaute')
    expect(page.find('dialog [aria-label*="lösen"]').exists()).toBe(false)
  })
})
async function openTabIn(page: VueWrapper, name: string): Promise<void> {
  await page
    .findAll('dialog [role=tab]')
    .find((tab) => tab.text() === name)!
    .trigger('click')
  await settle()
}
