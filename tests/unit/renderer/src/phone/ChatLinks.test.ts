/** Womit ein Chat verknüpft ist (remote-control/238), im Blatt „Mehr zum Chat“: sehen, öffnen, lösen. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ChatLink } from '@src/shared/sessions/chat-links'
import { fakeComputer } from './fake-computer'
import { narrow, open, pairedPage, settle } from './phone-page'

const links: ChatLink[] = [
  { kind: 'ticket', id: 'chat/01', title: 'Export bauen', by: 'agent' },
  { kind: 'pull-request', id: '12', title: 'CSV', state: 'merged', by: 'human' },
  { kind: 'epic', id: 'handy', state: 'gone', by: 'agent' }
]
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  computer.add({ id: 'chat', title: 'Export', kind: 'native', project: 'minimap', nth: 1 }, { writable: true })
  show(links)
  computer.linked.set('chat/ticket/chat%2F01', { title: 'Export bauen', text: 'Alle Spalten.' })
  vi.stubGlobal('fetch', computer.fetch)
  history.replaceState(null, '')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
function show(now: ChatLink[]): void {
  const about = { quota: [], project: 'minimap', links: now }
  computer.abouts.set('chat', { known: about, fresh: about })
}
async function opened(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  await page.get('.meter').trigger('click')
  await settle()
  return page
}
const section = (page: VueWrapper) => page.find('section[aria-label="Verknüpft mit"]')

it('zeigt jede Verknüpfung mit Stand und nennt, welche der Agent setzte', async () => {
  const rows = section(await opened()).findAll('li')
  expect(rows.map((row) => row.text())).toEqual([
    expect.stringMatching(/Ticket chat\/01.*Export bauen.*Vom Agenten/),
    expect.stringMatching(/Epic handy.*Nicht mehr da · Vom Agenten/),
    expect.stringMatching(/Pull Request #12.*CSV.*Gemergt$/)
  ])
})

it('ordnet viele nach ihrer Art und sagt, woran der Chat arbeitet; jede lässt sich einzeln lösen (536)', async () => {
  show([
    { kind: 'pull-request', id: '12', title: 'CSV', by: 'human' },
    { kind: 'ticket', id: 'chat/01', title: 'Export bauen', working: true, by: 'agent' },
    { kind: 'ticket', id: 'chat/02', title: 'Import', by: 'agent' }
  ])
  const page = await opened()
  expect(
    section(page)
      .findAll('h4')
      .map((one) => one.text())
  ).toEqual(['Tickets · 2', 'Pull Requests'])
  const rows = section(page).findAll('li')
  expect(rows[0]!.text()).toMatch(/Ticket chat\/01.*Arbeitet daran · Vom Agenten/)
  expect(rows[1]!.text()).not.toContain('Arbeitet daran')
  expect(section(page).findAll('button[aria-label^="Verknüpfung mit"]')).toHaveLength(3)
})

it('öffnet mit einem Tipp und führt zurück ins Blatt; was fort ist, öffnet nichts', async () => {
  const page = await opened()
  expect(section(page).findAll('button.target')).toHaveLength(2)
  await section(page).get('button.target').trigger('click')
  await settle()
  expect(page.text()).toContain('Alle Spalten.')
  expect(page.find('dialog').exists()).toBe(false)
  await page.get('button[aria-label="Zurück"]').trigger('click')
  await settle()
  expect(section(page).exists()).toBe(true)
})

it('löst genau eine und zeigt danach den neuen Stand', async () => {
  const page = await opened()
  show(links.slice(1))
  await page.get('button[aria-label="Verknüpfung mit Ticket chat/01 lösen"]').trigger('click')
  await settle()
  expect(computer.sent.at(-1)?.body).toMatchObject({
    decision: 'unlink',
    link: { kind: 'ticket', id: 'chat/01' }
  })
  expect(section(page).findAll('li')).toHaveLength(2)
})

it('lässt ein Gerät ohne das Recht nur sehen und zeigt ohne Verknüpfungen keinen Abschnitt', async () => {
  computer.state.control = false
  const page = await opened()
  expect(section(page).findAll('li')).toHaveLength(3)
  expect(section(page).find('button[aria-label*="lösen"]').exists()).toBe(false)
  page.unmount()
  show([])
  expect(section(await opened()).exists()).toBe(false)
})
