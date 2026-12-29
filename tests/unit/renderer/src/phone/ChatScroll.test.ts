/** Wer am Ende liest, bleibt dort, wodurch der Verlauf auch wächst; unter einem Finger rollt nichts (remote-control/218). */
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { COAST_MS } from '@src/renderer/src/phone/composables/use-finger'
import { fakeComputer } from './fake-computer'
import { narrow, open, pairedPage, settle, stubResize } from './phone-page'

enableAutoUnmount(afterEach)
let resize: () => void
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  ;({ resize } = stubResize())
  const computer = fakeComputer()
  computer.add({ id: 'chat', title: 'Chat' }, { writable: true })
  computer.histories.set('chat', [{ kind: 'message', role: 'assistant', text: 'Fertig' }])
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

/** Ein Verlauf mit Höhe: happy-dom rechnet keine. */
async function log() {
  const page = await pairedPage()
  await open(page)
  const box = page.get('.log').element
  let content = 500
  Object.defineProperty(box, 'clientHeight', { configurable: true, value: 100 })
  Object.defineProperty(box, 'scrollHeight', { configurable: true, get: () => content })
  resize()
  const grow = (): void => {
    content += 60
    resize()
  }
  const scroll = (to: number): void => {
    box.scrollTop = to
    box.dispatchEvent(new Event('scroll'))
  }
  /** Der Abstand zum Ende. */
  const left = (): number => box.scrollHeight - box.clientHeight - box.scrollTop
  const touch = (type: string, fingers: number) =>
    box.dispatchEvent(Object.assign(new Event(type), { touches: Array.from({ length: fingers }) }))
  return { box, grow, scroll, left, touch, enlarge: () => (content += 60) }
}

it('folgt dem Ende auch ohne neuen Stand des Chats', async () => {
  const { grow, left, box, scroll } = await log()
  grow()
  expect(left()).toBeLessThanOrEqual(0)
  scroll(200)
  grow()
  expect(box.scrollTop).toBe(200)
})

it('verliert das Ende nicht, wenn das Rollen von eben erst nach dem Wachsen gemeldet wird', async () => {
  const { enlarge, box, left } = await log()
  enlarge()
  box.dispatchEvent(new Event('scroll'))
  resize()
  expect(left()).toBeLessThanOrEqual(0)
})

it('setzt die Stelle nicht, solange ein Finger rollt oder der Schwung danach, und holt es dann nach', async () => {
  const { grow, box, left, touch } = await log()
  const before = box.scrollTop
  touch('touchstart', 1)
  grow()
  expect(box.scrollTop).toBe(before)
  touch('touchend', 0)
  await settle(COAST_MS - 50)
  box.dispatchEvent(new Event('scroll'))
  await settle(COAST_MS - 50)
  expect(box.scrollTop).toBe(before)
  await settle(COAST_MS)
  expect(left()).toBeLessThanOrEqual(0)
})
