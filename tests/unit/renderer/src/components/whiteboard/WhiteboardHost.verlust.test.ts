import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { deferred } from '@tests/support/deferred'
import type { WhiteboardSave } from '@src/shared/whiteboard/saved'
import { board, entry, page, withFiles } from './WhiteboardHost.testutil'

enableAutoUnmount(afterEach)
afterEach(() => document.body.replaceChildren())

/** Speichern, das erst antwortet, wenn der Test es sagt. */
function slowSaves() {
  const requests: WhiteboardSave[] = []
  const waiting: ((answer: unknown) => void)[] = []
  const save = (request: WhiteboardSave) => {
    requests.push(request)
    return new Promise((resolve) => waiting.push(resolve))
  }
  const finish = async (answer: unknown) => {
    waiting.shift()!(answer)
    await flushPromises()
  }
  return { requests, save, finish }
}
const sessions = () => ({ a: { file: entry('Sessions', { page: page('grid') }), board: board('s1', 's2') } })
const GRID = '{"kind":"grid"}'
const save = { ctrlKey: true }

describe('Whiteboard: Änderungen gewinnen gegen eine Datei, die kurz fehlte', () => {
  it('die Datei fehlt, ein Strich geht, die Datei ist wieder da: Speichern schreibt den eigenen Stand', async () => {
    const { store, view, settle, disk, strokes, saves, answers, press, word } = await withFiles(sessions())
    const file = disk.get('a')!
    disk.clear()
    await view.navigate({ type: 'page', kind: 'archive' })
    await settle()
    await view.navigate({ type: 'grid' })
    await settle()
    expect(word()).toBe('Nicht gespeichert')
    const shown = store.boardOf(GRID)!
    store.draw(GRID, { ...shown, strokes: shown.strokes.slice(1) })
    disk.set('a', file)
    answers.push(entry('Sessions', { version: 'v2' }))
    await press('s', save)
    await settle()
    expect(saves[0]!.board.strokes.map(({ id }) => id)).toEqual(['s2'])
    expect(saves[0]!.target).toMatchObject({ kind: 'file', version: 'v1' })
    await flushPromises()
    expect([strokes().length, word()]).toEqual([1, 'Gespeichert'])
  })

  it('außen umbenannt: Die Zeichnung bleibt an ihrer Datei und schreibt unter dem neuen Namen', async () => {
    const { settle, disk, drag, saves, answers, press, name } = await withFiles(sessions())
    disk.set('a', { file: entry('Neu', { page: page('grid') }), board: board('s1', 's2') })
    await drag([0, 0], [50, 50])
    answers.push(entry('Neu', { version: 'v2' }))
    await press('s', save)
    await settle()
    expect(saves[0]!.target).toMatchObject({ kind: 'file', path: 'Whiteboards/Neu.canvas', version: 'v1' })
    expect([saves[0]!.board.strokes.length, name()]).toEqual([3, 'Neu'])
  })

  it('ihre Datei lässt sich nicht lesen: Sie gilt nicht als gelöscht, der Grund steht da, nichts entsteht daneben', async () => {
    const { settle, disk, unreadable, drag, saves, press, wrapper, view } = await withFiles(sessions())
    const { file } = disk.get('a')!
    disk.clear()
    unreadable.push({ path: file.path, name: file.name, reason: 'failed' })
    await drag([0, 0], [50, 50])
    await press('s', save)
    await settle()
    expect(saves).toEqual([])
    expect(wrapper.get('.tools [role="alert"]').text()).toBe('Das ging nicht.')
    // Der Grund gehört zu dieser Seite.
    unreadable.length = 0
    await view.navigate({ type: 'page', kind: 'archive' })
    await settle()
    expect(wrapper.find('.tools [role="alert"]').exists()).toBe(false)
  })
})

describe('Whiteboard: laufendes Speichern', () => {
  it('das Fenster wartet darauf, auch wenn das Whiteboard schon aus ist', async () => {
    const slow = slowSaves()
    const { store, drag, press, leaveWindow } = await withFiles({}, { save: slow.save })
    await drag([0, 0], [50, 50])
    await press('s', save)
    await flushPromises()
    await press('Escape')
    await flushPromises()
    expect(store.shown).toBe(false)
    const answers = leaveWindow()
    await flushPromises()
    expect(answers()).toEqual([])
    await slow.finish(entry('Sessions'))
    expect(answers()).toEqual([true])
  })

  it('scheitert es dabei, fragt das Fenster mit dem Grund; „Speichern“ versucht es noch einmal', async () => {
    const slow = slowSaves()
    const { store, drag, press, leaveWindow, editing, answer } = await withFiles({}, { save: slow.save })
    await drag([0, 0], [50, 50])
    await press('s', save)
    await flushPromises()
    store.close()
    await flushPromises()
    const answers = leaveWindow()
    await flushPromises()
    await slow.finish({ reason: 'no-space' })
    expect(editing.asking?.detail).toBe('Es ist kein Speicherplatz mehr frei.')
    await answer('save')
    expect(slow.requests).toHaveLength(2)
    await slow.finish(entry('Sessions'))
    expect(answers()).toEqual([true])
  })

  it('was während des Speicherns auf der leeren Fläche dazukommt, fragt vor dem Schließen', async () => {
    const slow = slowSaves()
    const { store, drag, press, editing, answer, wrapper } = await withFiles({}, { save: slow.save })
    store.openBlank()
    await flushPromises()
    await drag([0, 0], [50, 50])
    await press('s', save)
    await wrapper.get('dialog form').trigger('submit')
    await wrapper.get('dialog form').trigger('submit')
    expect(slow.requests).toHaveLength(1)
    store.draw('blank', { ...store.boardOf('blank')!, notes: [{ id: 'n', x: 0, y: 0, text: 'Neu' }] })
    await slow.finish(entry('Skizze'))
    expect(wrapper.find('dialog').exists()).toBe(false)
    await press('Escape')
    await flushPromises()
    expect(editing.asking).toBeDefined()
    await answer('save')
    expect(slow.requests[1]!.board.notes).toHaveLength(1)
    await slow.finish(entry('Skizze', { version: 'v2' }))
    expect(store.shown).toBe(false)
  })

  it('zweites Speichern derselben Seite folgt auf das erste; eine andere Seite speichert daneben', async () => {
    const slow = slowSaves()
    const { drag, press, view, settle, word } = await withFiles({}, { save: slow.save })
    await drag([0, 0], [50, 50])
    await press('s', save)
    await settle()
    await drag([0, 0], [70, 70])
    await press('s', save)
    await settle()
    expect(slow.requests).toHaveLength(1)
    await view.navigate({ type: 'page', kind: 'archive' })
    await settle()
    await drag([0, 0], [50, 50])
    await press('s', save)
    await settle()
    expect(slow.requests.map(({ target }) => 'page' in target && target.page?.title)).toEqual(['Sessions', 'Archiv'])
    await slow.finish(entry('Sessions'))
    await settle()
    expect(slow.requests[2]!.board.strokes).toHaveLength(2)
    expect(word()).toBe('Nicht gespeichert')
  })

  it('ein Fehler einer Seite steht nicht auf einer anderen, aber noch da, wenn man zurückkommt', async () => {
    const slow = slowSaves()
    const { drag, press, view, settle, wrapper } = await withFiles({}, { save: slow.save })
    const problem = () => wrapper.find('.tools [role="alert"]').exists()
    await drag([0, 0], [50, 50])
    await press('s', save)
    await settle()
    await view.navigate({ type: 'page', kind: 'archive' })
    await settle()
    await slow.finish({ reason: 'no-space' })
    expect(problem()).toBe(false)
    await view.navigate({ type: 'grid' })
    await settle()
    expect(problem()).toBe(true)
  })

  it.each(['Rückgängig', 'Verwerfen', 'Verwerfen während der Fensterfrage'])(
    'nach Schließen des Namensdialogs und „%s“ wartet das Fenster weiter auf die Datei',
    async (choice) => {
      const slow = slowSaves()
      const host = await withFiles({}, { save: slow.save })
      host.store.openBlank()
      await host.settle()
      await host.drag([0, 0], [75, 75])
      await host.press('s', save)
      await host.wrapper.get('dialog form').trigger('submit')
      expect(slow.requests).toHaveLength(1)
      const early = choice === 'Verwerfen während der Fensterfrage' ? host.leaveWindow() : undefined
      await host.settle()
      await host.wrapper.get('dialog button.close').trigger('click')
      await host.settle()
      if (choice === 'Rückgängig') {
        await host.press('z', save)
        expect(host.strokes()).toHaveLength(0)
      } else {
        await host.button('Whiteboard schließen').trigger('click')
        await host.settle()
        await host.answer('discard')
        expect(host.store.shown).toBe(false)
        host.wrapper.unmount()
      }
      host.api.emit('app.unsavedQuestion', 7)
      expect(host.api.app.answerUnsaved).toHaveBeenCalledWith({ requestId: 7, unsaved: true })
      const allowed = early ?? host.leaveWindow()
      await host.settle()
      expect(allowed()).toEqual([])
      expect(host.editing.asking).toBeUndefined()
      await slow.finish(early ? { reason: 'no-space' } : entry('Skizze'))
      // „Rückgängig“ hat den Strich auf der Fläche entfernt, in der Datei steht er noch.
      if (choice === 'Rückgängig') {
        expect(host.word()).toBe('Nicht gespeichert')
        await host.answer('cancel')
      }
      expect(allowed()).toEqual([choice !== 'Rückgängig'])
      expect(slow.requests).toHaveLength(1)
    }
  )

  it.each([true, false])(
    '„Rückgängig“ nach Verwerfen im Fenster, die neue Datei entsteht erst danach: %s',
    async (written) => {
      const slow = slowSaves()
      const host = await withFiles({}, { save: slow.save })
      host.store.openBlank()
      await host.settle()
      await host.drag([0, 0], [60, 60])
      await host.press('s', save)
      const allowed = host.leaveWindow()
      await host.settle()
      await host.wrapper.get('dialog form').trigger('submit')
      expect(slow.requests[0]?.board.strokes).toHaveLength(1)
      await host.wrapper.get('dialog button.close').trigger('click')
      await host.settle()
      await host.answer('discard')
      await host.press('z', save)
      expect(host.strokes()).toHaveLength(0)
      expect(allowed()).toEqual([])
      await slow.finish(written ? entry('Skizze') : { reason: 'no-space' })
      expect(host.store.drawingOf('blank')?.saved?.board.strokes.length).toBe(written ? 1 : undefined)
      expect(host.editing.asking).toBeUndefined()
      expect(allowed()).toEqual([!written])
    }
  )

  it('eine späte Antwort landet nicht auf einem neuen leeren Whiteboard', async () => {
    const slow = slowSaves()
    const { store, drag, press, wrapper, word } = await withFiles({}, { save: slow.save })
    store.openBlank()
    await flushPromises()
    await drag([0, 0], [50, 50])
    await press('s', save)
    await wrapper.get('dialog form').trigger('submit')
    await wrapper.get('dialog button.close').trigger('click')
    store.openBlank()
    await drag([0, 0], [90, 90])
    await slow.finish(entry('Alt'))
    expect(wrapper.find('.tools .name').exists()).toBe(false)
    expect(word()).toBe('Nicht gespeichert')
  })
})

describe('Whiteboard: weitere Eingaben beim Schließen des Fensters', () => {
  it.each([true, false])(
    'beim Bildwechsel gilt die Antwort zur ersten Skizze nur ohne neue Eingabe auf der zweiten (Eingabe %s)',
    async (edit) => {
      const first = { file: entry('Erste'), board: board('a') }
      const second = { file: entry('Zweite'), board: board('b') }
      const reading = deferred<typeof second>()
      const slow = slowSaves()
      const host = await withFiles(
        { first, second },
        {
          open: ({ path }: { path: string }) => (path === first.file.path ? Promise.resolve(first) : reading.promise),
          save: slow.save
        }
      )
      await host.pick('Erste')
      await host.drag([0, 0], [30, 30])
      await host.pick('Zweite')
      await host.answer('discard')
      await host.press('s', save)
      await host.settle()
      expect(slow.requests[0]?.target).toMatchObject({ kind: 'file', path: first.file.path })
      const allowed = host.leaveWindow()
      await host.settle()
      expect(allowed()).toEqual([])
      reading.resolve(second)
      await host.settle()
      expect(host.name()).toBe('Zweite')
      if (edit) await host.drag([0, 0], [70, 70])
      await slow.finish(entry('Erste', { version: 'v2' }))
      expect(allowed()).toEqual([!edit])
      expect(host.word()).toBe(edit ? 'Nicht gespeichert' : 'Gespeichert')
      if (edit) {
        const next = host.leaveWindow()
        await host.settle()
        await host.answer('cancel')
        expect(next()).toEqual([false])
      }
    }
  )

  async function typeNote({ surface, wrapper }: Awaited<ReturnType<typeof withFiles>>, text: string) {
    await surface.trigger('dblclick', { clientX: 5, clientY: 5 })
    await flushPromises()
    const field = wrapper.get<HTMLTextAreaElement>('textarea')
    await field.setValue(text)
    expect(document.activeElement).toBe(field.element)
    expect(field.element.value).toBe(text)
  }

  async function blankBesideSavingPage() {
    const slow = slowSaves()
    const host = await withFiles({}, { save: slow.save })
    await host.drag([0, 0], [50, 50])
    await host.press('s', save)
    await flushPromises()
    expect(slow.requests[0]?.target).toMatchObject({ kind: 'page' })
    await host.press('Escape')
    await flushPromises()
    expect(host.store.shown).toBe(false)
    host.store.openBlank()
    await flushPromises()
    expect(host.strokes()).toHaveLength(0)
    return { ...host, slow }
  }

  it.each(['ohne Eingabe', 'mit Strich', 'mit erster Notiz'])(
    'eine Seite schreibt noch, die leere Fläche bleibt offen bei neuer Eingabe (%s)',
    async (input) => {
      const host = await blankBesideSavingPage()
      const { leaveWindow, slow, drag, editing, store, answer } = host
      const allowed = leaveWindow()
      await flushPromises()
      expect(allowed()).toEqual([])
      if (input === 'mit Strich') {
        await drag([0, 0], [70, 70])
        expect(store.boardOf('blank')?.strokes).toHaveLength(1)
      }
      if (input === 'mit erster Notiz') {
        await typeNote(host, 'Später')
        expect(store.boardOf('blank')).toBeUndefined()
      }
      await slow.finish(entry('Sessions'))
      expect(editing.asking).toBeUndefined()
      expect(allowed()).toEqual([input === 'ohne Eingabe'])
      if (input === 'ohne Eingabe') return
      const next = leaveWindow()
      await flushPromises()
      expect(editing.asking).toBeDefined()
      await answer('cancel')
      expect(next()).toEqual([false])
      if (input === 'mit erster Notiz') expect(store.boardOf('blank')?.notes[0]?.text).toBe('Später')
    }
  )

  it('nach „Verwerfen“ gilt ein neuer Strich auch während der Wiederholung einer gescheiterten Sicherung', async () => {
    const { leaveWindow, slow, drag, answer, strokes } = await blankBesideSavingPage()
    await drag([0, 0], [70, 70])
    const allowed = leaveWindow()
    await flushPromises()
    await answer('discard')
    await slow.finish({ reason: 'no-space' })
    await answer('save')
    expect(slow.requests).toHaveLength(2)
    await drag([0, 0], [90, 90])
    await slow.finish(entry('Sessions'))
    expect(strokes()).toHaveLength(2)
    expect(allowed()).toEqual([false])
  })

  it.each([false, true])(
    '„Speichern“ übernimmt eine offene Notiz, weitere Eingabe während des Schreibens: %s',
    async (later) => {
      const slow = slowSaves()
      const host = await withFiles({ sketch: { file: entry('Skizze'), board: board() } }, { save: slow.save })
      await host.pick('Skizze')
      await typeNote(host, 'Vorher')
      const allowed = host.leaveWindow()
      await flushPromises()
      await host.answer('save')
      expect(host.wrapper.find('dialog').exists()).toBe(false)
      expect(slow.requests[0]?.board.notes.map(({ text }) => text)).toEqual(['Vorher'])
      if (later) await typeNote(host, 'Nachher')
      await slow.finish(entry('Skizze', { version: 'v2' }))
      expect(allowed()).toEqual([!later])
    }
  )
})
