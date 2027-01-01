/** Ein Tipp hat sofort eine sichtbare Folge, auch wenn der Rechner noch nicht geantwortet hat (remote-control/259). */
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { remoteItems } from '@src/shared/remote'
import { fakeComputer, holdOrders } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle } from './phone-page'

const request = { requestId: 'q', actionId: 'a', runId: 'r' }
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

it('Senden: Die Nachricht steht im Verlauf, das Feld ist leer', async () => {
  computer.add({ id: 'chat' }, { writable: true })
  computer.histories.set('chat', [{ kind: 'message', role: 'user', text: 'Los' }])
  const page = await pairedPage()
  await open(page)
  holdOrders(computer)
  await page.get('textarea').setValue('Weiter')
  await click(page, 'Senden')
  expect(page.get('.history').text()).toContain('Weiter')
  expect(page.get('textarea').element.value).toBe('')
})

it('Freigeben: Die gewählte Antwort ist unterwegs, die übrigen sind gesperrt', async () => {
  const command = { ...request, kind: 'command', subject: 'npm test', canApprove: true } as const
  computer.add({ id: 'chat', status: 'needs-you' }, { runId: 'r', requests: [command] })
  const page = await pairedPage()
  await open(page)
  await settle(GUARD_MS)
  holdOrders(computer)
  await click(page, 'Einmal erlauben')
  expect(button(page, 'Einmal erlauben').attributes('aria-busy')).toBe('true')
  expect(button(page, 'Ablehnen').attributes('disabled')).toBeDefined()
})

it('Öffnen: Die Ansicht wechselt, bevor der Chat gelesen ist', async () => {
  computer.add({ id: 'chat', title: 'Suchindex' })
  const page = await pairedPage()
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
    path.startsWith(remoteItems.chat) ? new Promise(() => {}) : computer.fetch(path, init)
  )
  await open(page)
  expect(page.get('.view h1').text()).toContain('Suchindex')
})
