/** Die stille Frage nach Ungespeichertem (remote-control/121): Sie zeigt nie etwas, und ohne Antwort gilt Ja. */
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { QUESTION_TIMEOUT_MS } from '@src/main/page/window-question'
import { createLeave } from '@src/main/windows/leave'
import { app as contract } from '@src/shared/contract/app'
import { asContents, createFakeWebContents } from '../../fake-window'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function ask(state: object = {}) {
  const app = new EventEmitter()
  const scopes = createConnectionScopes(vi.fn())
  scopes.track({ on: (event, listener) => (app.on(event, listener), { dispose: () => void app.off(event, listener) }) })
  const contents = createFakeWebContents()
  app.emit('web-contents-created', {}, asContents(contents))
  Object.assign(contents, state)
  const leave = createLeave()
  const page = asContents(contents)
  const answer = leave.unsaved(page, scopes.scopeOf)
  return {
    answer,
    contents,
    reply: (unsaved: boolean) => leave.answerUnsaved(contents.send.mock.lastCall![1] as number, unsaved, page)
  }
}

it.each([true, false])('gibt die Antwort des Fensters weiter: %s', async (unsaved) => {
  const { answer, contents, reply } = ask()
  expect(contents.send.mock.lastCall![0]).toBe(contract.unsavedRequested.channel)
  reply(unsaved)
  expect(await answer).toBe(unsaved)
})

it('hält ein Fenster, das schweigt oder nicht antworten kann, für ungespeichert', async () => {
  const { answer } = ask()
  await vi.advanceTimersByTimeAsync(QUESTION_TIMEOUT_MS)
  expect(await answer).toBe(true)
  expect(await ask({ loading: true }).answer).toBe(true)
})

it('hat in einem geschlossenen Fenster nichts zu verlieren', async () => {
  expect(await ask({ destroyed: true }).answer).toBe(false)
})
