/** Beim Schließen steht die Datei durchgehend vorn, und der Nutzer schreibt weiter (dateien/98, Fall B). */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { openFiles, OVERWRITE, UNSAVED, type Exit } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)

const path = 'c.txt'
const exits: Exit[] = ['Tab', 'Feld', 'Fenster', 'Workspace']

/** `c.txt` steht vorn mit „ALT“, das nächste Schreiben wartet. */
async function changed(autoSave: boolean) {
  const world = await openFiles({ [path]: 'c' }, { autoSave, workspace: true })
  await world.type('ALT')
  world.disk.hold(path)
  return world
}
/** Die Datei ist zu, außer beim Fenster: Dort schließt erst der Hauptprozess. */
const isGone = (exit: Exit) => exit !== 'Fenster'

describe.each(exits)('Verlassen über %s', (exit) => {
  it('ohne „Automatisch speichern“ bleibt der Text von nach der Antwort im offenen Feld', async () => {
    const world = await changed(false)
    const { done } = await world.leave(exit, path)
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('save')
    await world.type('NEU')
    world.disk.release(path)
    expect(await done).toBe(false)
    expect(world.question()).toBeUndefined()
    expect(world.isOpen(path)).toBe(true)
    expect(world.shownText()).toBe('NEU')
    expect(world.editing.hasUnsaved()).toBe(true)
    expect(world.disk.text(path)).toBe('ALT')
  })

  it('Text von vor der Antwort steht nach „Speichern“ in der Datei', async () => {
    const world = await changed(false)
    const { done } = await world.leave(exit, path)
    await world.type('NEU')
    await world.answer('save')
    world.disk.release(path)
    expect(await done).toBe(true)
    expect(world.disk.text(path)).toBe('NEU')
    expect(world.isOpen(path)).toBe(!isGone(exit))
  })

  it('mit „Automatisch speichern“ geht der neuere Text mit in die Datei', async () => {
    const world = await changed(true)
    const { done } = await world.leave(exit, path)
    expect(world.question()).toBeUndefined()
    await world.type('NEU')
    world.disk.free(path)
    world.disk.release(path)
    expect(await done).toBe(true)
    expect(world.question()).toBeUndefined()
    expect(world.disk.text(path)).toBe('NEU')
    expect(world.isOpen(path)).toBe(!isGone(exit))
  })
})

describe('eine fremde Änderung, während gesichert wird', () => {
  it.each(['Tab', 'Feld', 'Fenster'] as const)('fragt vor dem Überschreiben (%s)', async (exit) => {
    const world = await changed(false)
    const { done } = await world.leave(exit, path)
    await world.answer('save')
    world.disk.change(path, 'FREMD')
    world.disk.release(path)
    await flushPromises()
    expect(world.question()).toEqual(OVERWRITE)
    await world.answer('cancel')
    expect(await done).toBe(false)
    expect(world.disk.text(path)).toBe('FREMD')
    expect(world.shownText()).toBe('ALT')
    expect(world.isOpen(path)).toBe(true)
  })
})
