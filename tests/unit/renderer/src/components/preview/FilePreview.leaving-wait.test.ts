/** Worauf das Schließen wartet und worauf nicht (dateien/98): laufendes Cmd+S, stumme Platte, ununterbrochenes Tippen. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LEAVE_SAVE_MS } from '@src/renderer/src/explorer/leave-wait'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { openFiles, UNSAVED, type Exit } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
afterEach(() => vi.useRealTimers())

const path = 'c.txt'
const exits: Exit[] = ['Tab', 'Feld', 'Fenster', 'Workspace']

/** Der Nutzer drückt Cmd+S, das Schreiben dauert an, und er schließt. */
async function closingWhileSaving(exit: Exit, text = 'EINS') {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  await world.type('EINS')
  world.disk.hold(path)
  await world.pressSave()
  expect(world.disk.waiting(path)).toBe(1)
  await world.type(text)
  vi.useFakeTimers()
  const { done } = await world.leave(exit, path)
  return { ...world, done }
}

describe.each(exits)('Cmd+S schreibt noch, beim Verlassen über %s', (exit) => {
  it('wartet bei gleichem Text auf die Antwort und schließt ohne Rückfrage', async () => {
    const world = await closingWhileSaving(exit)
    expect(world.question()).toBeUndefined()
    world.disk.release(path)
    expect(await world.done).toBe(true)
    expect(world.question()).toBeUndefined()
    expect(world.disk.text(path)).toBe('EINS')
  })

  it('fragt, wenn das Sichern scheitert', async () => {
    const world = await closingWhileSaving(exit)
    world.disk.release(path, 'fail')
    await flushPromises()
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await world.done).toBe(false)
    expect(world.disk.text(path)).toBe('c')
    expect(world.shownText()).toBe('EINS')
  })

  it.each(['ok', 'fail'] as const)('fragt, wenn währenddessen anderer Text dazukam (%s)', async (outcome) => {
    const world = await closingWhileSaving(exit)
    await world.type('ZWEI')
    world.disk.release(path, outcome)
    await flushPromises()
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await world.done).toBe(false)
    expect(world.shownText()).toBe('ZWEI')
    expect(world.editing.hasUnsaved()).toBe(true)
  })

  it('schützt eine Rücknahme während des Wartens; scheitert das Sichern, ist nichts mehr offen', async () => {
    const world = await closingWhileSaving(exit)
    await world.type('c')
    world.disk.release(path)
    await flushPromises()
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await world.done).toBe(false)
    expect(world.shownText()).toBe('c')

    const failing = await closingWhileSaving(exit)
    await failing.type('c')
    failing.disk.release(path, 'fail')
    expect(await failing.done).toBe(true)
    expect(failing.disk.text(path)).toBe('c')
  })

  it('fragt sofort, wenn der Text dem Schreibauftrag schon nicht mehr gleicht', async () => {
    const world = await closingWhileSaving(exit, 'c')
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await world.done).toBe(false)
  })

  it('wartet höchstens so lange wie andere Stellen beim Schließen; danach geht „Verwerfen“', async () => {
    const world = await closingWhileSaving(exit)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS - 1)
    expect(world.question()).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('discard')
    expect(await world.done).toBe(true)
  })
})

describe.each(exits)('Schließen hängt nie, beim Verlassen über %s', (exit) => {
  it('antwortet die Platte dem stillen Sichern nicht, fragt es', async () => {
    const world = await openFiles({ [path]: 'c' }, { autoSave: true, workspace: true })
    await world.type('ALT')
    world.disk.hold(path)
    vi.useFakeTimers()
    const { done } = await world.leave(exit, path)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await done).toBe(false)
    expect(world.shownText()).toBe('ALT')
  })

  it('antwortet sie nach „Speichern“ nicht, fragt es wieder; die späte Antwort reicht dann', async () => {
    const world = await openFiles({ [path]: 'c' }, { workspace: true })
    await world.type('ALT')
    world.disk.hold(path)
    vi.useFakeTimers()
    const { done } = await world.leave(exit, path)
    await world.answer('save')
    expect(world.question()).toBeUndefined()
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(world.question()).toEqual(UNSAVED)
    world.disk.release(path)
    await world.answer('save')
    expect(await done).toBe(true)
    expect(world.disk.text(path)).toBe('ALT')
  })

  it('tippt der Nutzer bei jedem Schreiben weiter, endet es trotzdem und behält den letzten Text', async () => {
    const world = await openFiles({ [path]: 'c' }, { autoSave: true, workspace: true })
    await world.type('0')
    world.disk.hold(path)
    const { done } = await world.leave(exit, path)
    let isDone = false
    void done.then(() => (isDone = true))
    let typed = 0
    while (world.disk.waiting(path) > 0 && typed < 50) {
      await world.type(String(++typed))
      world.disk.release(path)
      await flushPromises()
    }
    expect(typed).toBeLessThan(50)
    if (!isDone) {
      expect(world.question()).toEqual(UNSAVED)
      await world.answer('cancel')
    }
    expect(await done).toBe(false)
    expect(world.shownText()).toBe(String(typed))
    expect(world.editing.hasUnsaved()).toBe(true)
  })
})

it('eine lange gelesene Rückfrage vor dem Überschreiben zählt nicht als stumme Platte', async () => {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  await world.type('ALT')
  world.disk.hold(path)
  vi.useFakeTimers()
  const { done } = await world.leave('Tab', path)
  await world.answer('save')
  world.disk.change(path, 'FREMD')
  world.disk.free(path)
  world.disk.release(path)
  await flushPromises()
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS * 5)
  expect(world.question()).toEqual(['overwrite', 'cancel'])
  await world.answer('overwrite')
  expect(await done).toBe(true)
  expect(world.question()).toBeUndefined()
  expect(world.disk.text(path)).toBe('ALT')
})

it('wer nach der Zustimmung zum Fenster weiterschreibt, widerruft sie', async () => {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  await world.type('ALT')
  const { done } = await world.leave('Fenster', path)
  await world.answer('save')
  expect(await done).toBe(true)
  world.api.app.answerLeave.mockClear()
  await world.type('NEU')
  expect(world.api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: false })
})

it('steht die Rückfrage im Fenster, fragt der Hauptprozess nicht zusätzlich', async () => {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  const clean = await world.leave('Fenster', path)
  expect(await clean.done).toBe(true)
  expect(world.api.app.checkingLeave).not.toHaveBeenCalled()
  await world.type('ALT')
  const { done } = await world.leave('Fenster', path)
  expect(world.api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 2 })
  await world.answer('cancel')
  expect(await done).toBe(false)
})

it('schließt eine Datei nicht ungefragt, die der Nutzer erst beim Sichern in den Tab holte', async () => {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  await world.type('ALT')
  world.disk.hold(path)
  const { done } = await world.leave('Tab', path)
  await world.answer('save')
  world.disk.change('d.txt', 'd')
  await useViewOpenStore().open({ kind: 'file', path: 'd.txt' })
  await flushPromises()
  await world.wrapper.findAll('textarea').at(-1)!.setValue('D')
  world.disk.release(path)
  expect(await done).toBe(false)
  expect(world.isOpen(path) && world.isOpen('d.txt')).toBe(true)
  expect(world.editing.hasUnsaved([world.tabs.paneOfFile('d.txt')!])).toBe(true)
  expect(world.disk.text('d.txt')).toBe('d')
})
