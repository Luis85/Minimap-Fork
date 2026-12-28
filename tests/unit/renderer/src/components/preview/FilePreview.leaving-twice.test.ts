/**
 * Zwei Wege schließen dieselbe Datei zugleich (dateien/98): Hat die Antwort an den ersten die Frage erledigt, kommt die
 * des zweiten nicht mehr, und er geht weiter, statt als „Abbrechen“ zu enden.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LEAVE_SAVE_MS } from '@src/renderer/src/explorer/leave-wait'
import { openFiles, UNSAVED } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
afterEach(() => vi.useRealTimers())

const path = 'c.txt'

/** Tab und Fenster fragen beide nach „ALT“ in `c.txt`; die Frage des Tabs steht vorn. */
async function askedTwice(files: Record<string, string> = { 'a.txt': 'a', [path]: 'c' }) {
  const world = await openFiles(files)
  await world.type('ALT')
  const tab = await world.leave('Tab', path)
  const window = await world.leave('Fenster', path)
  expect(world.editing.asking?.message).toBe('„c.txt“ hat ungespeicherte Änderungen.')
  return { ...world, tab, window }
}

describe('die überholte Rückfrage des zweiten Weges', () => {
  it.each([
    ['discard', 'c'],
    ['save', 'ALT']
  ])('kommt nach „%s“ für den Tab nicht mehr, und das Fenster darf gehen', async (id, text) => {
    const world = await askedTwice()
    await world.answer(id)
    expect(world.question()).toBeUndefined()
    expect(await world.tab.done).toBe(true)
    expect(await world.window.done).toBe(true)
    expect(world.disk.text(path)).toBe(text)
  })

  it('kommt auch nicht, während der Tab noch langsam sichert', async () => {
    const world = await askedTwice()
    vi.useFakeTimers()
    world.disk.hold(path)
    await world.answer('save')
    expect(world.question()).toBeUndefined()
    world.disk.release(path)
    expect(await world.tab.done).toBe(true)
    expect(await world.window.done).toBe(true)
  })

  it('nennt danach nur noch, was offen ist', async () => {
    const world = await openFiles({ 'a.txt': 'a', 'b.txt': 'b', [path]: 'c' })
    await world.type('ALT')
    await world.front('b.txt')
    await world.type('B')
    const tab = await world.leave('Tab', path)
    const window = await world.leave('Fenster', path)
    await world.answer('discard')
    expect(await tab.done).toBe(true)
    await flushPromises()
    expect(world.editing.asking?.message).toBe('„b.txt“ hat ungespeicherte Änderungen.')
    await world.answer('save')
    expect(await window.done).toBe(true)
    expect(world.disk.text('b.txt')).toBe('B')
    expect(world.disk.text(path)).toBe('c')
  })
})

describe('die Rückfrage des zweiten Weges bleibt nötig', () => {
  it('nach „Abbrechen“ für den Tab', async () => {
    const world = await askedTwice()
    await world.answer('cancel')
    expect(await world.tab.done).toBe(false)
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await world.window.done).toBe(false)
  })

  it.each(['scheitert', 'überholt neuer Text'])('das Sichern des Tabs %s', async (how) => {
    const world = await askedTwice()
    vi.useFakeTimers()
    world.disk.hold(path)
    await world.answer('save')
    if (how === 'scheitert') world.disk.release(path, 'fail')
    else {
      await world.type('NEU')
      world.disk.release(path)
    }
    expect(await world.tab.done).toBe(false)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await world.window.done).toBe(false)
    expect(world.shownText()).toBe(how === 'scheitert' ? 'ALT' : 'NEU')
    expect(world.editing.hasUnsaved()).toBe(true)
  })

  it('beim Wechsel des Workspace geht es nach „Speichern“ fürs Fenster weiter', async () => {
    const world = await openFiles({ [path]: 'c' }, { workspace: true })
    await world.type('ALT')
    const window = await world.leave('Fenster', path)
    const change = await world.leave('Workspace', path)
    await world.answer('save')
    expect(world.question()).toBeUndefined()
    expect(await window.done).toBe(true)
    expect(await change.done).toBe(true)
    expect(world.disk.text(path)).toBe('ALT')
  })
})
