// Nach dem Senden sagt der Chat am Handy immer, wie es steht und wie es weitergeht (remote-control/504).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { InboxOrder } from '@src/shared/inbox-view'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, openTab, pairedPage, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
const chat = crypto.randomUUID()
const order = crypto.randomUUID()
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, pulls: true, start: true, control: true })
  computer.inbox.addProject(crypto.randomUUID(), 'minimap')
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

async function opened(): Promise<VueWrapper> {
  const page = await pairedPage()
  await openTab(page, 'Inbox')
  await page.get('[data-slot=row]').trigger('click')
  await settle()
  return page
}
const shows = (part: Pick<InboxOrder, 'state'> & Partial<InboxOrder>, paused = false) =>
  computer.inbox.add(chat, {
    orders: [{ id: order, agent: 'Reviewer', actions: [], ...part }],
    halt: { paused }
  })
const moves = () => computer.inbox.act.mock.calls.map(([sent]) => sent.move)

it.each<[string, Pick<InboxOrder, 'state'> & Partial<InboxOrder>, string[]]>([
  ['wartet', { state: 'queued' }, ['Wartet']],
  ['wartet hinter einem anderen Lauf', { state: 'queued', why: 'busy' }, ['Wartet', 'Nach dem laufenden Auftrag']],
  ['wartet auf den Start', { state: 'approval', actions: ['run'] }, ['Wartet auf Start', 'Starten']],
  ['arbeitet', { state: 'running', actions: ['stop'] }, ['Arbeitet', 'Stoppen']],
  ['wartet wegen einer Pause', { state: 'queued', why: 'paused' }, ['Wartet', 'Inbox pausiert']],
  ['nicht gestartet', { state: 'blocked', why: 'unstarted' }, ['Angehalten', 'Nicht gestartet · Neu senden']],
  ['noch ohne Auftrag', { state: 'queued', why: 'pending' }, ['Wartet', 'Noch nicht begonnen']],
  ['aus einem Ordner, der zu ist', { state: 'queued', why: 'folder-closed' }, ['Ordner zu · Unter Projekte öffnen']],
  ['ohne Journal', { state: 'blocked', why: 'journal' }, ['Angehalten', 'Zustellung gestört · Minimap neu starten']],
  ['ohne Recht', { state: 'blocked', why: 'rights' }, ['Angehalten', 'Nicht erlaubt · Profil prüfen']],
  ['an einer Grenze', { state: 'blocked', why: 'limit' }, ['Angehalten', 'Grenze erreicht · Am Rechner ändern']],
  ['ohne Konto', { state: 'blocked', why: 'account' }, ['Angehalten', 'Konto nicht bereit · Anmeldung prüfen']]
])('zeigt den Stand: %s', async (_, part, words) => {
  shows(part)
  const page = await opened()
  for (const word of words) expect(page.text()).toContain(word)
})

it('startet mit einem Tipp genau diesen Auftrag', async () => {
  shows({ state: 'approval', actions: ['run'] })
  const page = await opened()
  await click(page, 'Starten')
  expect(moves()).toEqual([{ kind: 'order', chat, order, action: 'run' }])
})

it('der Notstopp fragt nach, das Fortsetzen nicht', async () => {
  shows({ state: 'running', actions: ['stop'] })
  const page = await opened()
  await click(page, 'Notstopp')
  expect(page.text()).toContain('Alle Agenten in allen Ordnern stoppen?')
  expect(moves()).toEqual([])
  // Der Knopf der Rückfrage steht nach dem im Verlauf und nimmt erst nach kurzer Zeit an.
  vi.advanceTimersByTime(1_000)
  await settle()
  await page
    .findAll('button')
    .findLast((one) => one.text() === 'Notstopp')!
    .trigger('click')
  await settle()
  expect(moves()).toEqual([{ kind: 'halt', chat, on: true }])
})

it('eine pausierte Inbox setzt das Handy fort, auch ohne offenen Auftrag', async () => {
  computer.inbox.add(chat, { halt: { paused: true } })
  const page = await opened()
  expect(page.text()).toContain('Inbox pausiert')
  await click(page, 'Fortsetzen')
  expect(moves()).toEqual([{ kind: 'halt', chat, on: false }])
})

it.each([[[]], [[{ id: order, agent: 'Reviewer', state: 'queued' as const, why: 'paused' as const, actions: [] }]]])(
  'ohne das Recht für Freigaben sagt es, dass es am Rechner weitergeht: %j',
  async (orders) => {
    computer.state.control = false
    computer.inbox.add(chat, { orders, halt: { paused: true } })
    const page = await opened()
    expect(page.text()).toContain('Inbox pausiert')
    expect(page.text()).toContain('Am Rechner fortsetzen')
    expect(page.findAll('button').map((one) => one.text())).not.toContain('Fortsetzen')
  }
)

it('ohne das Recht für Freigaben hält es trotzdem an', async () => {
  computer.state.control = false
  shows({ state: 'running', actions: ['stop'] })
  expect(button(await opened(), 'Notstopp')).toBeDefined()
})

it('ein Grund, den diese Seite noch nicht kennt, verdeckt die Unterhaltung nicht', async () => {
  shows({ state: 'queued', why: 'aus-der-zukunft' as never })
  expect((await opened()).text()).toContain('Wartet')
})

it('ohne das Recht zu starten steht der Stand da, aber kein Knopf', async () => {
  computer.state.start = false
  shows({ state: 'approval', actions: ['run'] })
  const page = await opened()
  expect(page.text()).toContain('Wartet auf Start')
  expect(page.text()).not.toContain('Starten')
  expect(page.text()).not.toContain('Notstopp')
})

it('ein älterer Rechner bekommt keinen Notstopp angeboten', async () => {
  computer.inbox.add(chat, { orders: [{ id: order, agent: 'Reviewer', state: 'running', actions: ['stop'] }] })
  const page = await opened()
  expect(button(page, 'Stoppen')).toBeDefined()
  expect(page.text()).not.toContain('Notstopp')
})

it('sagt vor dem Senden, dass der Agent nur liest', async () => {
  computer.inbox.add(chat, { contacts: [{ address: 'agent:reviewer', name: 'Reviewer', readOnly: true }] })
  const recipient = (await opened()).get('[data-slot=agent-recipient]')
  expect(recipient.text()).toContain('Nur lesen')
  expect(recipient.attributes('aria-label')).toContain('Nur lesen')
})

it('nennt keine Einschränkung, wenn der Agent mehr darf', async () => {
  computer.inbox.add(chat)
  expect((await opened()).get('[data-slot=agent-recipient]').text()).not.toContain('Nur lesen')
})
