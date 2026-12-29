/** Vorübergehend bearbeitbare Fenster, auch auf der Startseite ohne Ordner. */
import { expect, it, vi } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createLeave } from '@src/main/windows/leave'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakeSystemHost } from '../../fake-system-host'

function setup() {
  const page = fakePage(1)
  const scopes = createConnectionScopes(vi.fn())
  const scope = scopes.scopeOf(page)
  const discard = vi.fn()
  const { dialog } = fakeSystemHost()
  const leave = createLeave(discard)
  const ask = () => {
    const transition = Symbol()
    const result = leave.askToLeave(page, dialog, scopes.scopeOf, transition)
    const requestId = Number(page.send.mock.lastCall![1])
    return { result, requestId, allowed: () => leave.stillAllowed(page, transition) }
  }
  return { page, scopes, scope, leave, discard, ask, dialog }
}

it('nur die aktuelle Anmeldung ihres Bereichs gibt die Seite frei', () => {
  const { page, scope, scopes, leave } = setup()
  const other = fakePage(2)
  const first = leave.protect(page, scope)
  const second = leave.protect({ ...page }, scope)
  expect(first).toBeGreaterThan(0)
  expect(second).toBeGreaterThan(first)
  leave.release(scope, first)
  leave.release(scopes.scopeOf(other), second)
  expect(leave.registration(page)).toBe(second)
  expect(leave.registration(other)).toBeUndefined()
  leave.release(scope, second)
  expect(leave.hasProtectedPage()).toBe(false)
})

it('beendet nur den Schutz der alten Seite und ignoriert ihre verspätete Abmeldung', () => {
  const { page, scope, scopes, leave } = setup()
  const first = leave.protect(page, scope)
  scopes.endScopeOf(page, 'reload')
  expect(leave.registration(page)).toBeUndefined()
  const current = leave.protect(page, scopes.scopeOf(page))
  leave.release(scope, first)
  leave.protect(page, scope)
  expect(leave.registration(page)).toBe(current)
  scopes.dispose()
  expect(leave.hasProtectedPage()).toBe(false)
})

it('eine Anmeldung widerruft auch die Zustimmung zum Verwerfen eines Entwurfs', async () => {
  const { page, scope, leave, ask, discard } = setup()
  const question = ask()
  leave.answerLeave(question.requestId, true, page, [{ path: 'Plan.md', revision: 'eins' }])
  expect(await question.result).toBe(true)
  expect(question.allowed()).toBe(true)
  leave.protect(page, scope)
  expect(question.allowed()).toBe(false)
  leave.closed(page.id, absolutePath('/projekt'))
  expect(discard).not.toHaveBeenCalled()
})

it('eine neue Anmeldung beendet eine offene Frage sofort und die alte Antwort gilt nicht mehr', async () => {
  const { page, scope, leave, ask } = setup()
  leave.protect(page, scope)
  const first = ask()
  leave.checkingLeave(first.requestId, page)
  leave.protect(page, scope)
  expect(await first.result).toBe(false)
  const next = ask()
  leave.answerLeave(first.requestId, true, page)
  expect(first.allowed()).toBe(false)
  expect(next.allowed()).toBe(false)
  leave.answerLeave(next.requestId, true, page)
  expect(await next.result).toBe(true)
  expect(next.allowed()).toBe(true)
})

it('fragt auch beim Laden, solange der alte Bereich noch eine Eingabe schützt', async () => {
  const { page, scope, leave, ask } = setup()
  leave.protect(page, scope)
  page.isLoading = () => true
  const question = ask()
  leave.answerLeave(question.requestId, false, page)
  expect(await question.result).toBe(false)
})

it('beendet beide überholten Fragen sofort, auch wenn die erste schon angezeigt wird', async () => {
  vi.useFakeTimers()
  try {
    const { page, scope, leave, ask, dialog } = setup()
    leave.protect(page, scope)
    const first = ask()
    leave.checkingLeave(first.requestId, page)
    const second = ask()
    leave.protect(page, scope)
    const replies = vi.fn()
    void Promise.all([first.result, second.result]).then(replies)
    await vi.advanceTimersByTimeAsync(0)
    expect(replies).toHaveBeenCalledExactlyOnceWith([false, false])
    await vi.runAllTimersAsync()
    expect(dialog.message).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('nur die aktuelle Eingabe widerruft eine erteilte Freigabe und ändert den Stand der Abmeldeprüfung', async () => {
  const { page, scope, scopes, leave, ask, discard } = setup()
  const old = leave.protect(page, scope)
  const registration = leave.protect(page, scope)
  const before = leave.inputRevisions()
  const question = ask()
  leave.answerLeave(question.requestId, true, page, [{ path: 'text.md', revision: 'a' }])
  expect(await question.result).toBe(true)
  leave.changed(scope, old)
  leave.changed(scopes.scopeOf(fakePage(2)), registration)
  expect(question.allowed()).toBe(true)
  expect(leave.inputRevisions()).toEqual(before)
  leave.changed(scope, registration)
  expect(leave.inputRevisions()).not.toEqual(before)
  expect(leave.registration(page)).toBe(registration)
  expect(question.allowed()).toBe(false)
  leave.closed(page.id, absolutePath('/projekt'))
  expect(discard).not.toHaveBeenCalled()
  leave.release(scope, registration)
  expect(leave.inputRevisions()).toEqual([])
})

it('lässt die Oberfläche während der offenen Frage noch speichern', async () => {
  const { page, scope, leave, ask } = setup()
  const registration = leave.protect(page, scope)
  const question = ask()
  leave.checkingLeave(question.requestId, page)
  leave.changed(scope, registration)
  leave.answerLeave(question.requestId, true, page)
  expect(await question.result).toBe(true)
  expect(question.allowed()).toBe(true)
})

it('wertet eine bereits beantwortete Frage auch vor Verarbeitung der Zusage neu aus', async () => {
  const { page, scope, leave, ask } = setup()
  const registration = leave.protect(page, scope)
  const question = ask()
  leave.answerLeave(question.requestId, true, page)
  leave.changed(scope, registration)
  expect(await question.result).toBe(false)
  expect(question.allowed()).toBe(false)
})
