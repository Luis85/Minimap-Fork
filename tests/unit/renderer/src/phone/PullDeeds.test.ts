// Menü „⋯“ an der Zeile und die Folge der Übersicht (remote-control/320).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remotePaths } from '@src/shared/remote'
import type { RemotePull } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle } from './phone-page'

const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
const URL = 'https://github.com/kim/shop/pull/12'
let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  localStorage.clear()
  sessionStorage.clear()
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, start: true })
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.offers.set(PROJECT, { worktree: true, providers: [] })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const pull = (part: Partial<RemotePull> = {}) => computer.addPull({ id: 'p', number: 12, title: 'CSV', ...part })
async function backlog(): Promise<void> {
  page = await pairedPage()
  await openTab(page, 'Backlog')
}
async function menu(title = 'CSV'): Promise<HTMLElement[]> {
  const trigger = page.get<HTMLElement>(`button[aria-label="Aktionen: ${title}"]`)
  await trigger.trigger('pointerdown', { button: 0, pointerType: 'mouse' })
  await trigger.trigger('pointerup', { button: 0, pointerType: 'mouse' })
  await trigger.trigger('click')
  await settle()
  return [...document.querySelectorAll<HTMLElement>('[role=menuitem]')]
}
const words = async () => (await menu()).map(({ textContent }) => textContent?.trim())
async function pick(label: string): Promise<void> {
  const item = (await menu()).find(({ textContent }) => textContent?.trim() === label)
  item!.click()
  await settle()
}
const headings = () => page.findAll('.view section > h2').map((item) => item.text())

describe('Menü an der Zeile', () => {
  it('beginnt einen Chat, gibt an den Autopiloten und führt zu GitHub', async () => {
    pull({ ready: true, url: URL })
    await backlog()
    expect(await words()).toEqual(['Chat beginnen', 'An Autopilot geben', 'Auf GitHub ansehen'])
    const link = document.querySelector<HTMLAnchorElement>('a[role=menuitem]')
    expect(link?.getAttribute('href')).toBe(URL)
    // Die Plattform erfährt die Adresse des Rechners nicht.
    expect(link?.getAttribute('rel')).toBe('noreferrer')
  })

  it('öffnet den Chat dazu, wenn es einen gibt', async () => {
    computer.add({ id: 's', title: 'Export', status: 'free', pull: pull() }, { status: 'free', writable: true })
    await backlog()
    expect(await words()).toEqual(['Chat öffnen'])
    await menu()
    await pick('Chat öffnen')
    expect(page.get('.view h1').text()).toBe('Export')
  })

  it('übergibt und nimmt zurück; währenddessen beginnt dort kein Chat', async () => {
    pull({ ready: true })
    await backlog()
    await pick('An Autopilot geben')
    expect(computer.sent.find(({ path }) => path === remotePaths.handover)?.body).toEqual({ pull: 'p', move: 'give' })
    // Der neue Stand kommt, sobald das Menü zu ist (remote-control/354).
    await settle(300)
    expect(page.get('.master [data-slot=row]').text()).toContain('Wartet auf Autopilot')
    expect(await words()).toEqual(['Vom Autopiloten zurücknehmen'])
  })

  it('fehlt ohne das Recht dazu und ohne Seite bei der Plattform', async () => {
    Object.assign(computer.state, { start: false })
    pull({ ready: true })
    await backlog()
    expect(page.find('button[aria-label="Aktionen: CSV"]').exists()).toBe(false)
  })

  it('öffnet den Pull Request nur mit einem Tipp auf die Zeile', async () => {
    pull({ url: URL })
    await backlog()
    await menu()
    expect(page.find('.view h1').exists()).toBe(false)
    await menu()
    await open(page)
    expect(page.get('.view h1').text()).toBe('CSV')
  })
})

describe('Übersicht', () => {
  async function openPull(part: Partial<RemotePull> = {}): Promise<void> {
    const row = pull(part)
    const tickets = { items: [{ name: 'Trennzeichen', state: 'gebaut' }], total: 1 }
    const view = { description: 'Listen', author: 'kim', assignees: [], branch: 'csv', base: 'umbau', tickets }
    computer.pullViews.set('p', { row, view })
    await backlog()
    await page
      .findAll('.master [data-slot=row]')
      .find((one) => one.text().startsWith('CSV'))!
      .trigger('click')
    await settle()
  }
  const need = () => page.find('.view [data-slot=need]')

  it('zeigt Details mit dem, was dich braucht, dann Chats, Fortschritt, Beschreibung und erst danach das Ausführliche', async () => {
    computer.pullSessions.set('p', { sessions: ['s'], worktree: true, startIn: PROJECT })
    computer.add({ id: 's', title: 'Export', status: 'free' }, { status: 'free', writable: true })
    computer.addPull({ id: 'oben', title: 'Umbau' })
    computer.addPull({ id: 'unten', title: 'Tests', under: 'p' })
    await openPull({ conflict: true, ci: 'passed', under: 'oben' })
    const whole = page.get('.view').text()
    expect(headings().map((name) => name.replace(/\d.*/, ''))).toEqual([
      ...['Details', 'Chats', 'Fortschritt', 'Beschreibung'],
      ...['Übergeordnet', 'Untergeordnet']
    ])
    expect(whole.indexOf('Konflikt lösen')).toBeLessThan(whole.indexOf('Chats'))
    expect(whole.lastIndexOf('Konflikt lösen')).toBeGreaterThan(whole.indexOf('Beschreibung'))
    const facts = page.get('.view dl').text()
    expect(facts).toContain('csv → umbau')
    expect(facts).toContain('Prüfungen bestanden')
  })

  it('öffnet einen Nachbarn mit einem Tipp', async () => {
    computer.addPull({ id: 'unten', title: 'Tests', under: 'p', quietMs: 9 })
    await openPull({ quietMs: 1 })
    await page.get('.view section [data-slot=row]').trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toBe('Tests')
    expect(headings()).toContain('Übergeordnet')
  })

  it('legt den Auftrag zum Konflikt ins Eingabefeld, ohne zu senden', async () => {
    computer.pullSessions.set('p', { sessions: [], worktree: true, startIn: PROJECT })
    await openPull({ conflict: true, base: 'umbau' })
    await click(page, 'Auftrag vorschlagen')
    expect(page.get('textarea').element.value).toBe('Löse den Konflikt mit umbau.')
    expect(computer.sent).toEqual([])
  })

  it.each([
    [false, 'Fertig zum Übernehmen', 'Auf GitHub übernehmen'],
    [true, 'Bereit zur Prüfung', 'Auf GitHub ansehen']
  ])('führt zu GitHub, wenn er fertig ist (Entwurf: %s)', async (draft, text, label) => {
    await openPull({ draft, stage: 'in-review', ci: 'passed', conflict: false, url: URL })
    expect(need().text()).toContain(text)
    expect(need().get('a').text()).toBe(label)
    expect(need().get('a').attributes('href')).toBe(URL)
  })

  it('führt zum Chat, der auf dich wartet', async () => {
    computer.pullSessions.set('p', { sessions: ['s'], worktree: true })
    computer.add({ id: 's', title: 'Export', status: 'needs-you' }, { status: 'needs-you', writable: true })
    await openPull({ chat: 'waiting' })
    const note = page.get('.view [data-slot=note]')
    expect(note.text()).toBe('Wartet auf deine Antwort')
    await note.trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toBe('Export')
  })
})
