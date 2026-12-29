/** Eine bestätigte Beendigung sperrt neue Veröffentlichungen, auch bevor die alte Fensterseite endet (release/08). */
import { expect, it, vi } from 'vitest'
import { quitFlow, quitTimeouts } from '@src/main/app/quit-flow'
import { app } from '@src/shared/contract/app'
import { feedback as api } from '@src/shared/contract/feedback'
import { deferred } from '@tests/support/deferred'
import { fakeSystemHost } from '@tests/unit/fake-system-host'
import { attemptedAt } from '../../agent-api/feedback-service.testutil'
import { fields, issue, valueOf } from '../../agent-api/feedback.testutil'
import { fakeApp } from '../../app/quit-flow.testutil'
import { expired, setup } from './feedback.testutil'

async function preview() {
  const box = setup()
  const { registration, ref } = await box.begin()
  const { token } = valueOf(await box.call(api.preview, ref, box.page))
  return { ...box, registration, ref, consent: { ...ref, token } }
}

it.each(['leavingPage', 'quitting'] as const)(
  'sperrt bei %s den alten Versand, lässt die letzte Eingabe aber zu',
  async (phase) => {
    const box = await preview()
    const { page, registration, call, github, consent, ref, store } = box
    const before = store.read()
    if (phase === 'quitting') box.quitting.mockReturnValue(true)
    else box.leavingPage()
    expect(await call(api.publish, consent, page)).toEqual(expired)
    expect(await call(api.preview, ref, page)).toEqual(expired)
    expect(await call(api.reconcile, ref, page)).toEqual(expired)
    expect(github.create).not.toHaveBeenCalled()
    expect(github.account).toHaveBeenCalledOnce()
    expect(store.read()).toEqual(before)
    const edit = { ref, fields: { ...fields, title: 'Letzte Eingabe' } }
    const saved = valueOf(await call(api.save, { registration, sequence: 2, edit }, page))
    expect(saved.fields).toEqual(edit.fields)
    expect(await call(api.close, { registration }, page)).toBe(true)
  }
)

it.each(['leavingPage', 'quitting'] as const)(
  'stoppt bei %s einen Versand während der Kontoabfrage vor dem POST',
  async (phase) => {
    const box = await preview()
    const { page, call, github, consent, store } = box
    const before = store.read()
    const wait = deferred<void>()
    const recorded = deferred<boolean>()
    github.create.mockImplementationOnce(async (_post, record) => {
      await wait.promise
      recorded.resolve(record(attemptedAt))
      return { reason: 'unavailable' }
    })
    const pending = call(api.publish, consent, page)
    expect(github.create).toHaveBeenCalledOnce()
    if (phase === 'quitting') box.quitting.mockReturnValue(true)
    else box.leavingPage()
    wait.resolve()
    expect(await recorded.promise).toBe(false)
    expect(await pending).toEqual(expired)
    expect(store.read()).toEqual(before)
  }
)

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

it('verwirft beim zweiten Beschluss auch eine neue Zustimmung mit noch offener Kontoprüfung', async () => {
  const box = await preview()
  const { call, page, leave, github, consent, ref, store } = box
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
    abort(false)
    const second = ask()
    expect(second).not.toBe(first)
    await vi.advanceTimersByTimeAsync(0)
    leave.answerLeave(second, true, page)
    await vi.advanceTimersByTimeAsync(0)
    checked.resolve()
    const reply = await pending
    expect(post).not.toHaveBeenCalled()
    expect(quitted()).toBe(true)
    expect(reply).toEqual(expired)
    expect(store.read()).toEqual(before)
  } finally {
    vi.useRealTimers()
  }
})

it('bewahrt den bestätigten Link, wenn der POST vor dem Neuladen schon begonnen hat', async () => {
  const { page, call, github, consent, leavingPage, endScopeOf, store } = await preview()
  const wait = deferred<void>()
  github.create.mockImplementationOnce(async (_post, record) => {
    if (!record(attemptedAt)) return { reason: 'unavailable' }
    await wait.promise
    return { value: issue }
  })
  const pending = call(api.publish, consent, page)
  expect(store.read()).toMatchObject({ value: { drafts: [{ status: { kind: 'unclear', attemptedAt } }] } })
  leavingPage()
  endScopeOf(page, 'reload')
  wait.resolve()
  await pending
  expect(store.read()).toMatchObject({ value: { drafts: [{ status: { kind: 'published', issue } }] } })
  expect(github.create).toHaveBeenCalledOnce()
})
