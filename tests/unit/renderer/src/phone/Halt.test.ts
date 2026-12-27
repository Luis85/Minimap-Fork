/** Unterbrechen, während eine Nachricht wartet (remote-control/251): Die Seite sagt vorher, dass sie danach abgeht. */
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { button, click, open, pairedPage, settle } from './phone-page'
import { fakeComputer } from './fake-computer'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const run = { status: 'running', writable: false, queues: true, runId: 'r' } as const
const waiting = { messages: [{ id: 'm', text: 'Und schreib es ins Handbuch.' }] }
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

/** Der offene Chat mit einer wartenden Nachricht, „Unterbrechen“ schon getippt. */
async function asked(fields: object = {}) {
  computer.state.control = true
  computer.add({ id: ID, status: 'running' }, { ...run, waiting: { ...waiting, ...fields } })
  const page = await pairedPage()
  await open(page)
  await settle(GUARD_MS)
  await click(page, 'Unterbrechen')
  await settle(GUARD_MS)
  return page
}
const question = '[role=group][aria-label="Danach geht deine wartende Nachricht ab."]'

it('nennt die Nachricht, die danach abgeht, und unterbricht erst mit der Bestätigung', async () => {
  const page = await asked()
  expect(page.get(question).text()).toContain('Und schreib es ins Handbuch.')
  expect(computer.actions()).toEqual([])
  await page.get(question).findAll('button').at(-1)!.trigger('click')
  await settle()
  expect(computer.actions()).toMatchObject([{ decision: 'interrupt', runId: 'r' }])
  expect(page.find(question).exists()).toBe(false)
})

it('nimmt sie von dort zurück ins Eingabefeld; danach unterbricht ein Tipp sofort', async () => {
  const page = await asked()
  computer.views.set(ID, { sequence: 1, ...run })
  await page.get(question).get('.next button').trigger('click')
  await settle(GUARD_MS)
  expect(computer.actions()).toMatchObject([{ decision: 'withdraw', message: 'm' }])
  expect(page.find(question).exists()).toBe(false)
  expect(page.get('textarea').element.value).toBe('Und schreib es ins Handbuch.')
  await page.get('textarea').setValue('')
  await settle(GUARD_MS)
  await click(page, 'Unterbrechen')
  expect(computer.actions().at(-1)).toMatchObject({ decision: 'interrupt', runId: 'r' })
})

it('lässt den Lauf mit „Abbrechen“ weiterlaufen', async () => {
  const page = await asked()
  await click(page, 'Abbrechen')
  expect(page.find(question).exists()).toBe(false)
  expect(button(page, 'Unterbrechen').exists()).toBe(true)
  expect(computer.actions()).toEqual([])
})

it('fragt nicht mehr, wenn der Lauf inzwischen endete: Der nächste ist nicht gemeint', async () => {
  const page = await asked()
  computer.views.set(ID, { sequence: 2, ...run, runId: 'r2', waiting: { messages: [{ id: 'n', text: 'Zwei' }] } })
  computer.changed()
  await settle()
  expect(page.find(question).exists()).toBe(false)
  expect(computer.actions()).toEqual([])
})

it('unterbricht sofort, wenn die Nachricht ohnehin festhängt', async () => {
  const page = await asked({ paused: true, why: 'failed' })
  expect(page.find(question).exists()).toBe(false)
  expect(computer.actions()).toMatchObject([{ decision: 'interrupt', runId: 'r' }])
})
