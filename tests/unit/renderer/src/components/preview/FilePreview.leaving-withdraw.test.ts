/**
 * Die Platte bleibt stumm, und der Nutzer entscheidet sich um (dateien/98): Nach „Verwerfen“ und „Abbrechen“ schreibt und
 * fragt kein wartender Auftrag mehr, und verworfen wird erst, wenn der Weg wirklich geht.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LEAVE_SAVE_MS } from '@src/renderer/src/explorer/leave-wait'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { sourceEditor } from './file-preview.testutil'
import { openFiles, UNSAVED, type Exit } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
afterEach(() => vi.useRealTimers())

const path = 'c.txt'
const exits: Exit[] = ['Tab', 'Feld', 'Fenster', 'Workspace']
type World = Awaited<ReturnType<typeof openFiles>>

/** Lässt die Frist ablaufen, bis die Rückfrage (wieder) steht. */
async function late(world: World) {
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  expect(world.question()).toEqual(UNSAVED)
}

/** „EINS“ schreibt noch mit Cmd+S; danach „ALT“, Schließen, „Speichern“: Dieser Auftrag wartet dahinter. */
async function queuedBehindSave(exit: Exit) {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  await world.type('EINS')
  world.disk.hold(path)
  await world.pressSave()
  await world.type('ALT')
  vi.useFakeTimers()
  const { done } = await world.leave(exit, path)
  await world.answer('save')
  await late(world)
  return { ...world, done }
}

/** Beendet jedes Schreiben, auch das danach folgende. */
async function settle(world: World, first: 'ok' | 'fail') {
  world.disk.free(path)
  world.disk.release(path, first)
  await flushPromises()
}

describe.each(exits)('die Platte bleibt nach „Speichern“ stumm, beim Verlassen über %s', (exit) => {
  it('nach „Verwerfen“ schreibt der wartende Auftrag nicht mehr', async () => {
    const world = await queuedBehindSave(exit)
    await world.answer('discard')
    expect(await world.done).toBe(true)
    await settle(world, 'fail')
    expect(world.disk.text(path)).toBe('c')
    expect(world.disk.written).toEqual([])
    expect(world.question()).toBeUndefined()
  })

  it('nach „Abbrechen“ auch nicht, und neuer Text bleibt ungespeichert', async () => {
    const world = await queuedBehindSave(exit)
    await world.answer('cancel')
    expect(await world.done).toBe(false)
    await world.type('NEU')
    await settle(world, 'ok')
    expect(world.disk.written.map(({ text }) => text)).toEqual(['EINS'])
    expect(world.shownText()).toBe('NEU')
    expect(world.editing.hasUnsaved()).toBe(true)
    // Ein neuer Auftrag gilt wieder.
    await world.pressSave()
    expect(world.disk.text(path)).toBe('NEU')
  })

  it('noch einmal „Speichern“ stellt keinen zweiten Auftrag an', async () => {
    const world = await openFiles({ [path]: 'c' }, { workspace: true })
    await world.type('ALT')
    world.disk.hold(path)
    vi.useFakeTimers()
    const { done } = await world.leave(exit, path)
    await world.answer('save')
    await late(world)
    await world.answer('save')
    world.disk.release(path, 'fail')
    expect(await done).toBe(false)
    await flushPromises()
    expect(world.disk.waiting(path)).toBe(0)
    expect(world.editing.hasUnsaved()).toBe(true)
  })

  it.each(['discard', 'cancel'])(
    'meldet die Platte danach eine fremde Änderung, fragt es nach „%s“ nicht',
    async (id) => {
      const world = await openFiles({ [path]: 'c' }, { workspace: true })
      await world.type('ALT')
      world.disk.hold(path)
      vi.useFakeTimers()
      const { done } = await world.leave(exit, path)
      await world.answer('save')
      await late(world)
      world.disk.change(path, 'FREMD')
      // Die Antwort kommt, solange die Rückfrage noch steht: Die Frage zum Überschreiben stünde schon dahinter.
      await settle(world, 'ok')
      await world.answer(id)
      expect(await done).toBe(id === 'discard')
      expect(world.question()).toBeUndefined()
      expect(world.disk.text(path)).toBe('FREMD')
    }
  )
})

it('eine wieder geöffnete Datei bekommt den verworfenen Text nicht mehr', async () => {
  const world = await queuedBehindSave('Tab')
  await world.answer('discard')
  expect(await world.done).toBe(true)
  await world.tabs.openInNewTab({ content: { kind: 'file', path } })
  await flushPromises()
  await world.type('NEU')
  await world.pressSave()
  world.disk.release(path, 'fail')
  await settle(world, 'ok')
  expect(world.question()).toBeUndefined()
  expect(world.disk.text(path)).toBe('NEU')
  expect(world.disk.written.map(({ text }) => text)).toEqual(['NEU'])
})

it('nimmt auch den Auftrag des Feldes zurück, aus dem der Tab nach vorn kam', async () => {
  const world = await openFiles({ [path]: 'c', 'a.txt': 'a' })
  await world.front(path)
  await world.type('EINS')
  world.disk.hold(path)
  await world.pressSave()
  await world.type('ALT')
  await world.front('a.txt')
  vi.useFakeTimers()
  const { done } = await world.leave('Tab', path)
  await world.answer('save')
  await world.front(path)
  await late(world)
  await world.answer('discard')
  expect(await done).toBe(true)
  await settle(world, 'fail')
  expect(world.disk.text(path)).toBe('c')
})

it('mit „Automatisch speichern“ sichert es nach „Abbrechen“ den offenen Text weiter von selbst', async () => {
  const world = await openFiles({ [path]: 'c' }, { autoSave: true })
  await world.type('EINS')
  world.disk.hold(path)
  await world.pressSave()
  await world.type('ALT')
  vi.useFakeTimers()
  const { done } = await world.leave('Tab', path)
  await late(world)
  await world.answer('save')
  await late(world)
  await world.answer('cancel')
  expect(await done).toBe(false)
  await settle(world, 'ok')
  await vi.advanceTimersByTimeAsync(1000)
  expect(world.disk.text(path)).toBe('ALT')
})

it('wird „Automatisch speichern“ beim Warten ausgeschaltet, schreibt das stille Sichern keinen neuen Text', async () => {
  const world = await openFiles({ [path]: 'c' }, { autoSave: true })
  await world.type('EINS')
  world.disk.hold(path)
  await world.pressSave()
  await world.type('ALT')
  vi.useFakeTimers()
  const { done } = await world.leave('Tab', path)
  await late(world)
  useSettingsStore().set('autoSave', false)
  await world.answer('cancel')
  expect(await done).toBe(false)
  await world.type('NEU')
  await settle(world, 'ok')
  expect(world.disk.written.map(({ text }) => text)).toEqual(['EINS'])
})

describe('„Verwerfen“, und der Weg geht doch nicht', () => {
  /** `c.md` mit „ALT“ im Quelltext, Cmd+S schreibt noch, der Tab schließt, und `d.txt` kommt mit „D“ dazu. */
  async function closingMarkdown() {
    const world = await openFiles({ 'c.md': 'c' }, { workspace: true })
    let backup: string | undefined
    world.api.preview.writeMarkdownDraft.mockImplementation(async ({ draft }) => {
      backup = draft?.text
      return { revision: draft ? 'r' : null }
    })
    await world.wrapper.get('[data-mode=source]').trigger('click')
    await vi.dynamicImportSettled()
    const editor = await sourceEditor(world.wrapper)
    const type = async (insert: string) => {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert } })
      await flushPromises()
    }
    await type('ALT')
    expect(backup).toBe('ALT')
    world.disk.hold('c.md')
    await world.pressSave()
    vi.useFakeTimers()
    const { done } = await world.leave('Tab', 'c.md')
    return { ...world, done, type, backup: () => backup }
  }

  it('behält die lokale Sicherung, wenn inzwischen eine andere Datei dazukam', async () => {
    const world = await closingMarkdown()
    world.disk.change('d.txt', 'd')
    await useViewOpenStore().open({ kind: 'file', path: 'd.txt' })
    await flushPromises()
    await world.wrapper.get('textarea').setValue('D')
    await late(world)
    await world.answer('discard')
    expect(await world.done).toBe(false)
    expect(world.isOpen('c.md') && world.isOpen('d.txt')).toBe(true)
    expect(world.backup()).toBe('ALT')
    world.disk.release('c.md', 'fail')
    await world.type('WEITER')
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(world.backup()).toBe('WEITER')
  })

  it('behält sie, wenn der Weg nach „Verwerfen“ nicht mehr gilt', async () => {
    const world = await closingMarkdown()
    world.disk.release('c.md', 'fail')
    await flushPromises()
    await world.answer('cancel')
    let isValid = true
    const closing = world.view.navigate(
      { type: 'close-pane', pane: world.tabs.paneOfFile('c.md')! },
      { valid: () => isValid }
    )
    await flushPromises()
    isValid = false
    await world.answer('discard')
    expect(await closing).toBe(false)
    expect(world.backup()).toBe('ALT')
  })

  it('sichert neuen Text wieder, wenn nach dem Verwerfen doch nichts schloss', async () => {
    const world = await closingMarkdown()
    world.disk.release('c.md', 'fail')
    await flushPromises()
    await world.answer('cancel')
    // Wie beim Abschalten einer Erweiterung, die ein anderes Fenster behält: bestätigt, aber nichts geht.
    const asked = world.editing.confirmLeave([world.tabs.paneOfFile('c.md')!])
    await flushPromises()
    await world.answer('discard')
    expect(await asked).toBe(true)
    expect(world.backup()).toBeUndefined()
    await world.type('WEITER')
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(world.backup()).toBe('WEITER')
  })

  it('räumt sie weg, wenn der Tab wirklich schließt', async () => {
    const world = await closingMarkdown()
    await late(world)
    await world.answer('discard')
    expect(await world.done).toBe(true)
    expect(world.backup()).toBeUndefined()
  })
})

it('„Verwerfen“ fürs Fenster gilt nicht für Text, der in einer anderen Datei beim Merken der Sicherung entstand', async () => {
  const world = await openFiles({ 'a.txt': 'a', [path]: 'c' })
  await world.type('ALT')
  let remembered = (_revision: undefined) => {}
  const pane = world.tabs.paneOfFile(path)!
  const parked = { path: 'b.md', name: 'b.md', isDirty: () => true, canAutoSave: () => true }
  world.editing.register(`${pane}-b` as typeof pane, {
    ...parked,
    save: async () => false,
    autoSave: async () => false,
    snapshot: () => undefined,
    draftRevision: () => new Promise((resolve) => (remembered = resolve))
  })
  const { done } = await world.leave('Fenster', path)
  await world.answer('discard')
  await world.front('a.txt')
  await world.type('NEU')
  remembered(undefined)
  expect(await done).toBe(false)
  expect(world.shownText()).toBe('NEU')
})

describe('ein zweiter Weg hat die Datei noch auf seiner Liste', () => {
  const files = { 'a.txt': 'a', 'b.txt': 'b', [path]: 'c' }

  /** `b.txt` mit „B“ und `c.txt` mit „ALT“ liegen hinten, `a.txt` steht vorn; `b.txt` schreibt langsam. */
  async function twoDirty() {
    const world = await openFiles(files)
    await world.front('b.txt')
    await world.type('B')
    world.disk.hold('b.txt')
    await world.front(path)
    await world.type('ALT')
    await world.front('a.txt')
    return world
  }

  it.each([false, true])(
    'das Fenster sichert „c“ nach „Verwerfen“ ihres Tabs nicht (von außen geändert: %s)',
    async (isForeign) => {
      const world = await twoDirty()
      const window = await world.leave('Fenster', path)
      await world.answer('save')
      const tab = await world.leave('Tab', path)
      await world.answer('discard')
      expect(await tab.done).toBe(true)
      if (isForeign) world.disk.change(path, 'FREMD')
      world.disk.release('b.txt')
      await flushPromises()
      expect(world.question()).toBeUndefined()
      expect(await window.done).toBe(true)
      expect(world.disk.text(path)).toBe(isForeign ? 'FREMD' : 'c')
      expect(world.disk.text('b.txt')).toBe('B')
    }
  )

  it('auch nicht, wenn ihr Tab ohne Rückfrage ging', async () => {
    const world = await twoDirty()
    const { done } = await world.leave('Fenster', path)
    await world.answer('save')
    await world.view.navigate({ type: 'close-pane', pane: world.tabs.paneOfFile(path)! }, { ask: false })
    world.disk.release('b.txt')
    expect(await done).toBe(true)
    expect(world.disk.text(path)).toBe('c')
  })

  it('„Andere Tabs schließen“ sichert sie nach „Verwerfen“ fürs Fenster nicht, solange sie noch offen ist', async () => {
    const world = await twoDirty()
    const others = await world.leave('Andere Tabs', path, 'a.txt')
    await world.answer('save')
    await world.front('b.txt')
    await world.type('B2')
    const window = await world.leave('Fenster', path)
    await world.answer('discard')
    expect(await window.done).toBe(true)
    world.disk.release('b.txt')
    expect(await others.done).toBe(false)
    expect(world.disk.text(path)).toBe('c')
    expect(world.isOpen(path)).toBe(true)
  })

  it('„Andere Tabs schließen“ sichert sie danach auch nicht still', async () => {
    const world = await twoDirty()
    vi.useFakeTimers()
    // Erst jetzt an: Sonst hätte die Automatik „c“ schon selbst gesichert.
    await world.front('b.txt')
    await world.pressSave()
    await world.front('a.txt')
    useSettingsStore().set('autoSave', true)
    const window = await world.leave('Fenster', path)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS / 2)
    const others = await world.leave('Andere Tabs', path, 'a.txt')
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS / 2)
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('discard')
    expect(await window.done).toBe(true)
    world.disk.release('b.txt')
    await flushPromises()
    expect(world.disk.text(path)).toBe('c')
    // Der zweite Weg fragt selbst nach ihr.
    await world.answer('cancel')
    expect(await others.done).toBe(false)
  })

  it('der Wechsel des Workspace sichert sie danach nicht still, sondern fragt selbst nach ihr', async () => {
    const world = await openFiles({ [path]: 'c', 'b.txt': 'b' }, { workspace: true })
    const [first, second] = world.wrapper.findAll('textarea')
    await first!.setValue('ALT')
    await second!.setValue('B')
    world.disk.hold('b.txt')
    await world.pressSave()
    expect(world.disk.waiting('b.txt')).toBe(1)
    vi.useFakeTimers()
    const window = await world.leave('Fenster', path)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS / 2)
    const change = await world.leave('Workspace', path)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS / 2)
    await world.answer('discard')
    expect(await window.done).toBe(true)
    // Erst jetzt an: Sonst hätte das Feld sie schon selbst gesichert.
    useSettingsStore().set('autoSave', true)
    world.disk.release('b.txt')
    await flushPromises()
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('cancel')
    expect(await change.done).toBe(false)
    expect(world.disk.text(path)).toBe('c')
  })
})
