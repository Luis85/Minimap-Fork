/** Eine Freigabe reagiert sofort auf den Tipp und hält danach niemanden auf (remote-control/367). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { TOLD_MS } from '@src/renderer/src/phone/composables/use-answers'
import { remoteItems, remotePaths, type RemoteRequest } from '@src/shared/remote'
import { fakeComputer, holdOrders } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle } from './phone-page'

const command = (requestId: string): RemoteRequest => ({
  ...{ requestId, actionId: 'a', runId: 'r', kind: 'command' },
  ...{ subject: `npm run ${requestId}`, canApprove: true, forSession: true }
})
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

/** Ein Chat mit diesen offenen Anfragen; der erste Augenblick ist vorbei. */
async function asking(...ids: string[]): Promise<VueWrapper> {
  computer.add({ id: 'chat', status: 'needs-you' }, { runId: 'r', queues: true, requests: ids.map(command) })
  const page = await pairedPage()
  await open(page)
  await settle(GUARD_MS)
  return page
}
const once = 'Einmal erlauben'
const answered = () => computer.actions().map((action) => 'requestId' in action && action.requestId)
/** Der Rechner kennt nur noch diese als offen. */
const left = (...ids: string[]) =>
  Object.assign(computer.views.get('chat')!, {
    status: ids.length ? 'needs-you' : 'running',
    requests: ids.map(command)
  })
/** Das Lesen des Chats kommt nicht zurück, Aufträge schon. */
const holdReading = () =>
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
    path.startsWith(remoteItems.chat) ? new Promise(() => {}) : computer.fetch(path, init)
  )

it('zeigt sofort, was gewählt und unterwegs ist, und „Erlaubt“ erst nach der Zusage', async () => {
  const page = await asking('eins')
  const orders = holdOrders(computer)
  await click(page, once)
  expect(button(page, once).attributes('aria-busy')).toBe('true')
  expect(button(page, once).find('svg').exists()).toBe(true)
  expect(page.text()).not.toContain('Erlaubt')
  orders.release()
  await settle()
  expect(page.get('.verdict').text()).toBe('Erlaubt: npm run eins')
})

it('wartet nach der Zusage nicht auf das neue Lesen: Zeile und Eingabefeld stehen da', async () => {
  const page = await asking('eins')
  holdReading()
  await click(page, 'Ablehnen')
  expect(page.find('.approval').exists()).toBe(false)
  expect(page.get('.verdict').text()).toBe('Abgelehnt: npm run eins')
  await page.get('textarea').trigger('focusin')
  await page.get('textarea').setValue('Weiter')
  expect(button(page, 'Senden').attributes('disabled')).toBeUndefined()
  await settle(TOLD_MS)
  expect(page.find('.verdict').exists()).toBe(false)
})

it('nimmt fünf Anfragen nacheinander am selben Platz an, ohne den Chat dazwischen zu lesen', async () => {
  const ids = ['eins', 'zwei', 'drei', 'vier', 'fünf']
  const page = await asking(...ids)
  holdReading()
  const orders = ids.map(() => {
    let resolve = () => {}
    const promise = new Promise<void>((done) => (resolve = done))
    return { promise, resolve: () => resolve() }
  })
  let at = 0
  const fetch = globalThis.fetch
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path === remotePaths.action) await orders[at++]!.promise
    return fetch(path, init)
  })
  for (const [index, id] of ids.entries()) {
    const behind = ids.length - index - 1
    expect(page.get('.approval').text()).toContain(`npm run ${id}`)
    expect(page.find('.more').exists() && page.get('.more').text()).toBe(behind ? `noch ${behind} weitere` : false)
    await click(page, once)
    // Der Rechner braucht länger als ein Doppeltipp: Die nächste ist dann sofort bedienbar.
    await settle(GUARD_MS)
    orders[index]!.resolve()
    await settle()
    expect(page.find('.approval').exists()).toBe(behind > 0)
  }
  expect(answered()).toEqual(ids)
})

it('ein Doppeltipp gilt nicht der nächsten Anfrage', async () => {
  const page = await asking('eins', 'zwei')
  await click(page, once)
  expect(page.get('.approval').text()).toContain('npm run zwei')
  await click(page, once)
  expect(answered()).toEqual(['eins'])
  await settle(GUARD_MS)
  await click(page, once)
  expect(answered()).toEqual(['eins', 'zwei'])
})

it('lehnt der Rechner ab, steht die Karte wieder da, mit Grund und bedienbar', async () => {
  const page = await asking('eins')
  computer.state.refuse = 'busy'
  await click(page, once)
  expect(page.get('.approval').text()).toContain('npm run eins')
  expect(page.find('.verdict').exists()).toBe(false)
  expect(page.get('[role=alert]').text()).not.toBe('')
  computer.state.refuse = undefined
  await click(page, once)
  expect(page.get('.verdict').text()).toContain('Erlaubt')
})

it.each([
  ['kam an: Die Karte ist fort, ohne Fehler', true],
  ['kam nicht an: Die Karte steht mit Grund wieder da', false]
])('reißt die Verbindung beim Antworten ab, sieht die Seite nach; sie %s', async (_name, arrived) => {
  const page = await asking('eins')
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path !== remotePaths.action) return computer.fetch(path, init)
    if (arrived) left()
    throw new TypeError('Failed to fetch')
  })
  await click(page, once)
  await settle()
  expect(page.find('.approval').exists()).toBe(!arrived)
  expect(page.find('[role=alert]').exists()).toBe(!arrived)
  expect(page.find('.verdict').exists()).toBe(false)
  if (!arrived) expect(button(page, once).attributes('disabled')).toBeUndefined()
})

it('sagt Vorlesern das Ergebnis einmal', async () => {
  const page = await asking('eins')
  left()
  await click(page, once)
  const told = page.findAll('[role=status]').filter((one) => one.text().includes('Erlaubt: npm run eins'))
  expect(told).toHaveLength(1)
})
