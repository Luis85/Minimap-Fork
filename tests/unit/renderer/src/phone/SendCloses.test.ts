/** Nach dem Senden schließen sich Eingabefeld und Bildschirmtastatur (remote-control/202). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteOffer } from '@src/shared/remote'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { fakeComputer, holdOrders } from './fake-computer'
import { button, click, open, openTab, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const claude = {
  id: 'claude' as const,
  state: 'ready' as const,
  models: [{ id: 'opus', efforts: [], defaultEffort: null }],
  profiles: ['read-only' as const, 'ask-first' as const]
}
const offer: RemoteOffer = { worktree: true, providers: [claude] }
const say = (text: string) => ({ kind: 'message', role: 'user', text }) as const
let computer: ReturnType<typeof fakeComputer>
/** Ob ein Finger tippt. */
let coarse: boolean
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  coarse = true
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(pointer: coarse)' && coarse,
    addEventListener() {},
    removeEventListener() {}
  }))
  computer = fakeComputer()
  Object.assign(computer.state, { control: true, start: true, inbox: true })
  computer.projects.push({ id: ID, name: 'minimap' })
  computer.offers.set(ID, offer)
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const field = (page: VueWrapper) => page.get<HTMLTextAreaElement>('.view textarea, .dock textarea')
const typing = () => document.activeElement?.tagName === 'TEXTAREA'
async function type(page: VueWrapper, text = 'Weiter'): Promise<void> {
  field(page).element.focus()
  await field(page).setValue(text)
  await settle(GUARD_MS)
}
/** Tippt unten, ohne auf den Rechner zu warten; „Abzweigen“ steht auch an der Antwort. */
const tap = (page: VueWrapper, text: string) =>
  page
    .findAll('button')
    .filter((item) => (item.text() || item.attributes('aria-label')) === text)
    .at(-1)!
    .trigger('click')

const fields: Record<string, [action: string, enter: () => Promise<VueWrapper>]> = {
  Chat: [
    'Senden',
    async () => {
      computer.add({ id: ID }, { writable: true })
      const page = await pairedPage()
      await open(page)
      return page
    }
  ],
  Abzweigen: [
    'Abzweigen',
    async () => {
      computer.add({ id: ID, projectId: ID, nth: 1 }, { writable: true })
      computer.histories.set(ID, [say('Eins'), { kind: 'message', role: 'assistant', text: 'Zwei' }])
      computer.marks.set(ID, { turns: [{ at: 2, turn: 't1' }] })
      const page = await pairedPage()
      await open(page)
      await page.get('.message button[aria-label="Ab dieser Antwort abzweigen"]').trigger('click')
      return page
    }
  ],
  'neue Session': ['Senden', pairedPage],
  'Antwort auf eine Frage': [
    'Antworten',
    async () => {
      const request = {
        requestId: 'q',
        actionId: 'a',
        runId: 'r',
        kind: 'question',
        subject: 'Wie?',
        canApprove: false
      }
      computer.add({ id: ID, status: 'needs-you' }, { requests: [request as never] })
      const page = await pairedPage()
      await open(page)
      return page
    }
  ],
  Terminal: [
    'Text einfügen',
    async () => {
      computer.add({ id: ID, kind: 'terminal' }, { terminal: { lines: ['$ '], row: 0, column: 2, interactive: true } })
      const page = await pairedPage()
      await open(page)
      return page
    }
  ],
  Mindmap: [
    'Abzweigen',
    async () => {
      computer.add({ id: 'a', title: 'A', projectId: ID, nth: 1 }, { writable: true })
      computer.add({ id: 'b', title: 'B', projectId: ID, nth: 2, origins: [{ session: 'a' }] }, { writable: true })
      const page = await pairedPage()
      await page.get('.master [aria-label^="Mindmap, "]').trigger('click')
      await settle()
      return page
    }
  ],
  Inbox: [
    'Senden',
    async () => {
      computer.inbox.addProject(ID, 'minimap')
      computer.inbox.add(crypto.randomUUID(), { row: { title: 'Doku' } })
      const page = await pairedPage()
      await openTab(page, 'Inbox')
      await open(page)
      return page
    }
  ]
}

describe.each(Object.entries(fields))('%s', (_name, [action, enter]) => {
  it('schließt die Tastatur sofort und legt den Fokus auf den Inhalt', async () => {
    const page = await enter()
    await type(page)
    expect(typing()).toBe(true)
    holdOrders(computer)
    void tap(page, action)
    expect(typing()).toBe(false)
    expect(document.activeElement?.classList.contains('content')).toBe(true)
  })
})

/** Ein offener Chat mit getippter Nachricht, deren Annahme der Rechner zurückhält. */
async function chat(view: Parameters<typeof computer.add>[1] = {}) {
  computer.add({ id: ID }, { writable: true, ...view })
  computer.histories.set(ID, [say('Eins'), say('Zwei')])
  const page = await pairedPage()
  await open(page)
  await type(page)
  return page
}

it('lässt den Fokus mit Maus und Tastatur im Feld', async () => {
  coarse = false
  const page = await chat()
  await click(page, 'Senden')
  expect(typing()).toBe(true)
})

it('zeigt den Text wieder, wenn er nicht ankam, ohne die Tastatur zu öffnen', async () => {
  const page = await chat()
  computer.state.refuse = 'changed'
  await click(page, 'Senden')
  await settle()
  expect(field(page).element.value).toBe('Weiter')
  expect(typing()).toBe(false)
})

it('schickt beim zweiten Tippen weder doppelt noch „Unterbrechen“', async () => {
  const page = await chat({ status: 'running', runId: 'r', queues: true, writable: false })
  const place = () => page.get('.phone-composer :is(.send, .interrupt)')
  const answers = holdOrders(computer)
  await place().trigger('click')
  await place().trigger('click')
  answers.release()
  await settle()
  await place().trigger('click')
  await settle()
  expect(computer.sent).toHaveLength(1)
  expect(computer.actions()).toEqual([])
})

it('schließt sie weder beim Anhängen noch beim Unterbrechen', async () => {
  const page = await chat({ status: 'running', runId: 'r', queues: true, writable: false })
  for (const name of ['Hinzufügen', 'Unterbrechen']) {
    if (name === 'Unterbrechen') await type(page, '')
    const press = new MouseEvent('mousedown', { cancelable: true, bubbles: true })
    button(page, name).element.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)
    await click(page, name)
    expect(typing()).toBe(true)
  }
})

it.each([
  ['am Ende', 150],
  ['weiter oben', 20]
])('steht nach dem Senden am Ende, auch wenn man vorher %s las (remote-control/263)', async (_name, from) => {
  computer.add({ id: ID }, { writable: true })
  computer.histories.set(ID, [say('Eins'), say('Zwei')])
  const page = await pairedPage()
  await open(page)
  const box = page.get<HTMLElement>('.view .scroll').element
  Object.defineProperty(box, 'clientHeight', { configurable: true, value: 50 })
  Object.defineProperty(box, 'scrollHeight', { configurable: true, value: 200 })
  box.scrollTop = from
  await page.get('.view .scroll').trigger('scroll')
  await type(page)
  await click(page, 'Senden')
  expect(box.scrollTop).toBe(200)
  // Danach entscheidet wieder der Leser.
  box.scrollTop = 20
  await page.get('.view .scroll').trigger('scroll')
  computer.histories.set(ID, [say('Eins'), say('Zwei'), say('Drei')])
  computer.changed()
  await settle()
  expect(box.scrollTop).toBe(20)
})
