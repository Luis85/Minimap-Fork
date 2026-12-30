// Der Chat-Knopf führt in den offenen Chat zurück (remote-control/306): mit Text und Leseposition, ohne Kreis im Verlauf.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, openTab, pairedPage, settle } from './phone-page'

const minimap = { id: crypto.randomUUID(), name: 'minimap' }
const shop = { id: crypto.randomUUID(), name: 'shop' }
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { start: true, control: true, inbox: true, pulls: true })
  computer.projects.push(minimap, shop)
  computer.add({ id: 'chat', title: 'Suchindex', projectId: minimap.id }, { writable: true })
  computer.add({ id: 'zwei', title: 'Export', projectId: minimap.id }, { writable: true })
  computer.addPull({ id: 'pull', number: 7, title: 'CSV-Export' })
  computer.pullViews.set('pull', 'pending')
  computer.inbox.addProject(minimap.id, 'minimap')
  computer.inbox.add('brief', { row: { title: 'Migration' } })
  vi.stubGlobal('fetch', computer.fetch)
  // Der Browser geht im Verlauf und meldet die neue Stelle; happy-dom tut beides nicht.
  vi.spyOn(history, 'go').mockImplementation((by = 0) => step(by))
  vi.spyOn(history, 'back').mockImplementation(() => step(-1))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

function step(by: number): void {
  const state = { place: (history.state as { place: number }).place + by }
  history.replaceState(state, '')
  dispatchEvent(new PopStateEvent('popstate', { state }))
}
/** Die Zurück-Geste und der Knopf des Browsers. */
async function swipeBack(): Promise<void> {
  step(-1)
  await settle(400)
}
async function openRow(page: VueWrapper, title: string): Promise<void> {
  await page
    .findAll('.master [data-slot=row]')
    .find((row) => row.text().includes(title))!
    .trigger('click')
  await settle()
}
/** Der Titel des geöffneten; ohne ihn steht die Liste da. */
const heading = (page: VueWrapper) => (page.find('.view').exists() ? page.get('.view h1').text() : undefined)
const tab = (page: VueWrapper) => page.get('nav.tabs [aria-current]').text()
async function inChat(title = 'Suchindex'): Promise<VueWrapper> {
  const page = await pairedPage()
  await openRow(page, title)
  expect(heading(page)).toBe(title)
  return page
}
/** happy-dom rechnet keine Höhen: 2000 px Inhalt in einem Kasten von 500 px, solange etwas darin steht. */
function heights(): void {
  const tops = new WeakMap<Element, number>()
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(2000)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500)
  vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
    return tops.get(this) ?? 0
  })
  vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, top: number) {
    tops.set(this, Math.min(Math.max(0, top), this.childElementCount ? 1500 : 0))
    this.dispatchEvent(new Event('scroll'))
  })
}
const log = (page: VueWrapper) => page.get('.view .log').element

it.each(['Projekte', 'Backlog', 'Inbox', 'Einstellungen'])(
  'führt von „%s“ in denselben Chat zurück, mit Text und Leseposition; „Zurück“ geht von dort zur Liste und ins Haus',
  async (other) => {
    heights()
    const page = await inChat()
    await page.get('.view textarea').setValue('Angefangen')
    log(page).scrollTop = 420
    await openTab(page, other)
    expect(tab(page)).toContain(other)
    await openTab(page, 'Chats')
    expect(heading(page)).toBe('Suchindex')
    expect(page.get('.view textarea').element).toHaveProperty('value', 'Angefangen')
    expect(log(page).scrollTop).toBe(420)
    await swipeBack()
    expect([tab(page), heading(page)]).toEqual(['Chats', undefined])
    await swipeBack()
    expect(tab(page)).toBe('Projekte')
  }
)

it('zeigt das Ende, wenn man dort las', async () => {
  heights()
  const page = await inChat()
  log(page).scrollTop = 1500
  await openTab(page, 'Backlog')
  await openTab(page, 'Chats')
  expect(page.find('[data-slot=to-end]').exists()).toBe(false)
  expect(log(page).scrollTop).toBe(1500)
})

it.each([
  ['Backlog', 'CSV-Export'],
  ['Inbox', 'Migration']
])('gilt auch, wenn in „%s“ etwas offen stand, und dreht sich nicht im Kreis', async (other, title) => {
  const page = await inChat()
  for (let round = 0; round < 2; round++) {
    await openTab(page, other)
    await openRow(page, title)
    expect(heading(page)).toContain(title)
    await openTab(page, 'Chats')
    expect(heading(page)).toBe('Suchindex')
  }
  await swipeBack()
  expect([tab(page), heading(page)]).toEqual(['Chats', undefined])
  await swipeBack()
  expect(tab(page)).toBe('Projekte')
})

it('zeigt beim zweiten Tipp die Liste und bleibt dabei, bis wieder ein Chat offen war', async () => {
  const page = await inChat()
  await openTab(page, 'Chats')
  expect(heading(page)).toBeUndefined()
  await openTab(page, 'Backlog')
  await openTab(page, 'Chats')
  expect(heading(page)).toBeUndefined()
  await openRow(page, 'Export')
  await openTab(page, 'Inbox')
  await openTab(page, 'Chats')
  expect(heading(page)).toBe('Export')
})

it.each([
  ['dem Knopf', (page: VueWrapper) => page.get('.view .back').trigger('click')],
  ['der Geste', () => swipeBack()]
])('führt nach „Zurück“ mit %s zur Liste', async (_, leave) => {
  const page = await inChat()
  await leave(page)
  await settle()
  expect(heading(page)).toBeUndefined()
  await openTab(page, 'Backlog')
  await openTab(page, 'Chats')
  expect([tab(page), heading(page)]).toEqual(['Chats', undefined])
})

it.each([
  ['archiviert oder gelöscht ist', () => void computer.rows.splice(0, 1)],
  ['in einem geschlossenen Projekt liegt', () => void Object.assign(computer.rows[0]!, { closed: true })]
])('zeigt die Liste, wenn der Chat inzwischen %s', async (_, happen) => {
  const page = await inChat()
  await openTab(page, 'Backlog')
  happen()
  computer.changed()
  await settle()
  await openTab(page, 'Chats')
  expect([tab(page), heading(page)]).toEqual(['Chats', undefined])
  expect(page.text()).not.toContain('nicht mehr verfügbar')
})

it('merkt sich den Chat, solange der neu gestartete Rechner ihn noch nicht kennt', async () => {
  const page = await inChat()
  await openTab(page, 'Backlog')
  const [row] = computer.rows.splice(0, 1)
  computer.changed()
  await settle()
  await openTab(page, 'Chats')
  expect(heading(page)).toBeUndefined()
  computer.rows.unshift(row!)
  computer.changed()
  await settle()
  await openTab(page, 'Backlog')
  await openTab(page, 'Chats')
  expect(heading(page)).toBe('Suchindex')
})

it('führt nach dem Wechsel des Projekts nie in einen Chat des vorigen, auch nicht nach der Rückkehr', async () => {
  const page = await inChat()
  for (const name of ['shop', 'minimap']) {
    await openTab(page, 'Projekte')
    await openRow(page, name)
    await openTab(page, 'Backlog')
    await openTab(page, 'Chats')
    expect([tab(page), heading(page)]).toEqual(['Chats', undefined])
  }
})

it('lässt nach dem Entkoppeln nichts von ihm am Gerät zurück', async () => {
  const page = await inChat()
  await openTab(page, 'Einstellungen')
  const held = () => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)])
  expect(held()).toContain('Suchindex')
  await click(page, 'Abmelden')
  await click(page, 'Abmelden')
  await settle()
  expect(held()).not.toMatch(/Suchindex|"chat"/)
})
