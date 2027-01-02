// Chats, Backlog und Inbox zeigen genau ein Projekt, das zuletzt benutzte (remote-control/150).
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { remoteItems, remotePaths } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openPage, openTab, settle } from './phone-page'

const shop = { id: crypto.randomUUID(), name: 'shop' }
const wiki = { id: crypto.randomUUID(), name: 'wiki' }
const ASKS = 'Wähle zuerst ein Projekt.'
let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { start: true, control: true, inbox: true, pulls: true, implied: false })
  computer.projects.push(shop, wiki)
  for (const { id, name } of [shop, wiki]) {
    computer.add({ id: `Chat in ${name}`, project: name, projectId: id })
    computer.addPull({ id: name, title: `Umbau von ${name}`, project: name })
    computer.inbox.addProject(id, name)
    computer.inbox.add(crypto.randomUUID(), { row: { title: `Frage aus ${name}`, project: name } })
  }
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const tab = () => page.get('nav.tabs [aria-current]').text()
const heading = () => page.get('.master h1').text()
/** Die installierte App neu gestartet; `last`: das zuletzt benutzte Projekt. */
async function start(last?: string): Promise<void> {
  sessionStorage.clear()
  history.replaceState(null, '')
  localStorage.setItem('minimap-profil', 'zugang')
  if (last !== undefined) localStorage.setItem('minimap-project', last)
  page = await openPage()
}
const lists = [
  ['Chats', 'Chat in'],
  ['Backlog', 'Umbau von'],
  ['Inbox', 'Frage aus']
] as const

it.each(lists)('öffnet „%s“ nach einem Neustart gleich im zuletzt benutzten Projekt', async (list, title) => {
  await start('shop')
  expect(tab()).toMatch(/^Projekte/)
  await openTab(page, list)
  expect(tab()).toContain(list)
  expect(heading()).toBe('shop')
  expect(page.text()).toContain(`${title} shop`)
  expect(page.text()).not.toContain(`${title} wiki`)
})

it('liest die Roadmap des gewählten gleichnamigen Projekts und verwirft die späte Antwort für das vorige', async () => {
  computer.projects[1] = { ...wiki, name: shop.name }
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  const roads: { path: string; signal: AbortSignal | null | undefined }[] = []
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path === remotePaths.pulls) return new Response('', { status: 404 })
    if (!path.startsWith(remoteItems.roadmap)) return computer.fetch(path, init)
    roads.push({ path, signal: init?.signal })
    if (path === remoteItems.roadmap + wiki.id) return Response.json({ reason: 'roadmap-unreadable' })
    await held
    return Response.json({ reason: 'roadmap-missing' })
  })
  await start('shop')
  await openTab(page, 'Backlog')
  await page.get('.master select[aria-label="Ansicht"]').setValue('roadmap')
  await settle()
  expect(page.get('.master').text()).toContain('Wähle ein Projekt für die Roadmap')
  expect(roads).toEqual([])

  async function pickProject(index: number): Promise<void> {
    await openTab(page, 'Projekte')
    const projects = page.findAll('.master [data-slot=row]').filter((row) => row.text().startsWith(shop.name))
    await projects[index]!.trigger('click')
    await settle()
    await openTab(page, 'Backlog')
  }
  await pickProject(0)
  expect(page.get('.master .loading-notice').text()).toBe('Roadmap wird geladen …')
  await pickProject(1)
  expect(roads.map(({ path }) => path)).toEqual([remoteItems.roadmap + shop.id, remoteItems.roadmap + wiki.id])
  expect(roads[0]?.signal?.aborted).toBe(true)
  release()
  await settle()
  expect(heading()).toBe(shop.name)
  expect(page.get('.master [role=alert]').text()).toContain('Roadmap nicht lesbar')
  expect(page.get('.master [role=alert] code').text()).toBe('docs/ueberblick/roadmap.md')
  expect(page.text()).not.toContain('Keine Roadmap in diesem Projekt')
})

const unusable: [string, string | undefined, () => void][] = [
  ['noch keines gewählt ist', undefined, () => {}],
  ['zuletzt „Alle Projekte“ galt', '', () => {}],
  ['es am Rechner geschlossen ist', 'alt', () => computer.closed.push({ id: crypto.randomUUID(), name: 'alt' })],
  ['das Gerät es nicht sehen darf', 'geheim', () => {}]
]
it.each(unusable)('bleibt im Haus und bittet um die Wahl, wenn %s', async (_case, last, arrange) => {
  arrange()
  await start(last)
  for (const [list] of lists) {
    await openTab(page, list)
    expect(tab()).toMatch(/^Projekte/)
    expect(page.get('.master .notice').text()).toBe(ASKS)
  }
  expect(page.text()).not.toContain('geheim')
  expect(page.text()).not.toContain('Alle Projekte')
  await openTab(page, 'Einstellungen')
  expect(tab()).toBe('Einstellungen')
  expect(page.text()).not.toContain(ASKS)
})

it('nennt den gemerkten Namen auch nicht, solange der Rechner noch nicht geantwortet hat', async () => {
  let answer = () => {}
  const waits = new Promise<void>((resolve) => (answer = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path === remotePaths.switcher) await waits
    return computer.fetch(path, init)
  })
  await start('geheim')
  await openTab(page, 'Chats')
  expect(page.text()).not.toContain('geheim')
  expect(page.text()).not.toContain('Chat in')
  answer()
  await settle()
  expect(tab()).toMatch(/^Projekte/)
  expect(page.text()).toContain(ASKS)
  expect(page.text()).not.toContain('geheim')
})

it('lädt mit einem offenen Chat genau dort neu und wählt dessen Projekt, wenn noch keines galt', async () => {
  await start('shop')
  await openTab(page, 'Chats')
  await open(page)
  page.unmount()
  localStorage.setItem('minimap-project', '')
  page = await openPage()
  expect(page.get('.view h1').text()).toBe('Chat in shop')
  expect(localStorage.getItem('minimap-project')).toBe('shop')
})

it('lässt die Liste stehen, wenn das Projekt schließt, während man darin liest', async () => {
  await start('shop')
  await openTab(page, 'Chats')
  computer.projects.splice(0, 1)
  computer.closed.push(shop)
  Object.assign(computer.rows[0]!, { closed: true })
  computer.changed()
  await settle(30_000)
  expect(tab()).toMatch(/^Chats/)
  expect(page.text()).toContain('Chat in shop')
  // Ist auch nichts mehr davon da, geht es ins Haus.
  computer.rows.splice(0, 1)
  computer.changed()
  await settle()
  expect(tab()).toMatch(/^Projekte/)
  expect(page.text()).toContain(ASKS)
})

it('nimmt den Satz weg, sobald ein Projekt gewählt ist, und vergisst es mit der Kopplung', async () => {
  await start()
  await openTab(page, 'Chats')
  await open(page)
  expect(tab()).toMatch(/^Chats/)
  expect(page.text()).not.toContain(ASKS)
  expect(localStorage.getItem('minimap-project')).toBe('shop')
  await openTab(page, 'Einstellungen')
  await click(page, 'Abmelden')
  await click(page, 'Abmelden')
  await settle()
  expect(localStorage.getItem('minimap-project')).toBeNull()
})
