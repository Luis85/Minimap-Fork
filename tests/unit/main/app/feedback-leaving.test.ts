/** Ein bestätigtes Beenden entwertet die Zustimmung bis zum Beginn des POST (release/08). */
import { expect, it, vi } from 'vitest'
import { quitFlow, quitTimeouts } from '@src/main/app/quit-flow'
import { app } from '@src/shared/contract/app'
import { feedback as api } from '@src/shared/contract/feedback'
import { deferred } from '@tests/support/deferred'
import { fakeSystemHost } from '@tests/unit/fake-system-host'
import { attemptedAt } from '../agent-api/feedback-service.testutil'
import { valueOf } from '../agent-api/feedback.testutil'
import { expired, setup } from '../ipc/routes/feedback.testutil'
import { fakeApp } from './quit-flow.testutil'

function quittingWindow({ feedback, leave, page, scopeOf, quitting }: ReturnType<typeof setup>) {
  const fake = fakeApp()
  const { dialog } = fakeSystemHost()
  const flow = quitFlow(fake.app, {
    ...quitTimeouts,
    quiet: () => false,
    ask: () => leave.askToLeave(page, dialog, scopeOf),
    onAllowed: feedback.expirePreviews,
    steps: () => [],
    log: { error: vi.fn(), info: vi.fn() }
  })
  quitting.mockImplementation(flow.isQuitting)
  function ask() {
    fake.requestQuit()
    expect(flow.isAsking()).toBe(true)
    expect(page.send.mock.lastCall![0]).toBe(app.leaveRequested.channel)
    return Number(page.send.mock.lastCall![1])
  }
  return { ...fake, flow, ask }
}

it.each([false, true])('entwertet beim zweiten Beenden die Zustimmung (Abbruch: %s)', async (cancelAgain) => {
  const box = setup()
  const { call, page, leave, github, store } = box
  const { ref } = await box.begin()
  const { token: firstToken } = valueOf(await call(api.preview, ref, page))
  const consent = { ...ref, token: firstToken }
  const { flow, ask, abort, quitted } = quittingWindow(box)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    // Die erste Frage ist noch offen, als der Kern das Ende erzwingt und Electron es abbricht.
    abort(true)
    const first = ask()
    leave.checkingLeave(first, page)
    flow.end()
    expect(flow.isQuitting()).toBe(true)
    await vi.advanceTimersByTimeAsync(quitTimeouts.allowedLimitMs + 1)
    expect(flow.isQuitting()).toBe(false)
    expect(await call(api.publish, consent, page)).toEqual(expired)

    const { token } = valueOf(await call(api.preview, ref, page))
    const before = store.read()
    const checked = deferred<void>()
    const post = vi.fn()
    github.create.mockImplementationOnce(async (text, record) => {
      await checked.promise
      if (record(attemptedAt)) post(text)
      return { reason: 'unavailable' }
    })
    const pending = call(api.publish, { ...ref, token }, page)
    expect(github.create).toHaveBeenCalledOnce()

    // Beim erneuten Fragen kommt noch der Abbruch der ersten Frage zurück.
    abort(cancelAgain)
    const second = ask()
    expect(second).not.toBe(first)
    await vi.advanceTimersByTimeAsync(0)
    leave.answerLeave(second, true, page)
    await vi.advanceTimersByTimeAsync(0)
    expect(flow.isQuitting()).toBe(true)
    if (cancelAgain) {
      // Erst wenn die vorübergehende Sperre weg ist, ist die Entwertung der Zustimmung allein ausschlaggebend.
      await vi.advanceTimersByTimeAsync(quitTimeouts.allowedLimitMs + 1)
      expect(flow.isQuitting()).toBe(false)
    }
    checked.resolve()
    const reply = await pending
    expect(post).not.toHaveBeenCalled()
    expect(quitted()).toBe(!cancelAgain)
    expect(reply).toEqual(expired)
    expect(store.read()).toEqual(before)
  } finally {
    vi.useRealTimers()
  }
})
