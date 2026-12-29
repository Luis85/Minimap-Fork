/** Beim Schließen steht die Datei hinten und kommt noch einmal nach vorn (dateien/98, Fall A). */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { openFiles, OVERWRITE, UNSAVED, type Exit } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)

const files = { 'b.txt': 'b', 'c.txt': 'c', 'a.txt': 'a' }

/** `b.txt` und `c.txt` sind geändert und stehen hinten; `b.txt` schreibt langsam. */
async function twoChanged(autoSave: boolean) {
  const world = await openFiles(files, { autoSave })
  await world.front('b.txt')
  await world.type('B')
  await world.front('c.txt')
  await world.type('ALT')
  await world.front('a.txt')
  world.disk.hold('b.txt')
  return world
}

describe('mehrere Dateien, „Speichern“ gewählt, die erste schreibt noch', () => {
  const exits: Exit[] = ['Andere Tabs', 'Fenster']

  it.each(exits)('gesicherter neuerer Text bleibt in der Datei, ohne Meldung von außen (%s)', async (exit) => {
    const world = await twoChanged(false)
    const { done } = await world.leave(exit, 'c.txt', 'a.txt')
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('save')
    await world.front('c.txt')
    await world.type('NEU')
    await world.pressSave()
    expect(world.disk.text('c.txt')).toBe('NEU')
    world.disk.release('b.txt')
    await flushPromises()
    expect(world.question()).toBeUndefined()
    expect(world.disk.text('c.txt')).toBe('NEU')
    // Er schrieb nach der Antwort weiter: Alles bleibt offen (Entscheidung 139).
    expect(await done).toBe(false)
    expect(world.isOpen('c.txt')).toBe(true)
    expect(world.shownText()).toBe('NEU')
    expect(world.disk.written.filter(({ path }) => path === 'c.txt').map(({ text }) => text)).toEqual(['NEU'])
  })

  it.each(exits)('ungesicherter neuerer Text bleibt im offenen Feld, ohne weitere Frage (%s)', async (exit) => {
    const world = await twoChanged(false)
    const { done } = await world.leave(exit, 'c.txt', 'a.txt')
    await world.answer('save')
    await world.front('c.txt')
    await world.type('NEU')
    world.disk.release('b.txt')
    expect(await done).toBe(false)
    expect(world.question()).toBeUndefined()
    expect(world.isOpen('c.txt')).toBe(true)
    expect(world.shownText()).toBe('NEU')
    expect(world.editing.hasUnsaved()).toBe(true)
    expect(world.disk.text('c.txt')).toBe('c')
    expect(world.disk.text('b.txt')).toBe('B')
  })

  it.each(exits)('Text von vor der Antwort steht danach in der Datei (%s)', async (exit) => {
    const world = await twoChanged(false)
    const { done } = await world.leave(exit, 'c.txt', 'a.txt')
    await world.front('c.txt')
    await world.type('NEU')
    await world.answer('save')
    world.disk.release('b.txt')
    expect(await done).toBe(true)
    expect(world.disk.text('b.txt')).toBe('B')
    expect(world.disk.text('c.txt')).toBe('NEU')
  })

  it('fragt vor dem Überschreiben einer fremden Änderung; „Abbrechen“ lässt Datei und Tab', async () => {
    const world = await twoChanged(false)
    const { done } = await world.leave('Andere Tabs', 'c.txt', 'a.txt')
    await world.answer('save')
    await world.front('c.txt')
    world.disk.change('c.txt', 'FREMD')
    world.disk.release('b.txt')
    await flushPromises()
    expect(world.question()).toEqual(OVERWRITE)
    await world.answer('cancel')
    expect(await done).toBe(false)
    expect(world.disk.text('c.txt')).toBe('FREMD')
    expect(world.isOpen('c.txt')).toBe(true)
    expect(world.shownText()).toBe('ALT')
  })
})

describe('eine Datei hinten, ihr Tab schließt nach „Speichern“, sie schreibt noch', () => {
  /** Der Nutzer holt `c.txt` dabei nach vorn und schreibt „NEU“. */
  async function continued() {
    const world = await openFiles({ 'c.txt': 'c', 'a.txt': 'a' })
    await world.front('c.txt')
    await world.type('ALT')
    await world.front('a.txt')
    world.disk.hold('c.txt')
    const { done } = await world.leave('Tab', 'c.txt')
    await world.answer('save')
    await world.front('c.txt')
    await world.type('NEU')
    return { ...world, done }
  }

  it('ungesicherter neuerer Text bleibt im offenen Tab', async () => {
    const world = await continued()
    world.disk.release('c.txt')
    expect(await world.done).toBe(false)
    expect(world.question()).toBeUndefined()
    expect(world.shownText()).toBe('NEU')
    expect(world.editing.hasUnsaved()).toBe(true)
    expect(world.disk.text('c.txt')).toBe('ALT')
  })

  it('mit Cmd+S steht er in der Datei, ohne Meldung von außen', async () => {
    const world = await continued()
    await world.pressSave()
    world.disk.free('c.txt')
    world.disk.release('c.txt')
    expect(await world.done).toBe(false)
    await flushPromises()
    expect(world.question()).toBeUndefined()
    expect(world.wrapper.text()).not.toContain('außerhalb')
    expect(world.isOpen('c.txt')).toBe(true)
    expect(world.disk.text('c.txt')).toBe('NEU')
  })
})

describe('„Automatisch speichern“ sichert beim Schließen still', () => {
  /** `c.txt` steht mit „ALT“ hinten, ihr Schreiben beim Schließen dauert an. */
  async function closingSlowly(exit: Exit) {
    const world = await openFiles({ 'c.txt': 'c', 'a.txt': 'a' }, { autoSave: true })
    await world.front('c.txt')
    await world.type('ALT')
    await world.front('a.txt')
    world.disk.hold('c.txt')
    const { done } = await world.leave(exit, 'c.txt', 'a.txt')
    expect(world.question()).toBeUndefined()
    expect(world.disk.waiting('c.txt')).toBe(1)
    return { ...world, done }
  }
  const exits: Exit[] = ['Tab', 'Andere Tabs', 'Fenster']

  it.each(exits)('der neuere Text einer wieder vorn stehenden Datei geht mit (%s)', async (exit) => {
    const world = await closingSlowly(exit)
    await world.front('c.txt')
    await world.type('NEU')
    world.disk.free('c.txt')
    world.disk.release('c.txt')
    expect(await world.done).toBe(true)
    expect(world.question()).toBeUndefined()
    expect(world.disk.text('c.txt')).toBe('NEU')
  })

  it.each(['Andere Tabs', 'Fenster'] as const)(
    'ebenso, wenn eine andere Datei davor langsam schreibt (%s)',
    async (exit) => {
      const world = await twoChanged(true)
      const { done } = await world.leave(exit, 'c.txt', 'a.txt')
      await world.front('c.txt')
      await world.type('NEU')
      world.disk.free('b.txt')
      world.disk.release('b.txt')
      expect(await done).toBe(true)
      expect(world.question()).toBeUndefined()
      expect(world.disk.text('b.txt')).toBe('B')
      expect(world.disk.text('c.txt')).toBe('NEU')
    }
  )

  it.each(['gesichert', 'ungesichert'])(
    'scheitert das stille Sichern, gilt nach „Speichern“ der neuere Text (%s)',
    async (state) => {
      const world = await twoChanged(true)
      const { done } = await world.leave('Andere Tabs', 'c.txt', 'a.txt')
      await world.front('c.txt')
      await world.type('NEU')
      if (state === 'gesichert') await world.pressSave()
      world.disk.release('b.txt', 'fail')
      await flushPromises()
      expect(world.question()).toEqual(UNSAVED)
      world.disk.free('b.txt')
      await world.answer('save')
      expect(await done).toBe(true)
      expect(world.question()).toBeUndefined()
      expect(world.disk.text('b.txt')).toBe('B')
      expect(world.disk.text('c.txt')).toBe('NEU')
    }
  )

  it.each(['cancel', 'discard'])(
    '„%s“ in der Rückfrage lässt den schon gesicherten neueren Text in der Datei',
    async (choice) => {
      const world = await twoChanged(true)
      const { done } = await world.leave('Andere Tabs', 'c.txt', 'a.txt')
      await world.front('c.txt')
      await world.type('NEU')
      await world.pressSave()
      world.disk.release('b.txt', 'fail')
      await flushPromises()
      expect(world.question()).toEqual(UNSAVED)
      await world.answer(choice)
      expect(await done).toBe(choice === 'discard')
      expect(world.disk.text('c.txt')).toBe('NEU')
      expect(world.disk.text('b.txt')).toBe('b')
      expect(world.isOpen('b.txt')).toBe(choice === 'cancel')
    }
  )
})
