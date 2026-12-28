/** Eine zurückgezogene Dateifrage darf keine Antwort für diesen oder einen anderen Weg auslösen. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { fakeApi } from '@tests/unit/api-module'
import { settle } from '../frame/leave-probe.testutil'

const question = {
  message: 'Datei ersetzen?',
  choices: [
    { id: 'replace', label: 'Ersetzen' },
    { id: 'keep', label: 'Behalten' }
  ],
  cancelId: 'keep'
}
let editing: ReturnType<typeof useEditingStore>

beforeEach(() => {
  setActivePinia(createPinia())
  fakeApi().app.focusWindow.mockClear()
  editing = useEditingStore()
})

it('überspringt eine schon abgebrochene Frage, ohne sie zu prüfen oder das Fenster zu holen', async () => {
  const controller = new AbortController()
  controller.abort()
  const needed = vi.fn(() => true)
  expect(await editing.ask(question, { signal: controller.signal, needed })).toBe('keep')
  expect(needed).not.toHaveBeenCalled()
  expect(editing.asking).toBeUndefined()
  expect(fakeApi().app.focusWindow).not.toHaveBeenCalled()
})

it('beendet das Warten sofort und lässt die nächste Frage hinter der sichtbaren', async () => {
  const first = editing.askUnsaved('eins.md')
  await settle()
  const visible = editing.asking!
  const controller = new AbortController()
  const needed = vi.fn(() => true)
  const answered = vi.fn()
  const waiting = editing.ask(question, { signal: controller.signal, needed, answered })
  const last = editing.askUnsaved('drei.md')
  controller.abort()
  expect(await waiting).toBe('keep')
  expect(editing.asking).toBe(visible)
  visible.resolve('save')
  expect(await first).toBe('save')
  await settle()
  expect(needed).not.toHaveBeenCalled()
  expect(answered).not.toHaveBeenCalled()
  expect(editing.asking?.message).toContain('drei.md')
  expect(fakeApi().app.focusWindow).toHaveBeenCalledTimes(2)
  editing.asking!.resolve('discard')
  expect(await last).toBe('discard')
})

it('nimmt die sichtbare Frage zurück und ignoriert ein spätes „Verwerfen“', async () => {
  const controller = new AbortController()
  const first = editing.askUnsaved('alt.md', controller.signal)
  const next = editing.askUnsaved('neu.md')
  await settle()
  const old = editing.asking!
  expect(old.message).toContain('alt.md')
  controller.abort()
  expect(editing.asking).toBeUndefined()
  expect(await first).toBe('cancel')
  await settle()
  old.resolve('discard')
  expect(editing.asking?.message).toContain('neu.md')
  editing.asking!.resolve('cancel')
  expect(await next).toBe('cancel')
})

it('löst beim Abbruch keine Nutzerantwort aus und meldet den Zuhörer ab', async () => {
  const controller = new AbortController()
  const remove = vi.spyOn(controller.signal, 'removeEventListener')
  const answered = vi.fn()
  const result = editing.ask(question, { signal: controller.signal, answered })
  await settle()
  const old = editing.asking!
  controller.abort()
  old.resolve('replace')
  expect(await result).toBe('keep')
  expect(answered).not.toHaveBeenCalled()
  expect(remove).toHaveBeenCalledWith('abort', expect.any(Function))
})

it('verliert die gegebene Antwort auch bei Abbruch im Rückruf nicht', async () => {
  const controller = new AbortController()
  const remove = vi.spyOn(controller.signal, 'removeEventListener')
  const result = editing.ask(question, { signal: controller.signal, answered: () => controller.abort() })
  const callback = vi.fn()
  const next = editing.ask(question, callback)
  await settle()
  editing.asking!.resolve('replace')
  expect(await result).toBe('replace')
  expect(remove).toHaveBeenCalledWith('abort', expect.any(Function))
  await settle()
  editing.asking!.resolve('keep')
  expect(await next).toBe('keep')
  expect(callback).toHaveBeenCalledExactlyOnceWith('keep')
})

it('meldet den Zuhörer auch bei überholten Fragen und Fehlern ab und gibt die Reihe frei', async () => {
  const { signal } = new AbortController()
  const remove = vi.spyOn(signal, 'removeEventListener')
  const fail = () => {
    throw new Error('ausgefallen')
  }
  expect(await editing.ask(question, { signal, needed: () => false })).toBe('keep')
  expect(remove).toHaveBeenCalledOnce()
  await expect(editing.ask(question, { signal, needed: fail })).rejects.toThrow('ausgefallen')
  expect(remove).toHaveBeenCalledTimes(2)
  remove.mockClear()
  const result = editing.ask(question, { signal, answered: fail })
  await settle()
  editing.asking!.resolve('replace')
  await expect(result).rejects.toThrow('ausgefallen')
  expect(editing.asking).toBeUndefined()
  expect(remove).toHaveBeenCalledWith('abort', expect.any(Function))
  const next = editing.ask(question)
  await settle()
  editing.asking!.resolve('replace')
  expect(await next).toBe('replace')
})
