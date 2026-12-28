/** Jede Bestätigung besitzt ihren eigenen Abbruch, auch hinter einer anderen Frage. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'

const question = { title: 'Erneut versuchen?', action: 'Sichern' }
let dialogs: ReturnType<typeof useDialogsStore>

beforeEach(() => {
  setActivePinia(createPinia())
  dialogs = useDialogsStore()
})

it('nimmt eine bereits abgebrochene Bestätigung gar nicht auf', async () => {
  const controller = new AbortController()
  controller.abort()
  const result = dialogs.confirm(question, controller.signal)
  expect(dialogs.question).toBeUndefined()
  expect(await result).toBe(false)
})

it('entfernt nur den wartenden Eintrag, auch bei dreimal derselben Frage', async () => {
  const controller = new AbortController()
  const first = dialogs.confirm(question)
  const visible = dialogs.question!
  const second = dialogs.confirm(question, controller.signal)
  const third = dialogs.confirm(question)
  controller.abort()
  expect(await second).toBe(false)
  expect(dialogs.question).toBe(visible)
  dialogs.answer(true)
  expect(await first).toBe(true)
  expect(dialogs.question?.id).not.toBe(visible.id)
  dialogs.answer(false)
  expect(await third).toBe(false)
  expect(dialogs.question).toBeUndefined()
})

it('wertet das Zurückziehen als Nein und lässt späte Antworten samt Alternative ins Leere gehen', async () => {
  const controller = new AbortController()
  const choose = vi.fn()
  const first = dialogs.confirm({ ...question, alternative: { label: 'Verwerfen', choose } }, controller.signal)
  const old = dialogs.question!
  const next = dialogs.confirm({ title: 'Weiter?', action: 'Weiter' })
  controller.abort()
  old.resolve(true)
  old.alternative!.choose()
  expect(await first).toBe(false)
  expect(choose).not.toHaveBeenCalled()
  expect(dialogs.question?.title).toBe('Weiter?')
  dialogs.answer(true)
  expect(await next).toBe(true)
})

it.each([true, false])('meldet den Zuhörer nach der Antwort %s vor der nächsten Frage ab', async (confirmed) => {
  const controller = new AbortController()
  const remove = vi.spyOn(controller.signal, 'removeEventListener')
  const first = dialogs.confirm(question, controller.signal)
  const old = dialogs.question!
  const next = dialogs.confirm(question)
  dialogs.answer(confirmed)
  expect(remove).toHaveBeenCalledWith('abort', expect.any(Function))
  const current = dialogs.question!
  controller.abort()
  old.resolve(!confirmed)
  expect(dialogs.question).toBe(current)
  expect(await first).toBe(confirmed)
  dialogs.answer(true)
  expect(await next).toBe(true)
})
