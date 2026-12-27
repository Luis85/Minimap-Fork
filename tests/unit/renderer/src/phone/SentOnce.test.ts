/** Eine gesendete Nachricht steht vom Tippen an genau einmal da (remote-control/207). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { HistoryEntry } from '@src/shared/session'
import { fakeComputer, holdOrders } from './fake-computer'
import { click, narrow, open, pairedPage, settle } from './phone-page'

const user = (text: string): HistoryEntry => ({ kind: 'message', role: 'user', text })
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  computer.add({ id: 'chat', title: 'Chat' }, { writable: true })
  computer.histories.set('chat', [user('Los')])
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const count = (page: VueWrapper, text: string) =>
  page.findAll('.history .text').filter((item) => item.text() === text).length

/** Sendet `text`, dessen Annahme der Rechner noch zurückhält. */
async function sending(text = 'Weiter') {
  const request = '00000000-0000-4000-8000-000000000207'
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(request)
  const page = await pairedPage()
  await open(page)
  const answers = holdOrders(computer)
  await page.get('textarea').setValue(text)
  await click(page, 'Senden')
  /** Der Rechner zeigt die Nachricht schon im Verlauf. */
  const show = async (): Promise<void> => {
    computer.histories.set('chat', [user('Los'), user(text)])
    computer.arrived.set('chat', [request])
    computer.changed()
    await settle()
  }
  const release = async (): Promise<void> => {
    answers.release()
    await settle()
  }
  return { page, request, show, release }
}
afterEach(() => void vi.restoreAllMocks())

it('zeigt sie einmal, wenn der Verlauf vor der Antwort auf das Senden kommt', async () => {
  const { page, show, release } = await sending()
  expect(count(page, 'Weiter')).toBe(1)
  await show()
  expect(count(page, 'Weiter')).toBe(1)
  expect(page.find('.pending').exists()).toBe(false)
  expect(page.get('textarea').element.value).toBe('')
  await release()
  expect(count(page, 'Weiter')).toBe(1)
  expect(page.get('textarea').element.value).toBe('')
})

it('zeigt sie einmal, wenn beides zugleich kommt', async () => {
  const { page, show, release } = await sending()
  await Promise.all([show(), release()])
  expect(count(page, 'Weiter')).toBe(1)
  expect(page.find('.pending').exists()).toBe(false)
})

it('lässt sie stehen, bis der neue Stand gelesen ist', async () => {
  const { page, show, release } = await sending()
  const answered = fetch
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method !== 'POST' && path.startsWith('/chat/')) throw new TypeError('Failed to fetch')
    return answered(path, init)
  })
  await release()
  expect(count(page, 'Weiter')).toBe(1)
  expect(page.find('.pending').exists()).toBe(true)
  vi.stubGlobal('fetch', computer.fetch)
  await show()
  await settle(3_000)
  expect(count(page, 'Weiter')).toBe(1)
  expect(page.find('.pending').exists()).toBe(false)
})

it('zeigt denselben Text zweimal, wenn man ihn zweimal sendet', async () => {
  const { page, show } = await sending('Los')
  expect(count(page, 'Los')).toBe(2)
  await show()
  expect(count(page, 'Los')).toBe(2)
})

it('zeigt sie einmal, wenn sie auf das Ende des Laufs wartet', async () => {
  const { page, request, release } = await sending()
  Object.assign(computer.views.get('chat')!, { waiting: { messages: [{ id: request, text: 'Weiter' }] } })
  computer.changed()
  await settle()
  expect(page.find('.pending').exists()).toBe(false)
  expect(page.text().split('Weiter')).toHaveLength(2)
  await release()
  expect(page.text().split('Weiter')).toHaveLength(2)
})
