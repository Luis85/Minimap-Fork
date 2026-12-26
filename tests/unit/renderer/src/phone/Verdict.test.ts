/** Die neueste Antwort mit einem Daumen beantworten (remote-control/206). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteRow, RemoteView } from '@src/shared/remote'
import type { HistoryEntry } from '@src/shared/session'
import { fakeComputer, holdOrders } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle } from './phone-page'

const agent = (text: string): HistoryEntry => ({ kind: 'message', role: 'assistant', text })
const user = (text: string): HistoryEntry => ({ kind: 'message', role: 'user', text })
const UP = '„accepted“ senden'
const DOWN = '„denied“ senden'
const talk = [user('Los'), agent('Erst so.'), user('Weiter'), agent('Passt das?')]
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
async function chat(view: Partial<RemoteView> = {}, row: Partial<RemoteRow> = {}, entries = talk): Promise<VueWrapper> {
  computer.add({ id: 'chat', title: 'Chat', ...row }, { writable: true, ...view })
  computer.histories.set('chat', entries)
  const page = await pairedPage()
  await open(page)
  return page
}
const thumbs = (page: VueWrapper) => page.findAll('.verdict button')
const bodies = () => computer.sent.map(({ body }) => body as { prompt: string; request: string })
const field = (page: VueWrapper) => page.get<HTMLTextAreaElement>('.view textarea').element

it.each([
  [UP, 'accepted'],
  [DOWN, 'denied']
])('sendet mit %s genau „%s“ und verschwindet dann', async (name, text) => {
  const page = await chat()
  expect(thumbs(page).map((item) => item.attributes('aria-label'))).toEqual([UP, DOWN])
  expect(page.findAll('.message').at(-1)!.findAll('.verdict')).toHaveLength(1)
  const answers = holdOrders(computer)
  const thumb = button(page, name)
  await thumb.trigger('click')
  await thumb.trigger('click')
  expect(thumbs(page)).toEqual([])
  expect(page.get('.pending .text').text()).toBe(text)
  computer.histories.set('chat', [...talk, user(text)])
  computer.arrived.set('chat', [bodies()[0]?.request ?? ''])
  answers.release()
  await settle()
  expect(bodies().map((body) => body.prompt)).toEqual([text])
  expect(thumbs(page)).toEqual([])
})

it('lässt Entwurf und Stelle zum Abzweigen, wie sie sind, auch solange der Daumen unterwegs ist', async () => {
  computer.state.start = true
  computer.marks.set('chat', { turns: [{ at: 4, turn: 't' }] })
  const page = await chat({}, { projectId: 'p', nth: 1 })
  await page.get('textarea').setValue('Noch ein Gedanke')
  await page.get('.more [aria-pressed]').trigger('click')
  const spot = page.get('.dock .place').text()
  const answers = holdOrders(computer)
  await click(page, UP)
  expect(field(page).value).toBe('Noch ein Gedanke')
  answers.release()
  await settle()
  expect(bodies().map(({ prompt }) => prompt)).toEqual(['accepted'])
  expect(field(page).value).toBe('Noch ein Gedanke')
  expect(page.get('.dock .place').text()).toBe(spot)
})

it('kommt mit dem Grund zurück, wenn es nicht ankam, und behält beim zweiten Mal die Kennung', async () => {
  const page = await chat()
  const reach = computer.fetch
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const answer = await reach(path, init)
    if (init?.method === 'POST') throw new TypeError('Failed to fetch')
    return answer
  })
  await click(page, UP)
  await settle(20_000)
  vi.stubGlobal('fetch', reach)
  await settle(20_000)
  expect(page.get('[role=alert]').text()).toContain('unbestätigt')
  const before = bodies().length
  await click(page, UP)
  expect(bodies()).toHaveLength(before + 1)
  expect(new Set(bodies().map(({ request }) => request)).size).toBe(1)
})

const command = { requestId: 'q', actionId: 'a', runId: 'r', subject: 'npm test', canApprove: true }
it.each<[string, Partial<RemoteView>, Partial<RemoteRow>?, HistoryEntry[]?]>([
  ['der Agent arbeitet', { status: 'running' }],
  ['im Lauf Nachrichten warten', { status: 'running', writable: false, queues: true }],
  ['eine Freigabe wartet', { status: 'needs-you', requests: [{ ...command, kind: 'command' }] }],
  ['eine Frage wartet', { status: 'needs-you', requests: [{ ...command, kind: 'question', choices: ['Ja'] }] }],
  ['das Handy nicht schreiben kann', { writable: false }],
  ['ihr Projekt zu ist', { closed: true }],
  ['der Lauf abbrach', { ending: { kind: 'interrupted' } }],
  ['eine Nachricht wartet', { waiting: { messages: [{ id: 'm', text: 'Dann das' }] } }],
  ['die letzte Nachricht deine ist', {}, {}, [user('Los')]]
])('fehlt, wenn %s', async (_name, view, row, entries) => {
  expect(thumbs(await chat(view, row, entries))).toEqual([])
})
