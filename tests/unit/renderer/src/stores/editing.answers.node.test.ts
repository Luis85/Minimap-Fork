/** Dateiantworten zwischen dem Klick, dem Speichern der anderen Bereiche und der Freigabe des Fensters. */
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import { LEAVE_SAVE_MS } from '@src/renderer/src/explorer/leave-wait'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { settle, typedFile } from '../frame/leave-probe.testutil'

let editing: ReturnType<typeof useEditingStore>
beforeEach(() => {
  setActivePinia(createPinia())
  editing = useEditingStore()
})
afterEach(() => vi.useRealTimers())

it('beendet alte Vorbehalte einmalig und meldet jede abgebrochene Fensterfrage bis zur Abmeldung', async () => {
  const api = fakeApi()
  api.app.answerLeave.mockImplementation(() => undefined as never)
  const ended = vi.fn()
  const stays = vi.fn()
  const off = editing.onStay(stays)
  editing.onLeaveEnd(ended)
  editing.addLeaveCheck(
    async () => false,
    () => true
  )
  editing.follow()
  for (const id of [1, 2]) {
    api.emit('app.leaveRequested', id)
    await settle()
  }
  off()
  api.emit('app.leaveRequested', 3)
  await settle()
  expect(ended).toHaveBeenCalledExactlyOnceWith('stays')
  expect(stays).toHaveBeenCalledTimes(2)
  expect(api.listeners('app.leaveRequested')).toBe(1)
})

it.each(['save', 'discard'])('„%s“ gilt schon beim Klick nur der gesehenen Grundlage', async (choice) => {
  const file = typedFile('a.md', 'Eins')
  let base = {}
  editing.register('p1', { ...file.guard, version: () => base })
  const closing = editing.confirmLeave()
  await settle()
  editing.asking!.resolve(choice)
  base = {}
  expect(await closing).toBe(false)
  expect([file.disk, file.discarded]).toEqual(['', []])
})

it('eine zweite Antwort aus der alten Frage trifft weder die nächste Datei noch ihren Auftrag', async () => {
  const a = typedFile('a.md', 'Eins')
  const b = typedFile('b.md', 'Zwei')
  const withdraw = vi.fn()
  editing.register('p1', { ...a.guard, withdraw })
  editing.register('p2', b.guard)
  const first = editing.confirmLeave(['p1'])
  const second = editing.confirmLeave(['p2'])
  await settle()
  const old = editing.asking!
  old.resolve('cancel')
  expect(await first).toBe(false)
  await settle()
  old.resolve('discard')
  expect(withdraw).toHaveBeenCalledExactlyOnceWith('leave')
  expect(editing.asking?.message).toContain('b.md')
  editing.asking!.resolve('save')
  expect(await second).toBe(true)
  expect([a.disk, b.disk]).toEqual(['', 'Zwei'])
})

it('ein abgebrochener Wechsel verwirft auch nach einem Ja keine Sicherung', async () => {
  const file = typedFile('a.md', 'Eins')
  const beforeAsk = vi.fn()
  editing.register('p1', file.guard)
  const closing = editing.confirmLeave('all', { beforeAsk, goes: () => false })
  await settle()
  editing.asking!.resolve('discard')
  expect(await closing).toBe(false)
  expect(beforeAsk).toHaveBeenCalledOnce()
  expect(file.discarded).toEqual([])
})

it('verwirft keinen neueren Stand aus einem weiteren Feld, das der Weg erst jetzt verlassen würde', async () => {
  const file = typedFile('a.md', 'Eins')
  editing.register('p1', file.guard)
  const closing = editing.confirmLeave(['p1'], undefined, [], () => editing.unsaved('all'))
  await settle()
  editing.asking!.resolve('discard')
  editing.register('p2', typedFile('b.md', 'Zwei').guard)
  expect(await closing).toBe(false)
  expect(file.discarded).toEqual([])
})

it('der Nachtrag einer verspäteten Sicherung ändert die Antwort fürs Fenster nicht', async () => {
  vi.useFakeTimers()
  const file = typedFile('a.md', 'Eins')
  let resolve = (_value: string) => {}
  editing.register('p1', { ...file.guard, draftRevision: () => new Promise((done) => (resolve = done)) })
  const drafts: { path: string; revision: string }[] = []
  const closing = editing.confirmLeave('all', { drafts })
  await settle()
  editing.asking!.resolve('discard')
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  expect(await closing).toBe(true)
  resolve('zu spät')
  await settle()
  expect(drafts).toEqual([])
  expect(file.discarded).toEqual([])
})

it('auch das Nachsichern im Rahmen bricht bei stummer Platte ab und zieht wartende Aufträge zurück', async () => {
  vi.useFakeTimers()
  useSettingsStore().set('autoSave', true)
  const file = typedFile('a.md', 'Eins')
  const withdraw = vi.fn()
  editing.register('p1', {
    ...file.guard,
    withdraw,
    canAutoSave: () => true,
    autoSave: () => new Promise(() => {})
  })
  const saving = editing.unsaved('all')[0]![1].save!()
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  expect(await saving).toBe(false)
  expect(withdraw).toHaveBeenCalledExactlyOnceWith('leave')
})

it('ein geparkter Entwurf ohne Tab ist nach dem Wiederöffnen keine Antwort auf die neue Eingabe', async () => {
  const held = ref(true)
  const file = typedFile('a.md', 'Eins')
  editing.park('p1', file.guard, () => held.value)
  const closing = editing.confirmLeave()
  await settle()
  editing.asking!.resolve('discard')
  held.value = false
  expect(editing.unsaved('all')).toEqual([])
  held.value = true
  const another = typedFile('a.md', 'Neue Eingabe')
  editing.register('p2', another.guard)
  expect(await closing).toBe(false)
  expect(another.discarded).toEqual([])
  expect(editing.takeParked('a.md')).toBeUndefined()
})

it('nach der Übergabe schreibt nur der jetzige Wächter der Datei', async () => {
  const file = typedFile('a.md', 'Eins')
  const former = vi.fn(file.guard.save)
  const current = vi.fn(file.guard.save)
  editing.park('p1', { ...file.guard, save: former }, () => true)
  const question = editing.askLeave('all', { window: true })
  await settle()
  expect(editing.takeParked('a.md')?.draft).toBe('Eins')
  editing.register('p1', { ...file.guard, save: current })
  editing.asking!.resolve('save')
  const answers = await question
  expect(file.disk).toBe('')
  expect(await answers?.[0]?.save?.()).toBe(true)
  expect(former).not.toHaveBeenCalled()
  expect(current).toHaveBeenCalledOnce()
  expect(file.disk).toBe('Eins')
})
