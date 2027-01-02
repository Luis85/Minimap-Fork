/** Vom Senden bis zur Antwort steht eine Statuszeile da; nur ihr Wort wechselt (remote-control/217). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { HistoryEntry } from '@src/shared/session'
import type { RemoteView } from '@src/shared/remote'
import { fakeComputer, holdOrders } from './fake-computer'
import { click, narrow, open, pairedPage, settle } from './phone-page'

const REQUEST = '00000000-0000-4000-8000-000000000217'
const user = (text: string): HistoryEntry => ({ kind: 'message', role: 'user', text })
const command: HistoryEntry = { kind: 'tool', name: 'Befehl', target: 'npm test', subagent: false }
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
  narrow()
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(REQUEST)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

/** Sendet „Weiter“ in einen Chat mit diesem Stand; der Rechner hält seine Antwort zurück. */
async function sent(view: Partial<RemoteView> = {}, last: HistoryEntry = user('Los')) {
  computer.add({ id: 'chat', status: view.status ?? 'free' }, { writable: true, ...view })
  computer.histories.set('chat', [last])
  const page = await pairedPage()
  await open(page)
  const { release } = holdOrders(computer)
  await page.get('textarea').setValue('Weiter')
  await click(page, 'Senden')
  /** Der Rechner meldet einen neuen Stand. */
  const report = async (next: Partial<RemoteView>, ...history: HistoryEntry[]): Promise<void> => {
    Object.assign(computer.views.get('chat')!, next)
    if (history.length) {
      computer.histories.set('chat', history)
      computer.arrived.set('chat', [REQUEST])
    }
    computer.changed()
    await settle()
  }
  const answer = async (): Promise<void> => {
    release()
    await settle()
  }
  return { page, report, answer }
}
const line = (page: VueWrapper) => page.findAll('.activity').map((item) => item.text())
const said = (page: VueWrapper) => page.findAll('.history [role="status"]').map((item) => item.text())
/** Ob `first` im Verlauf vor `second` steht. */
const before = (page: VueWrapper, first: string, second: string): boolean =>
  page.get('.history').text().indexOf(first) < page.get('.history').text().indexOf(second)

it('bleibt dieselbe Zeile, vom Senden über das Ankommen bis zum Beginn', async () => {
  const { page, report, answer } = await sent()
  const place = page.get('.activity').element
  expect(line(page)).toEqual(['Wird gesendet'])
  expect(page.get('.activity .status-dot').classes()).toContain('underway')
  expect(said(page)).toContain('Wird gesendet')
  await report({}, user('Los'), user('Weiter'))
  expect(line(page)).toEqual(['Arbeitet'])
  expect(page.get('.activity .status-dot').classes()).toContain('status-running')
  expect(said(page)).not.toContain('Wird gesendet')
  await report({ status: 'running', runId: 'r', runMs: 1000 })
  expect(line(page)).toEqual(['Arbeitet0:01'])
  await answer()
  expect(line(page)).toEqual(['Arbeitet0:01'])
  expect(page.get('.activity').element).toBe(place)
})

it('verschwindet, wenn der Agent nicht beginnt, und sagt, was der Rechner meldet', async () => {
  computer.state.refuse = 'busy'
  const { page, report, answer } = await sent()
  await report({}, user('Los'), user('Weiter'))
  expect(line(page)).toEqual(['Arbeitet'])
  await answer()
  expect(line(page)).toEqual([])
  expect(page.get('textarea').element.value).toBe('Weiter')
  expect(page.find('[role="alert"]').exists()).toBe(true)
})

it('verschwindet auch, wenn der Lauf gleich scheitert', async () => {
  const { page, report, answer } = await sent()
  await report({ ending: { kind: 'failed' } }, user('Los'), user('Weiter'))
  await answer()
  expect(line(page)).toEqual([])
  expect(page.get('.ending').text()).toBe('Auftrag fehlgeschlagen')
})

it('sagt beim Nachreichen die ganze Zeit, was der Agent tut', async () => {
  const { page, report, answer } = await sent({ status: 'running', runId: 'r' }, command)
  expect(line(page)).toEqual(['Befehlnpm testWird gesendet'])
  expect(before(page, 'Weiter', 'Wird gesendet')).toBe(true)
  await report({}, command, user('Weiter'))
  await answer()
  expect(line(page)).toEqual(['Arbeitet'])
  expect(before(page, 'Weiter', 'Arbeitet')).toBe(true)
})

it('zeigt eine wartende Nachricht gleich unter der Zeile', async () => {
  const { page, report, answer } = await sent({ status: 'running', runId: 'r', queues: true })
  expect(line(page)).toEqual(['Arbeitet'])
  expect(before(page, 'Arbeitet', 'Weiter')).toBe(true)
  const waiting = () => page.get('section[aria-label="Wartende Nachrichten"]')
  expect(waiting().text()).toContain('Wird gesendet')
  await report({ waiting: { messages: [{ id: REQUEST, text: 'Weiter' }] } })
  await answer()
  expect(line(page)).toEqual(['Arbeitet'])
  expect(before(page, 'Arbeitet', 'Weiter')).toBe(true)
  expect(waiting().findAll('.under')).toHaveLength(1)
  expect(waiting().text()).not.toContain('Wird gesendet')
})
